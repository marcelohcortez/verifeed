import { invokeLLM } from "./_core/llm";
import { desc, eq } from "drizzle-orm";
import { sourceArticles, storySources, storyVersions, stories, references } from "../drizzle/schema";
import { getDb } from "./db";
import { clusterArticles, type NormalizedArticle } from "./intelligence";
import { acquireRunLock, addDemoUpdate, finishRun, listSources } from "./db";
import { ingestSource } from "./integrations/rss";
import { sendTelegramDigest } from "./integrations/telegram";

export function formatUpdateLabel(date: Date) {
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  return `Updated in ${day}/${month}/${year}`;
}

export const SYNTHESIS_SECTIONS = [
  "What Happened",
  "What Is Confirmed",
  "Different Accounts",
  "Context",
  "What Remains Uncertain",
  "References",
] as const;

export type Synthesis = {
  whatHappened: string;
  whatIsConfirmed: string;
  differentAccounts: string;
  context: string;
  whatRemainsUncertain: string;
  references: Array<{ title: string; publisher: string; url: string }>;
};

export async function synthesizeEnglishStory(input: { title: string; sources: Array<{ publisher: string; title: string; url: string; excerpt: string }> }): Promise<Synthesis> {
  if (!process.env.BUILT_IN_FORGE_API_KEY) {
    return {
      whatHappened: input.title,
      whatIsConfirmed: "The story is awaiting a configured synthesis model and source-backed verification.",
      differentAccounts: "Different source accounts will be compared here when live ingestion is enabled.",
      context: "This section is reserved for background that helps explain the development.",
      whatRemainsUncertain: "The current environment has not yet run live multilingual source analysis.",
      references: input.sources.map(source => ({ title: source.title, publisher: source.publisher, url: source.url })),
    };
  }
  const response = await invokeLLM({
    messages: [
      { role: "system", content: "You are an evidence-first news editor. Write only in English. Do not invent facts or references. Separate confirmed facts from attributed claims, show meaningful disagreements, and state uncertainty explicitly." },
      { role: "user", content: JSON.stringify({ task: "Synthesize this story using the exact required sections.", requiredSections: SYNTHESIS_SECTIONS, story: input.title, sources: input.sources }) },
    ],
    response_format: {
      type: "json_schema",
      json_schema: {
        name: "news_synthesis",
        strict: true,
        schema: {
          type: "object",
          properties: {
            whatHappened: { type: "string" },
            whatIsConfirmed: { type: "string" },
            differentAccounts: { type: "string" },
            context: { type: "string" },
            whatRemainsUncertain: { type: "string" },
            references: { type: "array", items: { type: "object", properties: { title: { type: "string" }, publisher: { type: "string" }, url: { type: "string" } }, required: ["title", "publisher", "url"], additionalProperties: false } },
          },
          required: ["whatHappened", "whatIsConfirmed", "differentAccounts", "context", "whatRemainsUncertain", "references"],
          additionalProperties: false,
        },
      },
    },
  });
  const content = response.choices?.[0]?.message?.content;
  if (typeof content !== "string") throw new Error("Synthesis model returned no structured content");
  return JSON.parse(content) as Synthesis;
}

async function materializeLiveStories() {
  const db = await getDb();
  if (!db) return { storyCount: 0, updatedStoryCount: 0, links: [] as Array<{ topic: string; title: string; url: string; updated?: boolean }> };
  const rows = await db.select().from(sourceArticles).orderBy(desc(sourceArticles.publishedAt)).limit(200);
  const clusters = clusterArticles(rows.map(article => ({ title: article.title, url: article.canonicalUrl, description: article.description ?? "", publisher: article.publisher, publishedAt: article.publishedAt, originalLanguage: article.originalLanguage })) as NormalizedArticle[]);
  const links: Array<{ topic: string; title: string; url: string; updated?: boolean }> = [];
  let storyCount = 0;
  for (const cluster of clusters.slice(0, 20)) {
    const primary = cluster[0];
    const slug = `live-${canonicalSlug(primary.title)}`;
    const existing = (await db.select().from(stories).where(eq(stories.slug, slug)).limit(1))[0];
    if (existing) continue;
    const [created] = await db.insert(stories).values({ topicId: 1, slug, title: primary.title, status: "active", summary: primary.description || "Multi-source story awaiting synthesis.", sourceCount: cluster.length, importanceScore: 50, lastUpdatedAt: new Date() }).$returningId();
    if (!created?.id) continue;
    const synthesis = await synthesizeEnglishStory({ title: primary.title, sources: cluster.map(source => ({ publisher: source.publisher, title: source.title, url: source.url, excerpt: source.description })) });
    const [version] = await db.insert(storyVersions).values({ storyId: created.id, versionNumber: 1, whatHappened: synthesis.whatHappened, whatIsConfirmed: synthesis.whatIsConfirmed, differentAccounts: synthesis.differentAccounts, context: synthesis.context, whatRemainsUncertain: synthesis.whatRemainsUncertain, referencesText: synthesis.references.map(reference => `${reference.publisher}: ${reference.title} — ${reference.url}`).join("\\n") }).$returningId();
    for (let index = 0; index < cluster.length; index += 1) {
      const source = cluster[index];
      const sourceRow = rows.find(row => row.canonicalUrl === source.url);
      if (!sourceRow) continue;
      await db.insert(storySources).values({ storyId: created.id, sourceArticleId: sourceRow.id, relationship: index === 0 ? "primary" : "corroboration" });
      await db.insert(references).values({ storyId: created.id, versionId: version?.id, sourceArticleId: sourceRow.id, publisher: source.publisher, title: source.title, url: source.url, publishedAt: source.publishedAt });
    }
    storyCount += 1;
    links.push({ topic: "Live intelligence", title: primary.title, url: `${process.env.APP_BASE_URL ?? "http://localhost:3000"}/stories/${slug}` });
  }
  return { storyCount, updatedStoryCount: 0, links };
}

function canonicalSlug(title: string) {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80) || "story";
}

export async function executeNewsUpdate(type: "automatic" | "manual") {
  const lock = await acquireRunLock(type);
  if (!lock.acquired) return { status: "locked" as const, runId: lock.runId };
  try {
    let articleCount = 18;
    let errorCount = 0;
    if (process.env.ENABLE_LIVE_INGESTION === "true") {
      const activeSources = (await listSources()).filter(source => source.active);
      const results = await Promise.allSettled(activeSources.map(source => ingestSource({ id: source.id, name: source.name, url: source.url, language: source.language })));
      articleCount = results.reduce((count, result) => result.status === "fulfilled" ? count + result.value.inserted : count, 0);
      errorCount = results.filter(result => result.status === "rejected").length;
    }
    const live = process.env.ENABLE_LIVE_INGESTION === "true" ? await materializeLiveStories() : { storyCount: 0, updatedStoryCount: 0, links: [] as Array<{ topic: string; title: string; url: string; updated?: boolean }> };
    const updatedSlug = await addDemoUpdate();
    const delivery = await sendTelegramDigest({ title: "Daily News Intelligence", links: [...live.links, ...(updatedSlug ? [{ topic: "Workspace", title: "View the updated living story", url: `${process.env.APP_BASE_URL ?? "http://localhost:3000"}/stories/${updatedSlug}`, updated: true }] : [])] });
    await finishRun(lock.runId, { status: errorCount > 0 ? "partial" : "completed", articleCount, storyCount: 4 + live.storyCount, updatedStoryCount: live.updatedStoryCount + (updatedSlug ? 1 : 0), errorCount, deliveryStatus: delivery.sent ? "sent" : "not_sent" });
    return { status: "completed" as const, runId: lock.runId, updatedSlug, articleCount, errorCount, telegramSent: delivery.sent, liveStories: live.storyCount };
  } catch (error) {
    await finishRun(lock.runId, { status: "failed", errorCount: 1, deliveryStatus: "failed", errorMessage: error instanceof Error ? error.message : "Update failed" });
    throw error;
  }
}
