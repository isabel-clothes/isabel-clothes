import { describe, expect, it } from "vitest";
import { settingsSchema } from "./settings";

const valid = {
  bank: "Banreservas",
  accountType: "Ahorros",
  accountNumber: "000-000000-0",
  holder: "Titular de prueba",
  reservationHours: "24",
  shippingNationwide: "200",
  shippingNearby: "100",
  weightLimitLb: "20",
  discountPct: "5",
  affiliationThreshold: "3000",
};

describe("settingsSchema", () => {
  it("accepts the default settings", () => {
    expect(settingsSchema.safeParse(valid).success).toBe(true);
  });
  it("rejects account numbers with letters and out-of-range values", () => {
    expect(settingsSchema.safeParse({ ...valid, accountNumber: "abc" }).success).toBe(
      false,
    );
    expect(settingsSchema.safeParse({ ...valid, reservationHours: "0" }).success).toBe(
      false,
    );
    expect(settingsSchema.safeParse({ ...valid, discountPct: "80" }).success).toBe(false);
  });
});
