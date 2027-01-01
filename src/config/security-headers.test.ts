import { describe, expect, it } from "vitest";
import { buildSecurityHeaders } from "./security-headers";

const get = (headers: ReturnType<typeof buildSecurityHeaders>, key: string) =>
  headers.find((h) => h.key === key)?.value ?? "";

describe("buildSecurityHeaders", () => {
  const prod = buildSecurityHeaders({
    supabaseUrl: "https://abc.supabase.co",
    dev: false,
  });
  const csp = get(prod, "Content-Security-Policy");

  it("forbids framing, plugins and foreign forms", () => {
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("form-action 'self'");
    expect(get(prod, "X-Frame-Options")).toBe("DENY");
  });

  it("does not allow eval in production, and upgrades insecure requests", () => {
    expect(csp).not.toContain("unsafe-eval");
    expect(csp).toContain("upgrade-insecure-requests");
  });

  it("allows eval and local sockets only in development", () => {
    const dev = get(
      buildSecurityHeaders({ supabaseUrl: "http://127.0.0.1:54321", dev: true }),
      "Content-Security-Policy",
    );
    expect(dev).toContain("'unsafe-eval'");
    expect(dev).toContain("http://127.0.0.1:54321");
    expect(dev).not.toContain("upgrade-insecure-requests");
  });

  it("lets the browser talk to Supabase and nobody else", () => {
    expect(csp).toContain(
      "connect-src 'self' https://*.supabase.co https://abc.supabase.co",
    );
    expect(csp).not.toContain("*.example.com");
  });

  it("ignores a Supabase URL that is not valid", () => {
    const headers = buildSecurityHeaders({ supabaseUrl: "not a url", dev: false });
    expect(get(headers, "Content-Security-Policy")).toContain("https://*.supabase.co");
  });

  it("sends HSTS and the basic hardening headers", () => {
    expect(get(prod, "Strict-Transport-Security")).toContain("max-age=31536000");
    expect(get(prod, "X-Content-Type-Options")).toBe("nosniff");
    expect(get(prod, "Referrer-Policy")).toBe("strict-origin-when-cross-origin");
  });
});
