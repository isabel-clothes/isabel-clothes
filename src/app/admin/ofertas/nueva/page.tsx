import type { Metadata } from "next";
import Link from "next/link";
import { OfferForm } from "@/features/offers/components/offer-form";
import { listPickableItems } from "@/features/offers/pickable-items";
import { requireAdmin } from "@/lib/auth/session";
import { toDrDate } from "@/lib/validation/offers";

export const metadata: Metadata = { title: "Nueva oferta · Panel Isabel Clothes" };

export default async function NewOfferPage() {
  await requireAdmin();
  const items = await listPickableItems();
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-5 px-5 py-6">
      <Link href="/admin/ofertas" className="text-sm font-semibold text-brand">
        ← Volver a ofertas
      </Link>
      <h1 className="font-serif text-3xl">Nueva oferta</h1>
      <OfferForm
        items={items}
        defaults={{
          name: "",
          discountPct: "",
          startsOn: toDrDate(new Date()),
          endsOn: "",
          isActive: true,
          itemIds: [],
        }}
      />
    </main>
  );
}
