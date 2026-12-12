import type { inferRouterOutputs } from "@trpc/server";
import type { AppRouter } from "../../../server/routers";
import type { RunRecord, Source, SourceHealth, SourceType, Story, Topic, ChecklistItem } from "./types";

type Out = inferRouterOutputs<AppRouter>["workspace"];

const iso = (d: Date | null | undefined) => (d ? new Date(d).toISOString() : null);
export const splitList = (value: string) => value.split(",").map(v => v.trim()).filter(Boolean);

// The UI speaks language codes ("en"); the pipeline filters on the full name ("English").
const LANGUAGE_NAMES: Record<string, string> = { en: "English", sv: "Swedish", pt: "Portuguese", es: "Spanish", fr: "French", de: "German" };
export const languageName = (value: string) => LANGUAGE_NAMES[value.trim().toLowerCase()] ?? value.trim();

const SOURCE_TYPE_TO_UI: Record<string, SourceType> = { rss: "RSS", atom: "Atom", official: "official", specialist: "specialist", local: "local", scrape: "scraped page", discovery: "official" };
const SOURCE_TYPE_TO_API: Record<SourceType, "rss" | "atom" | "official" | "specialist" | "local" | "scrape"> = { RSS: "rss", Atom: "atom", official: "official", specialist: "specialist", local: "local", "scraped page": "scrape" };
export const sourceTypeToApi = (t: SourceType) => SOURCE_TYPE_TO_API[t];

export function toStory(card: Out["storyCards"][number]): Story {
  const { story, original } = card;
  return {
    id: story.slug,
    topicId: String(story.topicId),
    topicName: card.topicName,
    originalSourceId: original?.sourceId != null ? String(original.sourceId) : "",
    originalSourceName: original?.publisher ?? "Unknown source",
    originalUrl: original?.url ?? "",
    headline: story.title,
    excerpt: story.summary,
    body: card.body,
    publishedAt: iso(original?.publishedAt ?? story.createdAt)!,
    createdAt: iso(story.createdAt)!,
    corroborations: card.corroborations.map(c => ({ id: String(c.id), headline: c.title, publisher: c.publisher, url: c.url, publishedAt: iso(c.publishedAt ?? story.createdAt)! })),
  };
}

export function toTopic(t: Out["topicsWithStats"][number]): Topic {
  return {
    id: String(t.id), name: t.name, description: t.description,
    keywords: splitList(t.keywords), exclusions: splitList(t.exclusions), languages: splitList(t.languages), regions: splitList(t.regions),
    priority: t.priority, storiesPerRun: t.articleLimit, active: t.active,
    storiesMatchedCount: t.storiesMatchedCount, lastMatchedAt: iso(t.lastMatchedAt),
  };
}

export function toSource(s: Out["sources"][number]): Source {
  return {
    id: String(s.id), name: s.name, url: s.url, type: SOURCE_TYPE_TO_UI[s.type] ?? "RSS", country: s.country ?? "", language: s.language,
    active: s.active, health: s.status as SourceHealth, lastRetrievedAt: iso(s.lastRetrievedAt), failureCount: s.failureCount,
  };
}

export function toRun(r: Out["runs"][number]): RunRecord {
  return {
    id: String(r.id), type: r.type, status: r.status, startedAt: iso(r.startedAt ?? r.createdAt)!, finishedAt: iso(r.finishedAt),
    articlesFetched: r.articleCount, storiesCreated: r.storyCount, errorCount: r.errorCount,
    errorMessage: r.errorMessage ?? undefined,
  };
}

export function toChecklist(d: Out["deployment"] | undefined): ChecklistItem[] {
  return [
    { id: "chk-db", label: "Database connected", description: "Turso/libSQL is reachable for stories, topics, sources, and run logs.", done: d?.database ?? false },
    { id: "chk-admin", label: "Admin account created", description: "A password-protected admin exists (scripts/seed-admin.mjs).", done: d?.adminAccount ?? false },
    { id: "chk-live", label: "Live ingestion enabled", description: "ENABLE_LIVE_INGESTION=true, otherwise runs fetch nothing.", done: d?.liveIngestion ?? false },
    { id: "chk-cron", label: "Scheduled daily job secured", description: "SCHEDULED_JOB_SECRET is set; Vercel Cron runs daily at 06:00 UTC.", done: d?.scheduledJob ?? false },
  ];
}
