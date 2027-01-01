import { describe, expect, it } from "vitest";
import { estimateDiscount, formatPct, offerAmount, salePrice } from "./price";

describe("salePrice", () => {
  it("applies the percentage", () => {
    expect(salePrice(3200, { pct: 20, name: "Enero" })).toBe(2560);
  });
  it("keeps the price without an offer", () => {
    expect(salePrice(3200, null)).toBe(3200);
  });
  it("rounds to cents", () => {
    expect(salePrice(999, { pct: 12.5, name: "x" })).toBe(874.12);
  });
});

describe("offerAmount", () => {
  it("adds the discount of the lines that have an offer", () => {
    expect(
      offerAmount([
        { price: 1000, quantity: 2, offer: { pct: 10, name: "x" } },
        { price: 500, quantity: 1 },
      ]),
    ).toBe(200);
  });
});

describe("formatPct", () => {
  it("drops useless decimals", () => {
    expect(formatPct(20)).toBe("20");
    expect(formatPct(12.5)).toBe("12.5");
  });
});

describe("estimateDiscount", () => {
  it("picks the preferential discount when it is larger", () => {
    expect(
      estimateDiscount({ subtotal: 1000, preferentialPct: 5, offerAmount: 20 }),
    ).toEqual({
      kind: "preferential",
      amount: 50,
    });
  });
  it("picks the offer when it is larger, never the sum", () => {
    expect(
      estimateDiscount({ subtotal: 1000, preferentialPct: 5, offerAmount: 200 }),
    ).toEqual({
      kind: "offer",
      amount: 200,
    });
  });
  it("gives nothing when there is no discount", () => {
    expect(
      estimateDiscount({ subtotal: 1000, preferentialPct: 0, offerAmount: 0 }),
    ).toEqual({
      kind: null,
      amount: 0,
    });
  });
});
