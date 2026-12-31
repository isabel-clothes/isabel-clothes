import { describe, expect, it } from "vitest";
import { newPasswordSchema, signInSchema, signUpSchema } from "./auth";

describe("auth schemas", () => {
  it("accepts a valid sign up and lowercases the email", () => {
    const r = signUpSchema.safeParse({
      fullName: "Ana Pérez",
      email: "Ana@Mail.com",
      password: "12345678",
    });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.email).toBe("ana@mail.com");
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
  it("requires a password on sign in", () => {
    expect(signInSchema.safeParse({ email: "ana@mail.com", password: "" }).success).toBe(
      false,
    );
  });
  it("checks that both passwords match", () => {
    expect(
      newPasswordSchema.safeParse({ password: "12345678", confirm: "12345679" }).success,
    ).toBe(false);
    expect(
      newPasswordSchema.safeParse({ password: "12345678", confirm: "12345678" }).success,
    ).toBe(true);
  });
});
