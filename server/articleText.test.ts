import { describe, expect, it } from "vitest";
import { extractArticle, fetchArticleText, isPublicAddress } from "./articleText";

const paragraph = "The council voted on Tuesday to approve the new transport plan after a long debate. ".repeat(3);
const page = (extra = "") => `<!DOCTYPE html><html><head><title>Plan approved</title>${extra}</head><body><nav><a href="/">Home</a> Subscribe to our newsletter</nav><article><h1>Plan approved</h1><p>${paragraph}</p><h2>What happens next</h2><p>${paragraph}</p><ul><li><p>Work starts in May.</p></li></ul><script>alert("x")</script></article><footer>All rights reserved</footer></body></html>`;

describe("reading an article in the app", () => {
  it("keeps the article as plain-text paragraphs, without navigation or scripts", () => {
    const result = extractArticle(page());
    expect(result.status).toBe("ok");
    expect(result.text.split("\n\n")).toContain("What happens next");
    expect(result.text.match(/Work starts in May/g)).toHaveLength(1);
    expect(result.text).not.toMatch(/alert|Subscribe|<p>/);
  });
  it("does not pass off a subscriber teaser as the story", () => {
    expect(extractArticle(page('<script type="application/ld+json">{"isAccessibleForFree": false}</script>')).status).toBe("paywalled");
  });
  it("only fetches public addresses", async () => {
    for (const address of ["127.0.0.1", "10.1.2.3", "192.168.1.1", "169.254.169.254", "::1", "::ffff:127.0.0.1", "fd00::1"]) expect(isPublicAddress(address)).toBe(false);
    expect(isPublicAddress("93.184.216.34")).toBe(true);
    expect((await fetchArticleText("http://127.0.0.1:1/private")).status).toBe("unavailable");
    expect((await fetchArticleText("file:///etc/passwd")).status).toBe("unavailable");
  });
});
