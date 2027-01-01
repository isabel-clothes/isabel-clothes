import { describe, expect, it } from "vitest";
import { shippingCostSchema, staffStatusSchema } from "./orders-admin";

const ORDER = "20000000-0000-4000-8000-000000000001";

describe("staffStatusSchema", () => {
  it("requires a reason when rejecting a proof", () => {
    expect(
      staffStatusSchema.safeParse({ orderId: ORDER, status: "pending_payment", note: "" })
        .success,
    ).toBe(false);
    expect(
      staffStatusSchema.safeParse({
        orderId: ORDER,
        status: "pending_payment",
        note: "El monto no coincide",
      }).success,
    ).toBe(true);
  });
  it("does not require a note to confirm", () => {
    expect(staffStatusSchema.safeParse({ orderId: ORDER, status: "paid" }).success).toBe(
      true,
    );
  });
  it("rejects statuses staff cannot set directly", () => {
    expect(
      staffStatusSchema.safeParse({ orderId: ORDER, status: "expired" }).success,
    ).toBe(false);
  });
});

describe("shippingCostSchema", () => {
  it("accepts a valid cost and rejects negatives", () => {
    expect(shippingCostSchema.safeParse({ orderId: ORDER, cost: "350" }).success).toBe(
      true,
    );
    expect(shippingCostSchema.safeParse({ orderId: ORDER, cost: "-1" }).success).toBe(
      false,
    );
  });
});
