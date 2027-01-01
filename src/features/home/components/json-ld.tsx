import { STORE } from "@/config/store";
import { siteUrl } from "@/lib/site-url";

/** Structured data so search engines understand this is a local clothing store. */
export function StoreJsonLd() {
  const data = {
    "@context": "https://schema.org",
    "@type": "ClothingStore",
    name: STORE.name,
    url: siteUrl(),
    logo: `${siteUrl()}/brand/logo-isabel-clothes-small.png`,
    image: `${siteUrl()}/brand/og-isabel-clothes.jpg`,
    telephone: STORE.phoneE164,
    address: {
      "@type": "PostalAddress",
      streetAddress: STORE.neighborhood,
      addressLocality: STORE.locality,
      addressRegion: STORE.region,
      addressCountry: "DO",
    },
    areaServed: "DO",
  };
  return (
    <script
      type="application/ld+json"
      // "<" is escaped so the JSON can never close the script tag.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
