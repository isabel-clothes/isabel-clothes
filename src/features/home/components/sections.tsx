import Link from "next/link";
import { STORE } from "@/config/store";
import { formatPrice } from "@/lib/format";
import { ItemCard } from "@/features/catalog/components/item-card";
import type { Category, Item } from "@/features/catalog/types";
import type { PublicSettings } from "@/features/orders/types";
import { primaryButton, secondaryButton } from "./hero";
import { InstallApp } from "./install-app";

const wrap = "mx-auto w-full max-w-5xl px-5";
const h2 = "font-serif text-2xl text-brand-dark md:text-3xl";

export function LatestItems({ items }: { items: Item[] }) {
  if (items.length === 0) return null;
  return (
    <section className={`${wrap} flex flex-col gap-5 py-10`}>
      <div className="flex items-end justify-between gap-3">
        <h2 className={h2}>Novedades</h2>
        <Link
          href="/tienda"
          className="min-h-11 content-center font-bold text-brand underline"
        >
          Ver todo
        </Link>
      </div>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-6 md:grid-cols-4">
        {items.map((item) => (
          <li key={item.id}>
            <ItemCard item={item} href={`/tienda/${item.id}`} />
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Categories({ categories }: { categories: Category[] }) {
  if (categories.length === 0) return null;
  return (
    <section className="bg-brand-soft">
      <div className={`${wrap} flex flex-col gap-5 py-10`}>
        <h2 className={h2}>Compra por categoría</h2>
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-5">
          {categories.map((c) => (
            <li key={c.id}>
              <Link
                href={`/tienda?categoria=${c.slug}`}
                className="flex min-h-20 items-center justify-center rounded-xl border-[1.5px] border-line bg-white px-3 text-center font-serif text-xl text-brand-dark hover:border-brand"
              >
                {c.name}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function HowItWorks({ s }: { s: PublicSettings }) {
  const steps: [string, string][] = [
    ["Elige tus piezas", "Mira el catálogo y agrega al carrito lo que te guste."],
    [
      `Reservamos por ${s.reservationHours} horas`,
      "Al hacer el pedido, tus piezas quedan apartadas solo para ti.",
    ],
    [
      "Paga y sube el comprobante",
      "Depósito o transferencia a Banreservas. Subes la foto del comprobante desde tu celular.",
    ],
    [
      "Recibe o retira",
      "Te la enviamos a cualquier parte del país o la retiras en la tienda.",
    ],
  ];
  return (
    <section className={`${wrap} flex flex-col gap-6 py-10`}>
      <h2 className={h2}>Cómo comprar</h2>
      <ol className="grid gap-4 md:grid-cols-4">
        {steps.map(([title, text], i) => (
          <li key={title} className="flex gap-3 md:flex-col">
            <span
              aria-hidden="true"
              className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand font-bold text-white"
            >
              {i + 1}
            </span>
            <div className="flex flex-col gap-1">
              <h3 className="font-bold">{title}</h3>
              <p className="text-muted">{text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function Shipping({ s }: { s: PublicSettings }) {
  const options = [
    {
      name: "A todo el país",
      price: formatPrice(s.shippingNationwide),
      note: `Hasta ${s.weightLimitLb} lb, con ${s.companies.join(", ")}.`,
    },
    {
      name: "Sectores cercanos",
      price: formatPrice(s.shippingNearby),
      note: `Hasta ${STORE.nearbyRadiusKm} km de la tienda.`,
    },
    {
      name: "Retiro en la tienda",
      price: "Gratis",
      note: `${STORE.neighborhood}, ${STORE.locality}.`,
    },
  ];
  return (
    <section className="bg-brand-soft">
      <div className={`${wrap} flex flex-col gap-5 py-10`}>
        <h2 className={h2}>Envíos y retiro</h2>
        <ul className="grid gap-3 md:grid-cols-3">
          {options.map((o) => (
            <li
              key={o.name}
              className="flex flex-col gap-1 rounded-xl border border-line bg-white p-5"
            >
              <h3 className="font-bold">{o.name}</h3>
              <p className="font-serif text-2xl text-brand-dark">{o.price}</p>
              <p className="text-muted">{o.note}</p>
            </li>
          ))}
        </ul>
        <p className="text-muted">
          Si tu pedido pesa más de {s.weightLimitLb} lb, te confirmamos el costo del
          envío.
        </p>
      </div>
    </section>
  );
}

export function Preferential({ s }: { s: PublicSettings }) {
  const perks = [
    `${s.discountPct} % de descuento en tus compras`,
    "Acceso anticipado, hasta 3 días antes, a piezas nuevas",
    "Ofertas de temporada para clientes preferenciales",
  ];
  return (
    <section className="bg-brand-dark text-white">
      <div className={`${wrap} flex flex-col gap-4 py-10`}>
        <h2 className="font-serif text-2xl md:text-3xl">Clientes preferenciales</h2>
        <p className="max-w-2xl text-lg">
          Después de una compra pagada de {formatPrice(s.affiliationThreshold)} o más, sin
          contar el envío, puedes solicitar tu afiliación desde tu cuenta.
        </p>
        <ul className="list-disc space-y-1 pl-5">
          {perks.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
        <div>
          <Link
            href="/registro"
            className="inline-flex min-h-12 items-center justify-center rounded-xl bg-white px-6 font-bold text-brand-dark hover:bg-brand-tint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            Crear mi cuenta
          </Link>
        </div>
      </div>
    </section>
  );
}

export function Faq({ entries }: { entries: { question: string; answer: string }[] }) {
  return (
    <section className={`${wrap} flex flex-col gap-5 py-10`}>
      <h2 className={h2}>Preguntas frecuentes</h2>
      <div className="flex flex-col gap-2">
        {entries.map((e) => (
          <details
            key={e.question}
            className="group rounded-xl border border-line bg-white px-4 open:bg-brand-soft"
          >
            <summary className="flex min-h-12 cursor-pointer list-none items-center [&::-webkit-details-marker]:hidden justify-between gap-3 py-2 font-bold focus-visible:outline-2 focus-visible:outline-brand">
              {e.question}
              <span
                aria-hidden="true"
                className="text-xl text-brand transition-transform group-open:rotate-45"
              >
                +
              </span>
            </summary>
            <p className="pb-4 text-muted">{e.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function Visit() {
  return (
    <section className="bg-brand-soft">
      <div className={`${wrap} flex flex-col gap-4 py-10`}>
        <h2 className={h2}>Visítanos</h2>
        <address className="not-italic text-lg">
          {STORE.name}
          <br />
          {STORE.location}
        </address>
        <p className="text-muted">
          Escríbenos por WhatsApp para coordinar un retiro o resolver cualquier duda.
        </p>
        <div>
          <a href={STORE.whatsappUrl} className={secondaryButton}>
            WhatsApp {STORE.whatsappDisplay}
          </a>
        </div>
        <InstallApp />
      </div>
    </section>
  );
}

export function FinalCta() {
  return (
    <section className={`${wrap} flex flex-col items-center gap-4 py-12 text-center`}>
      <h2 className={h2}>Encuentra algo que te guste</h2>
      <Link href="/tienda" className={primaryButton}>
        Ver el catálogo
      </Link>
    </section>
  );
}
