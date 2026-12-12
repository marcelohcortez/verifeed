import { describe, expect, it } from "vitest";
import { canonicalizeUrl, clusterArticles, deduplicateArticles, findSimilarArticles, pickTopic, planStories } from "./intelligence";

const article = (title: string, url: string) => ({ title, url, description: "", publisher: "Test", publishedAt: null, originalLanguage: "English" });

describe("article intelligence primitives", () => {
  it("removes tracking parameters from source URLs", () => {
    expect(canonicalizeUrl("https://example.com/story?utm_source=news#read")).toBe("https://example.com/story");
  });
  it("deduplicates canonical URLs", () => {
    expect(deduplicateArticles([article("A", "https://example.com/a?utm_source=x"), article("A again", "https://example.com/a")])).toHaveLength(1);
  });
  it("clusters similar headlines into one story", () => {
    expect(clusterArticles([article("Central bank raises interest rates", "https://a.test/1"), article("Central bank raises interest rates today", "https://b.test/2"), article("Bitcoin network activity rises", "https://c.test/3")])).toHaveLength(2);
  });
  it("finds similar articles from other sources only, best match first, without duplicate URLs", () => {
    const original = { title: "Central bank raises interest rates", url: "https://a.test/1", sourceId: 1 };
    const result = findSimilarArticles(original, [
      { title: "Central bank raises interest rates today", url: "https://b.test/2", sourceId: 2 },
      { title: "Central bank raises interest rates today", url: "https://b.test/2?utm_source=x", sourceId: 3 },
      { title: "Central bank raises interest rates again", url: "https://same-source.test/3", sourceId: 1 },
      { title: "Bitcoin network activity rises", url: "https://c.test/4", sourceId: 4 },
    ]);
    expect(result.map(r => r.url)).toEqual(["https://b.test/2"]);
  });
  it("picks the topic with the most keyword hits and falls back to global-news", () => {
    const topics = [
      { slug: "cybersecurity", keywords: "ransomware, data breach", priority: 85 },
      { slug: "crypto", keywords: "bitcoin", priority: 90 },
      { slug: "global-news", keywords: "diplomacy", priority: 70 },
    ];
    expect(pickTopic("Ransomware gang behind data breach", topics)?.slug).toBe("cybersecurity");
    expect(pickTopic("Local bakery wins award", topics)?.slug).toBe("global-news");
  });
  it("does not match headlines that only share filler words or a single word", () => {
    const original = { title: "What to know about the new US ban on hemp products", url: "https://a.test/1", sourceId: 1 };
    expect(findSimilarArticles(original, [
      { title: "What you need to know about celebrating Lucia in Sweden", url: "https://b.test/2", sourceId: 2 },
      { title: "What do we know about Sweden's 2027 budget", url: "https://c.test/3", sourceId: 3 },
    ])).toHaveLength(0);
  });
  it("matches topic keywords as whole words, not inside other words", () => {
    const topics = [
      { slug: "artificial-intelligence", keywords: "AI, LLM", priority: 85 },
      { slug: "cybersecurity", keywords: "cyberattack, ransomware", priority: 85 },
      { slug: "global-news", keywords: "diplomacy", priority: 70 },
    ];
    expect(pickTopic("Czech government shuts down IT systems to contain cyberattack", topics)?.slug).toBe("cybersecurity");
    expect(pickTopic("New AI model released", topics)?.slug).toBe("artificial-intelligence");
    expect(pickTopic("Police seize ransomware sites", topics)?.slug).toBe("cybersecurity");
  });
  it("keeps every article: groups repeats and still creates stories for single-source news", () => {
    const plan = planStories([
      { id: 1, sourceId: 1, title: "Palo Alto firewall flaw exploited in attacks", url: "https://a.test/1" },
      { id: 2, sourceId: 2, title: "Palo Alto warns of exploited firewall flaw", url: "https://b.test/2" },
      { id: 3, sourceId: 3, title: "Cyclone lashes Maldives after floods", url: "https://c.test/3" },
      { id: 4, sourceId: 2, title: "Czech government shuts down IT systems", url: "https://b.test/4" },
    ], [{ storyId: 9, id: 100, sourceId: 4, title: "Czech government shuts down IT systems after cyberattack", url: "https://d.test/9" }]);
    expect(plan.create.map(g => [g.original.id, g.similar.map(a => a.id)])).toEqual([[1, [2]], [3, []]]);
    expect(plan.attach.map(a => [a.storyId, a.article.id])).toEqual([[9, 4]]);
  });
});
