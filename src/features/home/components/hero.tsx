import Image from "next/image";
import Link from "next/link";
import { itemImageUrl } from "@/lib/storage";
import { formatPrice } from "@/lib/format";
import { salePrice } from "@/features/offers/price";
import type { Item } from "@/features/catalog/types";
import { FeaturedCarousel, type Slide } from "./featured-carousel";

export const primaryButton =
  "inline-flex min-h-12 items-center justify-center rounded-xl bg-brand px-6 font-bold text-white hover:bg-brand-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";
export const secondaryButton =
  "inline-flex min-h-12 items-center justify-center rounded-xl border-[1.5px] border-brand px-6 font-bold text-brand hover:bg-brand-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

/** Carousel of featured pieces; the logo while the catalog has no photos. */
export function Hero({ featured }: { featured: Item[] }) {
  const slides: Slide[] = featured.map((item) => ({
    id: item.id,
    href: `/tienda/${item.id}`,
    title: item.title,
    price: formatPrice(salePrice(item.price, item.offer)),
    was: item.offer ? formatPrice(item.price) : undefined,
    src: itemImageUrl(item.item_images[0].path),
  }));
  return (
    <section className="bg-brand-soft">
      <div className="mx-auto grid w-full max-w-5xl items-center gap-8 px-5 py-10 md:grid-cols-2 md:py-16">
        <div className="flex flex-col gap-5">
          <h1 className="font-serif text-4xl leading-tight text-brand-dark md:text-5xl">
            Moda para toda la familia, a buen precio
          </h1>
          <p className="text-lg text-muted">
            Ropa y calzado, nuevo y de segunda mano, y artículos para el hogar. Desde
            Sabaneta del Caño, Nagua, a todo el país.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href="/tienda" className={primaryButton}>
              Ver el catálogo
            </Link>
            <Link href="/registro" className={secondaryButton}>
              Crear cuenta
            </Link>
          </div>
          <p className="text-sm text-muted">
            ¿Ya tienes cuenta?{" "}
            <Link href="/ingresar" className="font-bold text-brand underline">
              Ingresar
            </Link>
          </p>
        </div>

        {slides.length > 0 ? (
          <FeaturedCarousel slides={slides} />
        ) : (
          <Image
            src="/brand/logo-isabel-clothes-small.png"
            alt="Isabel Clothes"
            width={480}
            height={320}
            priority
            className="mx-auto h-auto w-64 md:w-96"
          />
        )}
      </div>
    </section>
  );
}
