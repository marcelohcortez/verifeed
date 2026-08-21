import { describe, expect, it } from "vitest";
import { SYNTHESIS_SECTIONS, formatUpdateLabel } from "./pipeline";

describe("news synthesis contract", () => {
  it("keeps the six required section titles exact and ordered", () => {
    expect(SYNTHESIS_SECTIONS).toEqual([
      "What Happened",
      "What Is Confirmed",
      "Different Accounts",
      "Context",
      "What Remains Uncertain",
      "References",
    ]);
  });

  it("formats update labels as dd/mm/yyyy", () => {
    expect(formatUpdateLabel(new Date(2026, 7, 20))).toBe("Updated in 20/08/2026");
  });
});
