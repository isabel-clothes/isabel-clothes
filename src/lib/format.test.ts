import { describe, expect, it } from "vitest";
import { formatDateTime, formatPrice } from "./format";

describe("formatPrice", () => {
  it("formats whole pesos without decimals", () => {
    expect(formatPrice(1200)).toBe("RD$ 1,200");
  });
  it("keeps cents when present", () => {
    expect(formatPrice(450.5)).toBe("RD$ 450.5");
  });
});

describe("formatDateTime", () => {
  it("formats in the store time zone", () => {
    expect(formatDateTime("2026-01-10T16:00:00Z")).toContain("2026");
  });
});
