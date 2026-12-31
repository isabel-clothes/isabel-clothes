import { describe, expect, it } from "vitest";
import { signUpSchema } from "./auth";

describe("signUpSchema", () => {
  it("accepts valid data", () => {
    expect(
      signUpSchema.safeParse({
        fullName: "Ana Pérez",
        email: "ana@mail.com",
        password: "12345678",
      }).success,
    ).toBe(true);
  });
  it("rejects a short password", () => {
    expect(
      signUpSchema.safeParse({
        fullName: "Ana Pérez",
        email: "ana@mail.com",
        password: "123",
      }).success,
    ).toBe(false);
  });
});
