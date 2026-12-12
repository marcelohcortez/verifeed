import { createHash } from "node:crypto";
import { jwtVerify } from "jose";
import { getUserByOpenId } from "../db.js";
import { COOKIE_NAME } from "../../shared/const.js";

export const SESSION_COOKIE = COOKIE_NAME;

// Deliberately minimal and transport-agnostic: both Express's req/res (local
// dev) and Vercel's Node serverless req/res (production) satisfy these
// shapes, since both are built on Node's http.IncomingMessage/ServerResponse.
type MinimalRequest = { headers: { cookie?: string; authorization?: string; "x-real-ip"?: string | string[]; "x-forwarded-for"?: string | string[] }; socket?: { remoteAddress?: string } };
type MinimalResponse = { setHeader(name: string, value: string | string[]): void };

type SessionUser = Exclude<Awaited<ReturnType<typeof getUserByOpenId>>, undefined> | null;
export type TrpcContext = { req: MinimalRequest; res: MinimalResponse; user: SessionUser; clientAddress?: string };

// Vercel sets these headers itself (a client cannot forge them there). Elsewhere they are whatever
// the client sends, so only the socket address is trusted.
function clientAddressOf(req: MinimalRequest) {
  const first = (value?: string | string[]) => (Array.isArray(value) ? value[0] : value)?.split(",")[0]?.trim();
  if (process.env.VERCEL) return first(req.headers["x-real-ip"]) ?? first(req.headers["x-forwarded-for"]) ?? "unknown";
  return req.socket?.remoteAddress ?? "unknown";
}

// No fallback value: with the source public, a built-in secret would be a known secret.
function secret() { const value = process.env.JWT_SECRET; if (!value) throw new Error("JWT_SECRET is not configured"); return new TextEncoder().encode(value); }
function readCookie(req: MinimalRequest, name: string) { const value = req.headers.cookie?.split(";").map(part => part.trim()).find(part => part.startsWith(`${name}=`)); return value ? decodeURIComponent(value.slice(name.length + 1)) : null; }

export async function createContext(opts: { req: MinimalRequest; res: MinimalResponse }): Promise<TrpcContext> {
  let user: SessionUser = null;
  // The web app sends the session cookie; the Android app has no usable cookie and sends the same token as a bearer header.
  const bearer = opts.req.headers.authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  const token = bearer ?? readCookie(opts.req, SESSION_COOKIE);
  if (token) { try { const verified = await jwtVerify(token, secret()); const openId = typeof verified.payload.sub === "string" ? verified.payload.sub : ""; const found = openId ? await getUserByOpenId(openId) : undefined; user = found && verified.payload.pv === passwordVersion(found.passwordHash) ? found : null; } catch { user = null; } }
  return { req: opts.req, res: opts.res, user, clientAddress: clientAddressOf(opts.req) };
}

// A token only stays valid while the password it was issued under is unchanged,
// so changing the password signs out every other device.
function passwordVersion(passwordHash: string | null) { return createHash("sha256").update(passwordHash ?? "").digest("hex").slice(0, 16); }

export async function createSessionToken(openId: string, passwordHash: string) { const { SignJWT } = await import("jose"); return new SignJWT({ role: "admin", pv: passwordVersion(passwordHash) }).setProtectedHeader({ alg: "HS256" }).setSubject(openId).setIssuedAt().setExpirationTime("30d").sign(secret()); }
