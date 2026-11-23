import { jwtVerify } from "jose";
import { getUserByOpenId } from "../db";
import { COOKIE_NAME } from "@shared/const";

export const SESSION_COOKIE = COOKIE_NAME;

// Deliberately minimal and transport-agnostic: both Express's req/res (local
// dev) and Vercel's Node serverless req/res (production) satisfy these
// shapes, since both are built on Node's http.IncomingMessage/ServerResponse.
type MinimalRequest = { headers: { cookie?: string } };
type MinimalResponse = { setHeader(name: string, value: string | string[]): void };

type SessionUser = Exclude<Awaited<ReturnType<typeof getUserByOpenId>>, undefined> | null;
export type TrpcContext = { req: MinimalRequest; res: MinimalResponse; user: SessionUser };

function secret() { return new TextEncoder().encode(process.env.JWT_SECRET || "local-development-secret-change-me"); }
function readCookie(req: MinimalRequest, name: string) { const value = req.headers.cookie?.split(";").map(part => part.trim()).find(part => part.startsWith(`${name}=`)); return value ? decodeURIComponent(value.slice(name.length + 1)) : null; }

export async function createContext(opts: { req: MinimalRequest; res: MinimalResponse }): Promise<TrpcContext> {
  let user: SessionUser = null;
  const token = readCookie(opts.req, SESSION_COOKIE);
  if (token) { try { const verified = await jwtVerify(token, secret()); const openId = typeof verified.payload.sub === "string" ? verified.payload.sub : ""; if (openId) user = await getUserByOpenId(openId) ?? null; } catch { user = null; } }
  return { req: opts.req, res: opts.res, user };
}

export async function createSessionToken(openId: string) { const { SignJWT } = await import("jose"); return new SignJWT({ role: "admin" }).setProtectedHeader({ alg: "HS256" }).setSubject(openId).setIssuedAt().setExpirationTime("30d").sign(secret()); }
