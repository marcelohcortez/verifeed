import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import { COOKIE_NAME } from "../shared/const";
import type { TrpcContext } from "./_core/context";

type SetHeaderCall = { name: string; value: string | string[] };

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(): { ctx: TrpcContext; setHeaderCalls: SetHeaderCall[] } {
  const setHeaderCalls: SetHeaderCall[] = [];

  const user: AuthenticatedUser = {
    id: 1,
    openId: "sample-user",
    email: "sample@example.com",
    name: "Sample User",
    loginMethod: "manus",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  const ctx: TrpcContext = {
    user,
    req: { headers: {} },
    res: {
      setHeader: (name: string, value: string | string[]) => {
        setHeaderCalls.push({ name, value });
      },
    },
  };

  return { ctx, setHeaderCalls };
}

describe("auth.logout", () => {
  it("clears the session cookie and reports success", async () => {
    const { ctx, setHeaderCalls } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.auth.logout();

    expect(result).toEqual({ success: true });
    expect(setHeaderCalls).toHaveLength(1);
    expect(setHeaderCalls[0]?.name).toBe("Set-Cookie");
    const cookie = String(setHeaderCalls[0]?.value);
    expect(cookie).toContain(`${COOKIE_NAME}=;`);
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("Secure");
    expect(cookie).toContain("SameSite=None");
    expect(cookie).toContain("Path=/");
    expect(cookie).toContain("Max-Age=0");
  });
});
