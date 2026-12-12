import "dotenv/config";
import type { VercelRequest, VercelResponse } from "../../server/_core/vercel.js";
import { createHash, timingSafeEqual } from "node:crypto";
import { executeNewsUpdate } from "../../server/pipeline.js";

// Compare secrets in constant time (hashed first, so the lengths always match).
const sameSecret = (a: string, b: string) => timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());

// Vercel Cron sends `Authorization: Bearer $CRON_SECRET` automatically when a
// CRON_SECRET env var is set. We also accept the legacy `x-scheduled-job-secret`
// header so any external scheduler (e.g. a manual curl, or UptimeRobot) can
// trigger the same endpoint. Both are checked against SCHEDULED_JOB_SECRET.
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "method-not-allowed" });
    return;
  }

  const configuredSecret = process.env.SCHEDULED_JOB_SECRET;
  const authHeader = req.headers.authorization;
  const legacyHeader = req.headers["x-scheduled-job-secret"];
  const bearerOk = typeof authHeader === "string" && !!configuredSecret && sameSecret(authHeader, `Bearer ${configuredSecret}`);
  const legacyOk = typeof legacyHeader === "string" && !!configuredSecret && sameSecret(legacyHeader, configuredSecret);

  if (!configuredSecret || configuredSecret.startsWith("mock_") || !(bearerOk || legacyOk)) {
    res.status(403).json({ error: "scheduled-auth-required" });
    return;
  }

  try {
    const result = await executeNewsUpdate("automatic");
    res.status(200).json({ ok: true, ...result });
  } catch (error) {
    console.error("[daily-news]", error);
    res.status(500).json({ error: "Scheduled update failed", timestamp: new Date().toISOString() });
  }
}
