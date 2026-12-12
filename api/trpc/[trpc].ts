import "dotenv/config";
import type { VercelRequest, VercelResponse } from "../../server/_core/vercel.js";
import { nodeHTTPRequestHandler } from "@trpc/server/adapters/node-http";
import { appRouter } from "../../server/routers.js";
import { createContext } from "../../server/_core/context.js";
import { applyCors } from "../../server/_core/cors.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (applyCors(req, res)) return;
  const raw = req.query.trpc;
  const path = typeof raw === "string" ? raw : Array.isArray(raw) ? raw.join("/") : "";
  await nodeHTTPRequestHandler({
    router: appRouter,
    createContext,
    req,
    res,
    path,
  });
}
