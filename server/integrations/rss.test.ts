import { describe, expect, it } from "vitest";
import { decodeEntities } from "./rss";

describe("feed text cleanup", () => {
  it("decodes numeric and named HTML entities", () => {
    expect(decodeEntities("Sweden&#039;s budget &amp; the &quot;plan&quot; &#x2019;")).toBe("Sweden's budget & the \"plan\" \u2019");
  });
});
