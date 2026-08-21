import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "./passwordAuth";

describe("password authentication", () => {
  it("stores a salted hash and verifies only the matching password", async () => {
    const first = await hashPassword("example-password");
    const second = await hashPassword("example-password");
    expect(first).not.toBe(second);
    expect(await verifyPassword("example-password", first)).toBe(true);
    expect(await verifyPassword("wrong-password", first)).toBe(false);
  });
});
