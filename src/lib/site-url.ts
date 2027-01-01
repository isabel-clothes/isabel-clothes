/**
 * Public address of the site, used for absolute links in metadata, the sitemap
 * and social previews. Set NEXT_PUBLIC_SITE_URL once the real domain exists.
 */
export function siteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return explicit.replace(/\/+$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercel) return `https://${vercel}`;
  return "http://localhost:3000";
}
