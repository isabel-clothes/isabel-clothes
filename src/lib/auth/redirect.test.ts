import { describe, expect, it } from "vitest";
import { safeNext } from "./redirect";

describe("safeNext", () => {
  it("keeps same-site paths", () => {
    expect(safeNext("/cuenta/pedidos")).toBe("/cuenta/pedidos");
  });
  it("falls back for external or malformed targets", () => {
    expect(safeNext("https://evil.com")).toBe("/cuenta");
    expect(safeNext("//evil.com")).toBe("/cuenta");
    expect(safeNext("/\\evil.com")).toBe("/cuenta");
    expect(safeNext(null)).toBe("/cuenta");
  });
});
