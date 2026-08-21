import { describe, expect, it } from "vitest";
import { canonicalizeUrl, clusterArticles, deduplicateArticles } from "./intelligence";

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
});
