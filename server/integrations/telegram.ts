export async function sendTelegramDigest(input: { title: string; links: Array<{ topic: string; title: string; url: string; updated?: boolean }> }) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId || token.startsWith("mock_") || chatId.startsWith("mock_")) return { sent: false as const, reason: "missing-config" };
  const grouped = new Map<string, typeof input.links>();
  for (const link of input.links) grouped.set(link.topic, [...(grouped.get(link.topic) ?? []), link]);
  const lines = [`<b>${input.title}</b>`, ""];
  for (const [topic, links] of Array.from(grouped.entries())) {
    lines.push(`<b>${topic}</b>`);
    for (const link of links) lines.push(`• <a href="${link.url}">${link.title}</a>${link.updated ? " · updated" : ""}`);
    lines.push("");
  }
  const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ chat_id: chatId, text: lines.join("\n"), parse_mode: "HTML", disable_web_page_preview: true }) });
  if (!response.ok) throw new Error(`Telegram delivery failed with ${response.status}`);
  return { sent: true as const };
}
