import { describe, expect, it } from "vitest";
import { couponSchema, endOfDay, offerSchema, startOfDay, toDrDate } from "./offers";

const offer = {
  name: "Rebajas de enero",
  discountPct: "20",
  startsOn: "2027-01-05",
  endsOn: "2027-01-10",
  isActive: "on",
  itemIds: ["3b6f0a1e-5c1d-4e8a-9f3a-2d7c9e4b1a10"],
};

describe("offerSchema", () => {
  it("accepts a valid offer", () => {
    const parsed = offerSchema.parse(offer);
    expect(parsed.discountPct).toBe(20);
    expect(parsed.isActive).toBe(true);
  });
  it("treats a missing checkbox as off", () => {
    expect(offerSchema.parse({ ...offer, isActive: undefined }).isActive).toBe(false);
  });
  it("rejects percentages outside 0 to 90", () => {
    expect(offerSchema.safeParse({ ...offer, discountPct: "0" }).success).toBe(false);
    expect(offerSchema.safeParse({ ...offer, discountPct: "95" }).success).toBe(false);
  });
  it("rejects an end before the start", () => {
    const result = offerSchema.safeParse({ ...offer, endsOn: "2027-01-01" });
    expect(result.success).toBe(false);
  });
  it("allows a one-day offer", () => {
    expect(offerSchema.safeParse({ ...offer, endsOn: "2027-01-05" }).success).toBe(true);
  });
  it("rejects ids that are not UUIDs", () => {
    expect(offerSchema.safeParse({ ...offer, itemIds: ["x"] }).success).toBe(false);
  });
});

const coupon = {
  code: " bienvenida ",
  kind: "percent",
  value: "10",
  minSubtotal: "0",
  startsOn: "",
  endsOn: "",
  maxUses: "",
  onePerCustomer: "on",
};

describe("couponSchema", () => {
  it("uppercases the code and leaves empty optionals out", () => {
    const parsed = couponSchema.parse(coupon);
    expect(parsed.code).toBe("BIENVENIDA");
    expect(parsed.startsOn).toBeUndefined();
    expect(parsed.maxUses).toBeUndefined();
    expect(parsed.onePerCustomer).toBe(true);
  });
  it("rejects codes with spaces or symbols", () => {
    expect(couponSchema.safeParse({ ...coupon, code: "HOLA MUNDO" }).success).toBe(false);
    expect(couponSchema.safeParse({ ...coupon, code: "AB" }).success).toBe(false);
  });
  it("caps percentage coupons at 90", () => {
    expect(couponSchema.safeParse({ ...coupon, value: "95" }).success).toBe(false);
  });
  it("allows a large fixed amount", () => {
    expect(
      couponSchema.safeParse({ ...coupon, kind: "fixed", value: "500" }).success,
    ).toBe(true);
  });
  it("reads the use limit", () => {
    expect(couponSchema.parse({ ...coupon, maxUses: "50" }).maxUses).toBe(50);
    expect(couponSchema.safeParse({ ...coupon, maxUses: "0" }).success).toBe(false);
  });
  it("rejects an end before the start", () => {
    expect(
      couponSchema.safeParse({ ...coupon, startsOn: "2027-02-01", endsOn: "2027-01-01" })
        .success,
    ).toBe(false);
  });
});

describe("dates", () => {
  it("covers the whole day in Dominican time", () => {
    expect(startOfDay("2027-01-05")).toBe("2027-01-05T00:00:00-04:00");
    expect(endOfDay("2027-01-05")).toBe("2027-01-05T23:59:59-04:00");
  });
  it("shows the calendar day of the store, not of UTC", () => {
    expect(toDrDate("2027-01-06T02:00:00Z")).toBe("2027-01-05");
  });
});
