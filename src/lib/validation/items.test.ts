import { describe, expect, it } from "vitest";
import { itemInputSchema } from "./items";

const base = {
  title: "Blusa floral",
  categoryId: "10000000-0000-4000-8000-000000000001",
  condition: "used",
  price: "450",
};

describe("itemInputSchema", () => {
  it("accepts a minimal piece and applies defaults", () => {
    const r = itemInputSchema.safeParse(base);
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.price).toBe(450);
      expect(r.data.quantity).toBe(1);
      expect(r.data.status).toBe("draft");
      expect(r.data.earlyAccessDays).toBe(0);
    }
  });
  it("rejects a zero or negative price", () => {
    expect(itemInputSchema.safeParse({ ...base, price: "0" }).success).toBe(false);
    expect(itemInputSchema.safeParse({ ...base, price: "-5" }).success).toBe(false);
  });
  it("limits early access to 3 days", () => {
    expect(itemInputSchema.safeParse({ ...base, earlyAccessDays: "4" }).success).toBe(
      false,
    );
    expect(itemInputSchema.safeParse({ ...base, earlyAccessDays: "3" }).success).toBe(
      true,
    );
  });
  it("turns an empty size into undefined", () => {
    const r = itemInputSchema.safeParse({ ...base, size: "  " });
    expect(r.success && r.data.size).toBeUndefined();
  });
});
