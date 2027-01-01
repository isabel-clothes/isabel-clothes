import { describe, expect, it } from "vitest";
import { discountText } from "./discount";

describe("discountText", () => {
  it("names the preferential discount, also for orders created before offers existed", () => {
    expect(discountText("preferential", null, 5)).toBe("Descuento preferencial (5%)");
    expect(discountText(null, null, 5)).toBe("Descuento preferencial (5%)");
  });

  it("names the offer", () => {
    expect(discountText("offer", "Rebajas de enero", 20)).toBe(
      "Oferta: Rebajas de enero (20%)",
    );
  });

  it("names the coupon code", () => {
    expect(discountText("coupon", "BIENVENIDA", 10)).toBe("Cupón BIENVENIDA (10%)");
  });
});
