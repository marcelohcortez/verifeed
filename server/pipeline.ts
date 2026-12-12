import { acquireRunLock, addStorySourceCount, createStoryWithVersion, finishRun, linkStorySource, listSources, listStoryOriginals, listTopicMatchers, listUnprocessedArticles } from "./db.js";
import { pickTopic, planStories } from "./intelligence.js";
import { ingestSource } from "./integrations/rss.js";
import { ingestNotRepost } from "./integrations/notrepost.js";

type ArticleRow = Record<string, unknown>;
const toDate = (value: unknown) => (value == null ? null : new Date(Number(value)));
const asCandidate = (row: ArticleRow) => ({ row, id: Number(row.id), sourceId: Number(row.sourceId), title: String(row.title), url: String(row.canonicalUrl) });

function ingestBySourceType(source: { id: number; name: string; url: string; language: string; type: string }) {
  return source.type === "scrape" ? ingestNotRepost({ id: source.id }) : ingestSource({ id: source.id, name: source.name, url: source.url, language: source.language });
}

// Keeps one run inside the serverless time limit; anything left over is picked up by the next run.
const MAX_ARTICLES_PER_RUN = 150;
type Candidate = ReturnType<typeof asCandidate>;
const publishedAt = (row: ArticleRow) => Number(row.publishedAt ?? row.retrievedAt);

async function link(storyId: number, article: Candidate, relationship: "primary" | "similar") {
  await linkStorySource({ storyId, sourceArticleId: article.id, relationship, publisher: String(article.row.publisher), title: article.title, url: article.url, publishedAt: toDate(article.row.publishedAt) });
}

// VeriFeed's core step: EVERY new article shows up in the app. Coverage of the same news from another
// source goes into that story's footer; an article nobody else covers is still a story of its own.
// Story = original article excerpt + link to the original + links to the similar ones. No rewriting, no LLM.
export async function buildStories() {
  const pending = (await listUnprocessedArticles(MAX_ARTICLES_PER_RUN)).map(asCandidate).reverse(); // oldest first
  if (!pending.length) return { newStories: 0, addedSources: 0 };
  const existing = (await listStoryOriginals()).map(row => ({ ...asCandidate(row), storyId: Number(row.storyId) }));
  const plan = planStories(pending, existing);
  const topics = await listTopicMatchers();

  for (const { original, similar } of plan.create) {
    const description = String(original.row.description ?? "").trim();
    const text = description || original.title;
    const topic = pickTopic(`${original.title} ${description}`, topics);
    if (!topic) throw new Error("No topics configured");
    const slug = `${original.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "story"}-${original.id}`;
    const storyId = await createStoryWithVersion({
      topicId: topic.id,
      slug,
      title: original.title,
      summary: text.slice(0, 300),
      sourceCount: 1 + similar.length,
      whatHappened: text,
      whatIsConfirmed: "",
      differentAccounts: "",
      context: "",
      whatRemainsUncertain: "",
      referencesText: [original, ...similar].map(a => `${String(a.row.publisher)}: ${a.title} — ${a.url}`).join("\n"),
      publishedAt: publishedAt(original.row),
    });
    await link(storyId, original, "primary");
    for (const article of similar) await link(storyId, article, "similar");
  }
  for (const { storyId, article } of plan.attach) {
    await link(storyId, article, "similar");
    await addStorySourceCount(storyId);
  }
  return { newStories: plan.create.length, addedSources: plan.attach.length };
}

export async function executeNewsUpdate(type: "automatic" | "manual") {
  const lock = await acquireRunLock(type);
  if (!lock.acquired) return { status: "locked" as const, runId: lock.runId };
  try {
    let articleCount = 0, errorCount = 0;
    if (process.env.ENABLE_LIVE_INGESTION === "true") {
      // English-only for now.
      const active = (await listSources()).filter(s => s.active && s.language === "English");
      const results = await Promise.allSettled(active.map(s => ingestBySourceType(s)));
      articleCount = results.reduce((n, r) => (r.status === "fulfilled" ? n + r.value.inserted : n), 0);
      errorCount = results.filter(r => r.status === "rejected").length;
    }
    const { newStories, addedSources } = await buildStories();
    await finishRun(lock.runId, { status: errorCount > 0 ? "partial" : "completed", articleCount, storyCount: newStories, updatedStoryCount: addedSources, errorCount });
    return { status: "completed" as const, runId: lock.runId, articleCount, errorCount, newStories, addedSources };
  } catch (error) {
    await finishRun(lock.runId, { status: "failed", errorCount: 1, errorMessage: error instanceof Error ? error.message : "Update failed" });
    throw error;
  }
}
