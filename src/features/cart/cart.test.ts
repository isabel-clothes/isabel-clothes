import { describe, expect, it } from "vitest";
import { addLine, parseCart, removeLine, serializeCart, setLineQuantity } from "./cart";

const A = "20000000-0000-4000-8000-000000000001";
const B = "20000000-0000-4000-8000-000000000002";

describe("parseCart", () => {
  it("returns an empty cart for missing or broken data", () => {
    expect(parseCart(null)).toEqual([]);
    expect(parseCart("no es json")).toEqual([]);
    expect(parseCart('{"a":1}')).toEqual([]);
  });
  it("drops invalid lines and merges duplicates", () => {
    const raw = JSON.stringify([
      { itemId: A, quantity: 1 },
      { itemId: "x", quantity: 1 },
      { itemId: A, quantity: 2 },
      { itemId: B, quantity: 0 },
    ]);
    expect(parseCart(raw)).toEqual([{ itemId: A, quantity: 3 }]);
  });
});

describe("cart operations", () => {
  it("adds, updates and removes lines", () => {
    let lines = addLine([], A);
    lines = addLine(lines, B);
    lines = addLine(lines, A);
    expect(lines).toEqual([
      { itemId: A, quantity: 2 },
      { itemId: B, quantity: 1 },
    ]);
    lines = setLineQuantity(lines, A, 5);
    expect(lines[0].quantity).toBe(5);
    expect(setLineQuantity(lines, A, 0)).toEqual([{ itemId: B, quantity: 1 }]);
    expect(removeLine(lines, B)).toEqual([{ itemId: A, quantity: 5 }]);
  });
  it("round-trips through serialize/parse", () => {
    const lines = [{ itemId: A, quantity: 2 }];
    expect(parseCart(serializeCart(lines))).toEqual(lines);
  });
});
