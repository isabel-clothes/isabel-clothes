import { describe, expect, it } from "vitest";
import { couponState, windowState } from "./status";

const now = new Date("2027-01-10T12:00:00Z");
const base = {
  starts_at: "2027-01-05T04:00:00Z",
  ends_at: "2027-01-15T04:00:00Z",
  is_active: true,
};

describe("windowState", () => {
  it("is active inside the window", () => expect(windowState(base, now)).toBe("active"));
  it("is scheduled before it starts", () =>
    expect(windowState({ ...base, starts_at: "2027-02-01T04:00:00Z" }, now)).toBe(
      "scheduled",
    ));
  it("has ended after its end", () =>
    expect(windowState({ ...base, ends_at: "2027-01-09T04:00:00Z" }, now)).toBe("ended"));
  it("is off when switched off, whatever the dates", () =>
    expect(windowState({ ...base, is_active: false }, now)).toBe("off"));
  it("never ends without an end date", () =>
    expect(windowState({ ...base, ends_at: null }, now)).toBe("active"));
});

describe("couponState", () => {
  it("is exhausted at its limit", () =>
    expect(couponState({ ...base, max_uses: 3, uses: 3 }, now)).toBe("exhausted"));
  it("is active below its limit", () =>
    expect(couponState({ ...base, max_uses: 3, uses: 2 }, now)).toBe("active"));
  it("has no limit when max_uses is empty", () =>
    expect(couponState({ ...base, max_uses: null, uses: 999 }, now)).toBe("active"));
});
