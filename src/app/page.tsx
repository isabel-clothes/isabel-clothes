import type { Metadata } from "next";
import { STORE } from "@/config/store";
import { listCategories, listStoreItems } from "@/features/catalog/queries";
import { getPublicSettings } from "@/features/orders/queries";
import { buildFaq } from "@/features/home/faq";
import { Hero } from "@/features/home/components/hero";
import { StoreJsonLd } from "@/features/home/components/json-ld";
import {
  Categories,
  Faq,
  FinalCta,
  HowItWorks,
  LatestItems,
  Preferential,
  Shipping,
  Visit,
} from "@/features/home/components/sections";

const description =
  "Ropa y calzado, nuevo y de segunda mano, y artículos para el hogar. Compra en línea, paga por transferencia y recibe en todo el país o retira en Sabaneta del Caño, Nagua.";

export const metadata: Metadata = {
  title: { absolute: `${STORE.name} · Moda para toda la familia, a buen precio` },
  description,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "es_DO",
    siteName: STORE.name,
    title: `${STORE.name} · Moda para toda la familia`,
    description,
    url: "/",
    images: [
      {
        url: "/brand/og-isabel-clothes.jpg",
        width: 1200,
        height: 630,
        alt: STORE.name,
      },
    ],
  },
  twitter: { card: "summary_large_image" },
};

export default async function Home() {
  const [items, categories, settings] = await Promise.all([
    listStoreItems(),
    listCategories(),
    getPublicSettings(),
  ]);

  const withPhoto = items.filter((i) => i.item_images.length > 0);
  const featured = withPhoto.slice(0, 6);
  const featuredIds = new Set(featured.map((i) => i.id));
  const latest = items.filter((i) => !featuredIds.has(i.id)).slice(0, 8);

  return (
    <main className="flex flex-1 flex-col">
      <StoreJsonLd />
      <Hero featured={featured} />
      <LatestItems items={latest} />
      <Categories categories={categories} />
      <HowItWorks s={settings} />
      <Shipping s={settings} />
      <Preferential s={settings} />
      <Faq entries={buildFaq(settings)} />
      <Visit />
      <FinalCta />
    </main>
  );
}
