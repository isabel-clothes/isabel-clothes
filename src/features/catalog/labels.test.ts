import { describe, expect, it } from "vitest";
import { isEarlyAccess, itemTagline } from "./labels";

describe("itemTagline", () => {
  it("marks unique used pieces", () => {
    expect(itemTagline({ condition: "used", quantity: 1, size: "M" })).toBe(
      "Única pieza · Talla M",
    );
  });
  it("marks new pieces and omits a missing size", () => {
    expect(itemTagline({ condition: "new", quantity: 3, size: null })).toBe("Nueva");
  });
});

describe("isEarlyAccess", () => {
  it("is true while the public opening is in the future", () => {
    const now = new Date("2026-01-10T12:00:00Z");
    expect(isEarlyAccess({ public_from: "2026-01-12T12:00:00Z" }, now)).toBe(true);
    expect(isEarlyAccess({ public_from: "2026-01-09T12:00:00Z" }, now)).toBe(false);
  });
});
