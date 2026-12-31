/** Returns a same-site path, or the fallback. Blocks open redirects. */
export function safeNext(value: string | null | undefined, fallback = "/tienda"): string {
  if (!value) return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\"))
    return fallback;
  return value;
}
