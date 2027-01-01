import { describe, expect, it } from "vitest";
import { affiliationDecisionSchema } from "./affiliation";

const ID = "20000000-0000-4000-8000-000000000001";

describe("affiliationDecisionSchema", () => {
  it("approves without a note", () => {
    expect(
      affiliationDecisionSchema.safeParse({ requestId: ID, decision: "approve" }).success,
    ).toBe(true);
  });
  it("requires a reason to reject", () => {
    expect(
      affiliationDecisionSchema.safeParse({
        requestId: ID,
        decision: "reject",
        note: " ",
      }).success,
    ).toBe(false);
    expect(
      affiliationDecisionSchema.safeParse({
        requestId: ID,
        decision: "reject",
        note: "Datos incompletos",
      }).success,
    ).toBe(true);
  });
});
