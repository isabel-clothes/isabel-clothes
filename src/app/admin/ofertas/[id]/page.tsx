import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { deleteOffer } from "@/features/offers/actions";
import { OfferForm } from "@/features/offers/components/offer-form";
import { listPickableItems } from "@/features/offers/pickable-items";
import { getOffer } from "@/features/offers/queries";
import { requireAdmin } from "@/lib/auth/session";
import { toDrDate } from "@/lib/validation/offers";

export const metadata: Metadata = { title: "Editar oferta · Panel Isabel Clothes" };

export default async function EditOfferPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ nueva?: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const { nueva } = await searchParams;
  if (!z.string().uuid().safeParse(id).success) notFound();

  const [offer, items] = await Promise.all([getOffer(id), listPickableItems()]);
  if (!offer) notFound();

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-5 px-5 py-6">
      <Link href="/admin/ofertas" className="text-sm font-semibold text-brand">
        ← Volver a ofertas
      </Link>
      <h1 className="font-serif text-3xl">{offer.name}</h1>
      {nueva ? (
        <p
          role="status"
          className="rounded-xl bg-green-50 px-4 py-3 text-sm text-success"
        >
          Oferta creada.
        </p>
      ) : null}
      <OfferForm
        items={items}
        defaults={{
          id: offer.id,
          name: offer.name,
          discountPct: String(offer.discount_pct),
          startsOn: toDrDate(offer.starts_at),
          endsOn: toDrDate(offer.ends_at),
          isActive: offer.is_active,
          itemIds: offer.item_ids,
        }}
      />
      <form action={deleteOffer} className="border-t border-line pt-5">
        <input type="hidden" name="id" value={offer.id} />
        <button
          type="submit"
          className="min-h-12 w-full rounded-xl border border-line font-semibold text-danger"
        >
          Borrar esta oferta
        </button>
        <p className="mt-2 text-sm text-muted">
          Los pedidos ya hechos conservan su descuento. Para pausarla sin borrarla,
          apágala con «Oferta activa».
        </p>
      </form>
    </main>
  );
}
