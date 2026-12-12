// Fetches the original article and reduces it to plain-text paragraphs for reading inside the app.
// Page addresses come from third-party feeds, so the fetch is guarded: public http(s) hosts only,
// redirects checked one by one, a size cap and a timeout. Only text is kept, never the page's HTML.
// Paywalled or blocking sites are not worked around.
import { lookup } from "node:dns/promises";
import { BlockList, isIP } from "node:net";
import { Readability } from "@mozilla/readability";
import { parseHTML } from "linkedom";

export type ArticleText = { status: "ok"; text: string } | { status: "paywalled" | "unavailable"; text: "" };

const MAX_BYTES = 3_000_000;
const MAX_TEXT = 100_000;
const MIN_ARTICLE_CHARS = 500;

const blocked = new BlockList();
for (const [net, prefix] of [["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["224.0.0.0", 3]] as const) blocked.addSubnet(net, prefix, "ipv4");
for (const [net, prefix] of [["::", 128], ["::1", 128], ["64:ff9b::", 96], ["fc00::", 7], ["fe80::", 10], ["ff00::", 8]] as const) blocked.addSubnet(net, prefix, "ipv6");

export function isPublicAddress(address: string): boolean {
  const family = isIP(address);
  if (!family) return false;
  return !blocked.check(address, family === 4 ? "ipv4" : "ipv6");
}

async function assertPublicUrl(url: URL) {
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error("Unsupported address");
  const host = url.hostname.replace(/^\[|\]$/g, "");
  const addresses = isIP(host) ? [host] : (await lookup(host, { all: true })).map(a => a.address);
  if (!addresses.length || !addresses.every(isPublicAddress)) throw new Error("Address is not public");
}

async function fetchPage(address: string): Promise<string> {
  let url = new URL(address);
  const signal = AbortSignal.timeout(12_000);
  for (let hop = 0; hop < 6; hop++) {
    await assertPublicUrl(url);
    const response = await fetch(url, { redirect: "manual", signal, headers: { "user-agent": "VeriFeed/1.0 (personal news reader)", accept: "text/html,application/xhtml+xml" } });
    const location = response.headers.get("location");
    if (response.status >= 300 && response.status < 400 && location) { url = new URL(location, url); continue; }
    if (!response.ok) throw new Error(`Page returned ${response.status}`);
    if (!/text\/html|application\/xhtml/i.test(response.headers.get("content-type") ?? "")) throw new Error("Not a web page");
    const chunks: Uint8Array[] = [];
    let size = 0;
    for await (const chunk of response.body as unknown as AsyncIterable<Uint8Array>) {
      size += chunk.length;
      if (size > MAX_BYTES) throw new Error("Page is too large");
      chunks.push(chunk);
    }
    const bytes = Buffer.concat(chunks);
    const charset = response.headers.get("content-type")?.match(/charset=([\w-]+)/i)?.[1] ?? "utf-8";
    try { return new TextDecoder(charset).decode(bytes); } catch { return new TextDecoder().decode(bytes); }
  }
  throw new Error("Too many redirects");
}

export function extractArticle(html: string): ArticleText {
  // Publishers mark subscriber-only articles this way (schema.org); what they serve is a teaser.
  if (/"isAccessibleForFree"\s*:\s*"?false/i.test(html)) return { status: "paywalled", text: "" };
  const { document } = parseHTML(html);
  const article = new Readability(document as unknown as Document).parse();
  if (!article?.content) return { status: "unavailable", text: "" };
  const body = parseHTML(`<!DOCTYPE html><html><body>${article.content}</body></html>`).document;
  const selector = "p, h2, h3, h4, li, blockquote, pre";
  const paragraphs = Array.from(body.querySelectorAll(selector) as unknown as Element[])
    .filter(el => !el.querySelector(selector)) // innermost blocks only, so nothing is repeated
    .map(el => (el.textContent ?? "").replace(/\s+/g, " ").trim())
    .filter(Boolean);
  const text = paragraphs.join("\n\n").slice(0, MAX_TEXT);
  return text.length >= MIN_ARTICLE_CHARS ? { status: "ok", text } : { status: "unavailable", text: "" };
}

export async function fetchArticleText(url: string): Promise<ArticleText> {
  try {
    return extractArticle(await fetchPage(url));
  } catch (error) {
    console.warn("[article]", new URL(url).hostname, error instanceof Error ? error.message : error);
    return { status: "unavailable", text: "" };
  }
}
