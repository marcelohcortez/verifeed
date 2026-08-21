import { describe, expect, it, vi } from "vitest";
import { sendTelegramDigest } from "./integrations/telegram";

describe("notification configuration", () => {
  it("uses the configured Telegram token and chat ID for the API request", async () => {
    const originalFetch = globalThis.fetch;
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      expect(String(input)).toContain("bottest_telegram_bot_token_123/sendMessage");
      const body = JSON.parse(String(init?.body));
      expect(body.chat_id).toBe("test_telegram_chat_id_123");
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    });
    globalThis.fetch = fetchMock as typeof fetch;
    const previousToken = process.env.TELEGRAM_BOT_TOKEN;
    const previousChat = process.env.TELEGRAM_CHAT_ID;
    process.env.TELEGRAM_BOT_TOKEN = "test_telegram_bot_token_123";
    process.env.TELEGRAM_CHAT_ID = "test_telegram_chat_id_123";
    await expect(sendTelegramDigest({ title: "Test", links: [] })).resolves.toEqual({ sent: true });
    process.env.TELEGRAM_BOT_TOKEN = previousToken;
    process.env.TELEGRAM_CHAT_ID = previousChat;
    globalThis.fetch = originalFetch;
    expect(fetchMock).toHaveBeenCalledOnce();
  });
});
