import { describe, expect, it } from "vitest";
import { publishWindow } from "./window";

const now = new Date("2026-01-10T12:00:00.000Z");

describe("publishWindow", () => {
  it("opens to everyone now when there is no early access", () => {
    expect(publishWindow(0, now)).toEqual({
      public_from: "2026-01-10T12:00:00.000Z",
      preferential_from: null,
    });
  });
  it("gives preferential customers a head start", () => {
    expect(publishWindow(3, now)).toEqual({
      public_from: "2026-01-13T12:00:00.000Z",
      preferential_from: "2026-01-10T12:00:00.000Z",
    });
  });
});
