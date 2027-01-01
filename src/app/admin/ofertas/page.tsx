import type { Metadata } from "next";
import Link from "next/link";
import { OFFER_STATE_LABEL, windowState } from "@/features/offers/status";
import { listOffers } from "@/features/offers/queries";
import { requireAdmin } from "@/lib/auth/session";
import { formatDay } from "@/lib/format";

export const metadata: Metadata = { title: "Ofertas · Panel Isabel Clothes" };

export default async function OffersPage() {
  await requireAdmin();
  const offers = await listOffers();
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-5 px-5 py-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-serif text-3xl">Ofertas</h1>
        <Link
          href="/admin/ofertas/nueva"
          className="inline-flex min-h-12 items-center rounded-xl bg-brand px-5 font-bold text-white hover:bg-brand-dark"
        >
          Nueva oferta
        </Link>
      </div>
      <p className="text-muted">
        Una oferta baja el precio de las piezas que elijas durante unas fechas. En cada
        pedido se aplica un solo descuento: el mayor entre el preferencial, la oferta y el
        cupón.
      </p>

      {offers.length === 0 ? (
        <p className="rounded-xl bg-brand-soft px-5 py-8 text-center text-muted">
          Aún no hay ofertas. Toca «Nueva oferta» para crear la primera.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {offers.map((offer) => (
            <li key={offer.id}>
              <Link
                href={`/admin/ofertas/${offer.id}`}
                className="flex items-center gap-3 rounded-xl border border-line bg-white p-4"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">
                    {offer.name} · {offer.discount_pct}%
                  </p>
                  <p className="text-sm text-muted">
                    {formatDay(offer.starts_at)} al {formatDay(offer.ends_at)} ·{" "}
                    {offer.item_ids.length}{" "}
                    {offer.item_ids.length === 1 ? "pieza" : "piezas"}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-brand-tint px-3 py-1 text-xs font-bold text-brand-dark">
                  {OFFER_STATE_LABEL[windowState(offer)]}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
