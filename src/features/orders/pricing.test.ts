import { describe, expect, it } from "vitest";
import { computeTotals } from "./pricing";

const base = { nearby: 100, nationwide: 200 };

describe("computeTotals", () => {
  it("pickup has no shipping", () => {
    expect(
      computeTotals({ ...base, subtotal: 1000, discountPct: 0, delivery: "pickup" }),
    ).toEqual({
      subtotal: 1000,
      discount: 0,
      shipping: 0,
      total: 1000,
    });
  });
  it("applies the preferential discount before shipping", () => {
    expect(
      computeTotals({
        ...base,
        subtotal: 2500,
        discountPct: 5,
        delivery: "shipping",
        zone: "nearby",
      }),
    ).toEqual({
      subtotal: 2500,
      discount: 125,
      shipping: 100,
      total: 2475,
    });
  });
  it("uses the nationwide rate by default", () => {
    expect(
      computeTotals({
        ...base,
        subtotal: 1200,
        discountPct: 0,
        delivery: "shipping",
        zone: "nationwide",
      }).total,
    ).toBe(1400);
  });
});

describe("computeTotals with a known discount amount", () => {
  it("uses the amount instead of the percentage", () => {
    expect(
      computeTotals({
        nearby: 100,
        nationwide: 200,
        subtotal: 3200,
        discountPct: 0,
        discountAmount: 640,
        delivery: "shipping",
        zone: "nationwide",
      }),
    ).toEqual({ subtotal: 3200, discount: 640, shipping: 200, total: 2760 });
  });
});
