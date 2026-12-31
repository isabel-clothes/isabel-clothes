import { describe, expect, it } from "vitest";
import { formatPrice } from "./format";

describe("formatPrice", () => {
  it("formats whole pesos without decimals", () => {
    expect(formatPrice(1200)).toBe("RD$ 1,200");
  });
  it("keeps cents when present", () => {
    expect(formatPrice(450.5)).toBe("RD$ 450.5");
  });
});
