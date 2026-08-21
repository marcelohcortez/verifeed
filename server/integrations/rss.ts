import crypto from "node:crypto";
import { eq } from "drizzle-orm";
import { getDb } from "../db";
import { sourceArticles, sources } from "../../drizzle/schema";

export type RetrievedArticle = { title: string; url: string; description: string; publishedAt: Date | null; imageUrl: string | null; publisher: string; originalLanguage: string };

function strip(value: string) {
  return value.replace(/<!\[CDATA\[|\]\]>/g, "").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim();
}
function firstTag(block: string, tag: string) {
  return strip(block.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, "i"))?.[1] ?? "");
}

export async function fetchFeed(source: { id: number; name: string; url: string; language: string }) {
  const response = await fetch(source.url, { headers: { "user-agent": "SignalDesk/1.0 news-research" }, signal: AbortSignal.timeout(15_000) });
  if (!response.ok) throw new Error(`Source returned ${response.status}`);
  const xml = await response.text();
  const blocks = Array.from(xml.matchAll(/<(item|entry)(?:\s[^>]*)?>([\s\S]*?)<\/(item|entry)>/gi)).map(match => match[2]);
  const articles: RetrievedArticle[] = blocks.slice(0, 50).map(block => {
    const linkMatch = block.match(/<link[^>]*href=["']([^"']+)["'][^>]*>/i);
    const url = linkMatch?.[1] ?? firstTag(block, "link") ?? firstTag(block, "guid");
    const publishedRaw = firstTag(block, "pubDate") || firstTag(block, "published") || firstTag(block, "updated");
    const publishedAt = publishedRaw ? new Date(publishedRaw) : null;
    return { title: firstTag(block, "title") || "Untitled article", url, description: firstTag(block, "description") || firstTag(block, "summary") || "", publishedAt: publishedAt && !Number.isNaN(publishedAt.getTime()) ? publishedAt : null, imageUrl: block.match(/<media:content[^>]*url=["']([^"']+)["']/i)?.[1] ?? null, publisher: source.name, originalLanguage: source.language };
  }).filter(article => article.url.startsWith("http"));
  return articles;
}

export async function ingestSource(source: { id: number; name: string; url: string; language: string }) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  try {
    const articles = await fetchFeed(source);
    let inserted = 0;
    for (const article of articles) {
      const urlHash = crypto.createHash("sha256").update(article.url.split("?")[0]).digest("hex");
      try {
        await db.insert(sourceArticles).values({ sourceId: source.id, title: article.title, canonicalUrl: article.url, urlHash, description: article.description, originalLanguage: article.originalLanguage, publisher: article.publisher, publishedAt: article.publishedAt, imageUrl: article.imageUrl });
        inserted += 1;
      } catch {
        // Duplicate URL hashes are expected on later runs.
      }
    }
    await db.update(sources).set({ status: "healthy", lastRetrievedAt: new Date(), failureCount: 0 }).where(eq(sources.id, source.id));
    return { retrieved: articles.length, inserted };
  } catch (error) {
    const current = (await db.select({ failureCount: sources.failureCount }).from(sources).where(eq(sources.id, source.id)).limit(1))[0];
    await db.update(sources).set({ status: "degraded", lastRetrievedAt: new Date(), failureCount: (current?.failureCount ?? 0) + 1 }).where(eq(sources.id, source.id));
    throw error;
  }
}
