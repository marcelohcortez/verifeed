export type NormalizedArticle = { title: string; url: string; description: string; publisher: string; publishedAt: Date | null; originalLanguage: string };

export function canonicalizeUrl(url: string) {
  try {
    const parsed = new URL(url);
    ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "fbclid", "gclid"].forEach(key => parsed.searchParams.delete(key));
    parsed.hash = "";
    return parsed.toString().replace(/\/$/, "");
  } catch {
    return url.trim();
  }
}

export function normalizeArticle(article: NormalizedArticle): NormalizedArticle {
  return { ...article, title: article.title.replace(/\s+/g, " ").trim(), description: article.description.replace(/\s+/g, " ").trim(), url: canonicalizeUrl(article.url) };
}

export function deduplicateArticles(articles: NormalizedArticle[]) {
  const seen = new Set<string>();
  return articles.map(normalizeArticle).filter(article => {
    const key = article.url.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// Filler words that make unrelated headlines look alike ("What to know about...").
const STOPWORDS = new Set(["what", "know", "about", "need", "that", "this", "with", "from", "have", "will", "your", "their", "they", "them", "were", "been", "being", "into", "over", "after", "before", "more", "most", "than", "when", "where", "which", "while", "would", "could", "should", "here", "there", "says", "said", "just", "like", "also", "only", "some", "does", "much", "many", "very", "still", "back", "gets", "make", "makes", "made", "week", "year", "years", "today", "news", "first", "again", "against", "between", "under", "amid"]);
function tokens(title: string) {
  return new Set(title.toLowerCase().split(/[^a-z0-9]+/).filter(token => token.length > 3 && !STOPWORDS.has(token)));
}
function similarity(left: Set<string>, right: Set<string>) {
  const intersection = Array.from(left).filter(token => right.has(token)).length;
  return intersection / Math.max(1, Math.min(left.size, right.size));
}

export function clusterArticles(articles: NormalizedArticle[], threshold = 0.55) {
  const clusters: NormalizedArticle[][] = [];
  for (const article of deduplicateArticles(articles)) {
    const articleTokens = tokens(article.title);
    const existing = clusters.find(cluster => similarity(articleTokens, tokens(cluster[0].title)) >= threshold);
    if (existing) existing.push(article);
    else clusters.push([article]);
  }
  return clusters;
}

export type CandidateArticle = NormalizedArticle & { id: number; sourceId: number };

// Given one original article, return the articles from OTHER sources that
// cover the same story (title-token overlap), best match first.
export function findSimilarArticles<T extends { title: string; url: string; sourceId: number }>(original: { title: string; url: string; sourceId: number }, candidates: T[], threshold = 0.5, limit = 8, minShared = 2): T[] {
  const originalTokens = tokens(original.title);
  const seenUrls = new Set([canonicalizeUrl(original.url).toLowerCase()]);
  return candidates
    .filter(candidate => candidate.sourceId !== original.sourceId)
    .map(candidate => {
      const candidateTokens = tokens(candidate.title);
      const shared = Array.from(originalTokens).filter(token => candidateTokens.has(token)).length;
      return { candidate, shared, score: similarity(originalTokens, candidateTokens) };
    })
    .filter(({ score, shared }) => score >= threshold && shared >= minShared)
    .sort((a, b) => b.score - a.score)
    .filter(({ candidate }) => {
      const key = canonicalizeUrl(candidate.url).toLowerCase();
      if (seenUrls.has(key)) return false;
      seenUrls.add(key);
      return true;
    })
    .slice(0, limit)
    .map(({ candidate }) => candidate);
}

// Pick the topic whose keywords appear most in the article; ties go to the higher priority. Falls back to `fallbackSlug`.
// Keywords match as whole words (an optional plural "s" is allowed), so "AI" does not match inside "contain".
const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
export function pickTopic<T extends { slug: string; keywords: string; priority: number }>(text: string, topics: T[], fallbackSlug = "global-news"): T | undefined {
  const scored = topics.map(topic => {
    const score = topic.keywords.split(",").map(k => k.trim()).filter(Boolean)
      .filter(k => new RegExp(`(^|[^a-z0-9])${escapeRegExp(k)}s?($|[^a-z0-9])`, "i").test(text)).length;
    return { topic, score };
  });
  const best = scored.filter(s => s.score > 0).sort((a, b) => b.score - a.score || b.topic.priority - a.topic.priority)[0];
  return best?.topic ?? topics.find(t => t.slug === fallbackSlug) ?? topics[0];
}

type Groupable = { id: number; sourceId: number; title: string; url: string };
export type StoryPlan<T> = { create: Array<{ original: T; similar: T[] }>; attach: Array<{ storyId: number; article: T }> };

// Every article ends up somewhere: in the footer of the story it repeats, or as the original of a new
// story (even when nothing else covers it). Pass `articles` oldest first, so the first report is the original.
export function planStories<T extends Groupable>(articles: T[], existing: Array<Groupable & { storyId: number }>): StoryPlan<T> {
  const plan: StoryPlan<T> = { create: [], attach: [] };
  type Original = Groupable & { storyId?: number; group?: { original: T; similar: T[] } };
  const originals: Original[] = [...existing];
  for (const article of articles) {
    const [match] = findSimilarArticles(article, originals);
    if (match?.group) match.group.similar.push(article);
    else if (match?.storyId !== undefined) plan.attach.push({ storyId: match.storyId, article });
    else {
      const group = { original: article, similar: [] as T[] };
      plan.create.push(group);
      originals.push({ id: article.id, sourceId: article.sourceId, title: article.title, url: article.url, group });
    }
  }
  return plan;
}
