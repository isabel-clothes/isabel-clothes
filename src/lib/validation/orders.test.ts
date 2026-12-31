import { describe, expect, it } from "vitest";
import { checkoutSchema } from "./orders";

const ITEM = "20000000-0000-4000-8000-000000000001";
const base = {
  items: JSON.stringify([{ itemId: ITEM, quantity: 1 }]),
  delivery: "pickup",
  name: "Ana Pérez",
  phone: "(849) 918-3695",
};

describe("checkoutSchema", () => {
  it("accepts pickup without address and normalizes the phone", () => {
    const parsed = checkoutSchema.safeParse(base);
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.phone).toBe("8499183695");
  });
  it("requires zone, company and address for shipping", () => {
    const parsed = checkoutSchema.safeParse({
      ...base,
      delivery: "shipping",
      zone: "",
      company: "",
      address: "",
    });
    expect(parsed.success).toBe(false);
    if (!parsed.success)
      expect(Object.keys(parsed.error.flatten().fieldErrors).sort()).toEqual([
        "address",
        "company",
        "zone",
      ]);
  });
  it("rejects broken carts and short phones", () => {
    expect(checkoutSchema.safeParse({ ...base, items: "[]" }).success).toBe(false);
    expect(checkoutSchema.safeParse({ ...base, items: "no" }).success).toBe(false);
    expect(checkoutSchema.safeParse({ ...base, phone: "123" }).success).toBe(false);
  });
});
