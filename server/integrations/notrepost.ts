import crypto from "node:crypto";
import { getSourceFailureCount, insertSourceArticle, setSourceHealth } from "../db.js";

// notrepost.com has no RSS/Atom feed (verified: /feed, /rss, /feed.xml all
// return the site shell, not XML). It publishes a daily digest page instead,
// at /daily/YYYY-MM-DD, which robots.txt explicitly allows crawling. Each
// story is an <article class="story" data-section="...">, with the headline,
// summary, and the original source link already extracted by the site itself
// — we just parse their HTML rather than re-deriving a feed.
const INCLUDED_SECTIONS = new Set(["releases", "laws", "money", "opinions"]);

export type RetrievedArticle = { title: string; url: string; description: string; publishedAt: Date | null; imageUrl: string | null; publisher: string; originalLanguage: string };

function strip(value: string) {
  return value
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

export async function fetchNotRepostDaily(dateStr: string): Promise<RetrievedArticle[]> {
  const response = await fetch(`https://notrepost.com/daily/${dateStr}`, { headers: { "user-agent": "VeriFeed/1.0 news-research" }, signal: AbortSignal.timeout(15000) });
  if (response.status === 404) return []; // no edition published yet for this date
  if (!response.ok) throw new Error(`notrepost returned ${response.status}`);
  const html = await response.text();
  const publishedAt = /^\d{4}-\d{2}-\d{2}$/.test(dateStr) ? new Date(`${dateStr}T00:00:00Z`) : null;

  return Array.from(html.matchAll(/<article class="story"[^>]*data-section="([a-z]+)"[^>]*>([\s\S]*?)<\/article>/g))
    .filter(([, section]) => INCLUDED_SECTIONS.has(section))
    .map(([, , block]) => {
      const title = strip(block.match(/<h3 class="story-headline">([\s\S]*?)<\/h3>/)?.[1] ?? "");
      const description = strip(block.match(/<p class="story-summary">([\s\S]*?)<\/p>/)?.[1] ?? "");
      const sourceMatch = block.match(/<a class="item-source" href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/);
      const url = sourceMatch?.[1] ?? "";
      const publisher = strip(sourceMatch?.[2] ?? "").split("·")[0]?.trim() || "notrepost";
      return { title, description, url, publisher, imageUrl: null, originalLanguage: "English", publishedAt };
    })
    .filter(article => article.title && article.url.startsWith("http"));
}

export async function ingestNotRepost(source: { id: number }) {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const articles = await fetchNotRepostDaily(today);
    let inserted = 0;
    for (const article of articles) {
      const urlHash = crypto.createHash("sha256").update(article.url.split("?")[0]).digest("hex");
      const saved = await insertSourceArticle({ sourceId: source.id, title: article.title, canonicalUrl: article.url, urlHash, description: article.description, originalLanguage: article.originalLanguage, publisher: article.publisher, publishedAt: article.publishedAt, imageUrl: article.imageUrl });
      if (saved) inserted++;
    }
    await setSourceHealth(source.id, true, 0);
    return { retrieved: articles.length, inserted };
  } catch (error) {
    const count = await getSourceFailureCount(source.id);
    await setSourceHealth(source.id, false, count + 1);
    throw error;
  }
}
