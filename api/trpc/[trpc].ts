import "dotenv/config";
import type { VercelRequest, VercelResponse } from "@vercel/node";
import { nodeHTTPRequestHandler } from "@trpc/server/adapters/node-http";
import { appRouter } from "../../server/routers";
import { createContext } from "../../server/_core/context";

export default async function handler(req: VercelRequest, res: VercelResponse) {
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
