import type { Express, Request, Response } from "express";
import { executeNewsUpdate } from "./pipeline.js";

export function registerScheduledRoutes(app: Express) {
  app.post("/api/scheduled/daily-news", async (req: Request, res: Response) => {
    const configuredSecret = process.env.SCHEDULED_JOB_SECRET;
    const providedSecret = req.header("x-scheduled-job-secret");
    if (!configuredSecret || configuredSecret.startsWith("mock_") || !providedSecret || providedSecret !== configuredSecret) return res.status(403).json({ error: "scheduled-auth-required" });
    try { return res.json({ ok: true, ...(await executeNewsUpdate("automatic")) }); } catch (error) { return res.status(500).json({ error: error instanceof Error ? error.message : "Scheduled update failed", timestamp: new Date().toISOString() }); }
  });
}
