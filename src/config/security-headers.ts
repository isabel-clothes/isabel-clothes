export type Header = { key: string; value: string };

const originOf = (url: string | undefined): string | null => {
  try {
    return url ? new URL(url).origin : null;
  } catch {
    return null;
  }
};

/**
 * Security headers for every response. The CSP keeps inline scripts because Next.js uses them to
 * hydrate; everything else is closed: no plugins, no framing, no other origins for data or forms.
 * A nonce-based CSP would be stricter, but it forces every page to render per request.
 */
export function buildSecurityHeaders(options: {
  supabaseUrl?: string;
  dev: boolean;
}): Header[] {
  const supabase = originOf(options.supabaseUrl);
  const supabaseHosts = ["https://*.supabase.co", ...(supabase ? [supabase] : [])];
  const devConnect = options.dev ? ["ws://localhost:*", "http://localhost:*"] : [];

  const csp = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${options.dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: ${supabaseHosts.join(" ")}`,
    "font-src 'self' data:",
    `connect-src 'self' ${[...supabaseHosts, "wss://*.supabase.co", ...devConnect].join(" ")}`,
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(options.dev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");

  return [
    { key: "Content-Security-Policy", value: csp },
    { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    {
      key: "Permissions-Policy",
      value: "camera=(self), microphone=(), geolocation=(), payment=(), usb=()",
    },
    { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  ];
}
