// The parts of Vercel's Node function signature this project uses. Declared here so the large
// @vercel/node package (and its dependency tree) is not needed just for types.
import type { IncomingMessage, ServerResponse } from "node:http";

export type VercelRequest = IncomingMessage & { query: Record<string, string | string[] | undefined>; body?: unknown };
export type VercelResponse = ServerResponse & { status(code: number): VercelResponse; json(body: unknown): VercelResponse };
