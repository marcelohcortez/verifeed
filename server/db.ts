import { and, desc, eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  DigestRun,
  InsertUser,
  digestRuns,
  references,
  sourceArticles,
  storySources,
  sources,
  stories,
  storyUpdates,
  storyVersions,
  topics,
  users,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) return;
  const values: InsertUser = { openId: user.openId };
  const updateSet: Record<string, unknown> = {};
  for (const field of ["name", "email", "loginMethod"] as const) {
    if (user[field] !== undefined) {
      values[field] = user[field] ?? null;
      updateSet[field] = user[field] ?? null;
    }
  }
  values.lastSignedIn = user.lastSignedIn ?? new Date();
  updateSet.lastSignedIn = values.lastSignedIn;
  if (user.role) {
    values.role = user.role;
    updateSet.role = user.role;
  } else if (user.openId === ENV.ownerOpenId) {
    values.role = "admin";
    updateSet.role = "admin";
  }
  await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result[0];
}

const starterTopics = [
  { name: "Bitcoin", slug: "bitcoin", description: "Bitcoin markets, regulation, adoption, network, and institutional developments.", keywords: "Bitcoin, BTC, crypto regulation, ETF, mining, blockchain", exclusions: "casino, meme coin", languages: "English, Swedish", regions: "Global", priority: 90 },
  { name: "Global Markets", slug: "global-markets", description: "Equities, bonds, currencies, commodities, central banks, and macroeconomics.", keywords: "markets, stocks, bonds, inflation, interest rates, central bank, commodities", exclusions: "sports, entertainment", languages: "English, Swedish", regions: "Global", priority: 85 },
  { name: "Global Security / War", slug: "global-security-war", description: "Conflicts, defense, cyber-security, sanctions, terrorism, and geopolitical escalation.", keywords: "war, conflict, security, defense, sanctions, cyber attack, NATO", exclusions: "video game, film", languages: "English, Swedish", regions: "Global", priority: 95 },
  { name: "Sweden", slug: "sweden", description: "Current issues affecting Sweden, including politics, society, economy, crime, and energy.", keywords: "Sweden, Swedish government, Stockholm, Riksdag, Swedish economy, Swedish politics", exclusions: "travel deals, tourism ads", languages: "English, Swedish", regions: "Sweden", priority: 90 },
];

const starterSources = [
  { name: "Reuters World", url: "https://feeds.reuters.com/reuters/topNews", type: "rss" as const, country: "Global", language: "English" },
  { name: "BBC World", url: "https://feeds.bbci.co.uk/news/world/rss.xml", type: "rss" as const, country: "United Kingdom", language: "English" },
  { name: "The Local Sweden", url: "https://www.thelocal.se/feeds/rss.php", type: "local" as const, country: "Sweden", language: "English" },
  { name: "SVT Nyheter", url: "https://www.svt.se/nyheter/rss.xml", type: "local" as const, country: "Sweden", language: "Swedish" },
  { name: "GDELT Discovery", url: "https://api.gdeltproject.org/api/v2/doc/doc", type: "discovery" as const, country: "Global", language: "Multilingual" },
];

let seedPromise: Promise<void> | null = null;

export async function seedNewsWorkspace() {
  if (seedPromise) return seedPromise;
  seedPromise = (async () => {
    const db = await getDb();
    if (!db) return;
    const lockRow = await db.select({ id: digestRuns.id }).from(digestRuns).where(eq(digestRuns.slotKey, "__pipeline_lock__")).limit(1);
    if (lockRow.length === 0) {
      await db.insert(digestRuns).values({ slotKey: "__pipeline_lock__", type: "manual", status: "completed", deliveryStatus: "not_sent" });
    }
    const existingTopics = await db.select({ id: topics.id }).from(topics).limit(1);
    if (existingTopics.length === 0) {
      await db.insert(topics).values(starterTopics.map(topic => ({ ...topic, exclusions: topic.exclusions, active: true, articleLimit: 8 })));
    }
    const existingSources = await db.select({ id: sources.id }).from(sources).limit(1);
    if (existingSources.length === 0) {
      await db.insert(sources).values(starterSources.map(source => ({ ...source, active: true, status: "untested" as const, failureCount: 0 })));
    }
    const existingStories = await db.select({ id: stories.id }).from(stories).limit(1);
    if (existingStories.length === 0) {
      const seeded = await db.select().from(topics).orderBy(desc(topics.priority)).limit(4);
      const now = new Date();
      const examples = [
        ["bitcoin", "Bitcoin market structure is entering a more institution-led phase", "Multiple market signals suggest that institutional flows and regulatory clarity are shaping Bitcoin’s next phase more than retail momentum alone."],
        ["global-markets", "Markets are balancing softer inflation with slower growth", "Investors are weighing the prospect of lower inflation against signs that global growth is losing momentum."],
        ["global-security-war", "Security planners are preparing for a more fragmented risk environment", "Recent developments point to a security environment shaped by conventional conflict, cyber operations, and uncertain deterrence."],
        ["sweden", "Sweden’s policy debate is concentrating on security, energy, and household costs", "Swedish public debate is increasingly connecting security priorities with energy resilience and household affordability."],
      ];
      const topicBySlug = new Map(seeded.map(topic => [topic.slug, topic]));
      for (const [slug, title, summary] of examples) {
        const topic = topicBySlug.get(slug);
        if (!topic) continue;
        const [story] = await db.insert(stories).values({ topicId: topic.id, slug: `${slug}-briefing`, title, status: "active", summary, sourceCount: 3, importanceScore: topic.priority, lastUpdatedAt: now }).$returningId();
        if (!story?.id) continue;
        await db.insert(storyVersions).values({ storyId: story.id, versionNumber: 1, whatHappened: summary, whatIsConfirmed: "This is a structured placeholder story awaiting live source ingestion and verification.", differentAccounts: "The production pipeline will compare independent source framing here.", context: "The story page is ready to receive a full multilingual synthesis.", whatRemainsUncertain: "Live source verification has not yet been run for this sample story.", referencesText: "References will be attached automatically when the ingestion pipeline runs." });
        await db.insert(storyUpdates).values({ storyId: story.id, content: "The workspace is initialized. The next scheduled or manual run will replace this sample with source-backed reporting.", sourceCount: 1 });
      }
    }
  })();
  try {
    await seedPromise;
  } finally {
    seedPromise = null;
  }
}

export async function listTopics() {
  const db = await getDb();
  if (!db) return [];
  await seedNewsWorkspace();
  return db.select().from(topics).orderBy(desc(topics.priority), topics.name);
}

export async function listSources() {
  const db = await getDb();
  if (!db) return [];
  await seedNewsWorkspace();
  return db.select().from(sources).orderBy(desc(sources.active), sources.name);
}

export async function listStories() {
  const db = await getDb();
  if (!db) return [];
  await seedNewsWorkspace();
  return db.select().from(stories).orderBy(desc(stories.lastUpdatedAt));
}

export async function getStoryBySlug(slug: string) {
  const db = await getDb();
  if (!db) return null;
  const story = (await db.select().from(stories).where(eq(stories.slug, slug)).limit(1))[0];
  if (!story) return null;
  const versions = await db.select().from(storyVersions).where(eq(storyVersions.storyId, story.id)).orderBy(desc(storyVersions.generatedAt));
  const updates = await db.select().from(storyUpdates).where(eq(storyUpdates.storyId, story.id)).orderBy(desc(storyUpdates.updateDate));
  const refs = await db.select().from(references).where(eq(references.storyId, story.id)).orderBy(desc(references.createdAt));
  const sourceComparison = await db.select({ relationship: storySources.relationship, title: sourceArticles.title, publisher: sourceArticles.publisher, url: sourceArticles.canonicalUrl, publishedAt: sourceArticles.publishedAt }).from(storySources).innerJoin(sourceArticles, eq(storySources.sourceArticleId, sourceArticles.id)).where(eq(storySources.storyId, story.id));
  return { story, versions, updates, references: refs, sourceComparison };
}

export async function listRuns() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(digestRuns).orderBy(desc(digestRuns.createdAt)).limit(20);
}

export async function createTopic(input: { name: string; description: string; keywords: string; exclusions: string; languages: string; regions: string; priority: number; articleLimit: number }) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const slug = input.name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || `topic-${Date.now()}`;
  const [created] = await db.insert(topics).values({ ...input, slug, active: true }).$returningId();
  return created;
}

export async function updateTopic(id: number, input: Partial<typeof topics.$inferInsert>) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await db.update(topics).set(input).where(eq(topics.id, id));
  return (await db.select().from(topics).where(eq(topics.id, id)).limit(1))[0];
}

export async function deleteTopic(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await db.delete(topics).where(eq(topics.id, id));
  return { success: true };
}

export async function createSource(input: { name: string; url: string; type: "rss" | "atom" | "discovery" | "official" | "specialist" | "local"; country: string; language: string }) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const [created] = await db.insert(sources).values({ ...input, active: true, status: "untested", failureCount: 0 }).$returningId();
  return created;
}

export async function updateSource(id: number, input: Partial<typeof sources.$inferInsert>) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await db.update(sources).set(input).where(eq(sources.id, id));
  return (await db.select().from(sources).where(eq(sources.id, id)).limit(1))[0];
}

export async function acquireRunLock(type: "automatic" | "manual") {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const lockResult = await db.update(digestRuns)
    .set({ status: "running", startedAt: new Date(), errorMessage: null })
    .where(and(eq(digestRuns.slotKey, "__pipeline_lock__"), sql`status NOT IN ('running','queued')`));
  if (lockResult[0]?.affectedRows !== 1) {
    const active = await db.select({ id: digestRuns.id }).from(digestRuns).where(sql`status in ('queued','running')`).limit(1);
    return { acquired: false as const, runId: active[0]?.id ?? 0 };
  }
  const slotKey = `${new Date().toISOString().slice(0, 10)}-${type}-${Date.now()}`;
  try {
    const [created] = await db.insert(digestRuns).values({ slotKey, type, status: "running", startedAt: new Date() }).$returningId();
    return { acquired: true as const, runId: created.id, slotKey };
  } catch (error) {
    await db.update(digestRuns).set({ status: "completed", finishedAt: new Date() }).where(eq(digestRuns.slotKey, "__pipeline_lock__"));
    throw error;
  }
}

export async function finishRun(runId: number, values: Partial<typeof digestRuns.$inferInsert>) {
  const db = await getDb();
  if (!db) return;
  await db.update(digestRuns).set({ ...values, finishedAt: new Date() }).where(eq(digestRuns.id, runId));
  await db.update(digestRuns).set({ status: "completed", finishedAt: new Date() }).where(eq(digestRuns.slotKey, "__pipeline_lock__"));
}

export async function getRun(runId: number) {
  const db = await getDb();
  if (!db) return null;
  return (await db.select().from(digestRuns).where(eq(digestRuns.id, runId)).limit(1))[0] ?? null;
}

export async function addDemoUpdate() {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const story = (await db.select().from(stories).orderBy(desc(stories.lastUpdatedAt)).limit(1))[0];
  if (!story) return null;
  const latestVersion = (await db.select({ versionNumber: storyVersions.versionNumber }).from(storyVersions).where(eq(storyVersions.storyId, story.id)).orderBy(desc(storyVersions.versionNumber)).limit(1))[0];
  const versionNumber = (latestVersion?.versionNumber ?? 0) + 1;
  const updateContent = "A manual refresh is ready to compare new reporting against this canonical story. The live ingestion adapter can now be connected through the scheduled endpoint.";
  await db.insert(storyUpdates).values({ storyId: story.id, content: updateContent, sourceCount: 2 });
  await db.insert(storyVersions).values({ storyId: story.id, versionNumber, whatHappened: updateContent, whatIsConfirmed: "The update was recorded by the application pipeline and is ready for live source verification.", differentAccounts: "Source comparison will be populated by the live ingestion and clustering adapters.", context: story.summary, whatRemainsUncertain: "The current update is a pipeline placeholder until live sources are enabled.", referencesText: "References will be attached from persisted source articles." });
  await db.update(stories).set({ lastUpdatedAt: new Date(), sourceCount: story.sourceCount + 1 }).where(eq(stories.id, story.id));
  return story.slug;
}

export type { DigestRun };
