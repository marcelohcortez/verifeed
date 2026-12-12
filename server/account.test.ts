import { rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createContext } from "./_core/context";
import { getUserByUsername, seedAdminUser } from "./db";
import { hashPassword } from "./passwordAuth";
import { appRouter } from "./routers";

// Runs against a throwaway local database file, never the configured Turso one.
const file = path.join(tmpdir(), `verifeed-account-test-${process.pid}.db`);

async function callerFor(token?: string) {
  const cookies: string[] = [];
  const ctx = await createContext({ req: { headers: token ? { authorization: `Bearer ${token}` } : {} }, res: { setHeader: (_n, v) => { cookies.push(String(v)); } } });
  return { caller: appRouter.createCaller(ctx), user: ctx.user };
}
const login = async (username: string, password: string) => (await (await callerFor()).caller.auth.login({ username, password, includeToken: true })).token!;

describe("account changes", () => {
  beforeAll(async () => {
    process.env.TURSO_DATABASE_URL = pathToFileURL(file).href;
    process.env.TURSO_AUTH_TOKEN = "local";
    process.env.JWT_SECRET = "test-only-session-secret";
    await seedAdminUser("first", await hashPassword("original-password"));
  });
  afterAll(() => { try { rmSync(file, { force: true }); } catch { /* Windows may still hold it */ } });

  it("requires the current password", async () => {
    const { caller } = await callerFor(await login("first", "original-password"));
    await expect(caller.account.update({ currentPassword: "wrong", newPassword: "a-brand-new-password" })).rejects.toThrow("Current password is incorrect");
  });

  it("changes username and password, and signs out older sessions", async () => {
    const oldToken = await login("first", "original-password");
    const otherDevice = await login("first", "original-password");
    const { caller } = await callerFor(oldToken);
    const result = await caller.account.update({ currentPassword: "original-password", username: "second", newPassword: "a-brand-new-password", includeToken: true });

    expect((await callerFor(otherDevice)).user).toBeNull();
    expect((await callerFor(result.token)).user?.username).toBe("second");
    expect(await getUserByUsername("first")).toBeUndefined();
    await expect(login("second", "original-password")).rejects.toThrow("Invalid username or password");
    expect(await login("second", "a-brand-new-password")).toBeTruthy();
    const me = await (await callerFor(result.token)).caller.auth.me();
    expect(me).not.toHaveProperty("passwordHash");
  });
});
