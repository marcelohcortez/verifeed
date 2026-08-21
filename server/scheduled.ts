import type { Express, Request, Response } from "express";
import { sdk } from "./_core/sdk";
import { executeNewsUpdate } from "./pipeline";

export function registerScheduledRoutes(app: Express) {
  app.post("/api/scheduled/daily-news", async (req: Request, res: Response) => {
    try {
      const user = await sdk.authenticateRequest(req);
      const configuredSecret = process.env.SCHEDULED_JOB_SECRET;
      const providedSecret = req.header("x-scheduled-job-secret");
      const heartbeatAuthorized = Boolean(user.isCron && user.taskUid);
      const secretAuthorized = Boolean(configuredSecret && providedSecret && providedSecret === configuredSecret && !configuredSecret.startsWith("mock_"));
      if (!heartbeatAuthorized && !secretAuthorized) {
        return res.status(403).json({ error: "scheduled-auth-required" });
      }
      const result = await executeNewsUpdate("automatic");
      return res.json({ ok: true, ...result });
    } catch (error) {
      return res.status(500).json({
        error: error instanceof Error ? error.message : "Scheduled update failed",
        timestamp: new Date().toISOString(),
      });
    }
  });
}
