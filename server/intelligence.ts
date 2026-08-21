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

function tokens(title: string) {
  return new Set(title.toLowerCase().split(/[^a-z0-9]+/).filter(token => token.length > 3));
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
