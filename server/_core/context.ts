import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import { jwtVerify } from "jose";
import { getUserByOpenId } from "../db";
import { COOKIE_NAME } from "@shared/const";

export const SESSION_COOKIE = COOKIE_NAME;

type SessionUser = Exclude<Awaited<ReturnType<typeof getUserByOpenId>>, undefined> | null;
export type TrpcContext = { req: CreateExpressContextOptions["req"]; res: CreateExpressContextOptions["res"]; user: SessionUser };

function secret() { return new TextEncoder().encode(process.env.JWT_SECRET || "local-development-secret-change-me"); }
function readCookie(req: CreateExpressContextOptions["req"], name: string) { const value = req.headers.cookie?.split(";").map(part => part.trim()).find(part => part.startsWith(`${name}=`)); return value ? decodeURIComponent(value.slice(name.length + 1)) : null; }

export async function createContext(opts: CreateExpressContextOptions): Promise<TrpcContext> {
  let user: SessionUser = null;
  const token = readCookie(opts.req, SESSION_COOKIE);
  if (token) { try { const verified = await jwtVerify(token, secret()); const openId = typeof verified.payload.sub === "string" ? verified.payload.sub : ""; if (openId) user = await getUserByOpenId(openId) ?? null; } catch { user = null; } }
  return { req: opts.req, res: opts.res, user };
}

export async function createSessionToken(openId: string) { const { SignJWT } = await import("jose"); return new SignJWT({ role: "admin" }).setProtectedHeader({ alg: "HS256" }).setSubject(openId).setIssuedAt().setExpirationTime("30d").sign(secret()); }
