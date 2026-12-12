import { rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createContext } from "./_core/context";
import { seedAdminUser } from "./db";
import { hashPassword } from "./passwordAuth";
import { appRouter } from "./routers";

// Runs against a throwaway local database file, never the configured Turso one.
const file = path.join(tmpdir(), `verifeed-limit-test-${process.pid}.db`);

async function attempt(address: string, password: string) {
  const ctx = await createContext({ req: { headers: {}, socket: { remoteAddress: address } }, res: { setHeader: () => {} } });
  return appRouter.createCaller(ctx).auth.login({ username: "admin", password }).then(() => "ok", (e: { code: string }) => e.code);
}

describe("login limit", () => {
  beforeAll(async () => {
    process.env.TURSO_DATABASE_URL = pathToFileURL(file).href;
    process.env.TURSO_AUTH_TOKEN = "local";
    process.env.JWT_SECRET = "test-only-session-secret";
    delete process.env.VERCEL;
    await seedAdminUser("admin", await hashPassword("the-right-password"));
  });
  afterAll(() => { try { rmSync(file, { force: true }); } catch { /* Windows may still hold it */ } });

  it("allows five wrong attempts per hour, then refuses even the right password", async () => {
    const results: string[] = [];
    for (let i = 0; i < 5; i++) results.push(await attempt("10.0.0.1", "wrong"));
    expect(results).toEqual(Array(5).fill("UNAUTHORIZED"));
    expect(await attempt("10.0.0.1", "wrong")).toBe("TOO_MANY_REQUESTS");
    expect(await attempt("10.0.0.1", "the-right-password")).toBe("TOO_MANY_REQUESTS");
  });

  it("does not block other addresses, and a successful sign-in resets the count", async () => {
    for (let i = 0; i < 4; i++) await attempt("10.0.0.2", "wrong");
    expect(await attempt("10.0.0.2", "the-right-password")).toBe("ok");
    for (let i = 0; i < 4; i++) expect(await attempt("10.0.0.2", "wrong")).toBe("UNAUTHORIZED");
  });

  it("holds when many guesses arrive at once", async () => {
    const results = await Promise.all(Array.from({ length: 12 }, () => attempt("10.0.0.3", "wrong")));
    expect(results.filter(r => r === "UNAUTHORIZED").length).toBeLessThanOrEqual(5);
  });
});
