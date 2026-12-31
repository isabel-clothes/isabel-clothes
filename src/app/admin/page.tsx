import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { listStaffItems } from "@/features/catalog/queries";
import { STATUS_LABEL } from "@/features/catalog/labels";
import { formatPrice } from "@/lib/format";
import { itemImageUrl } from "@/lib/storage";

export const metadata: Metadata = { title: "Piezas · Panel Isabel Clothes" };

export default async function AdminHomePage() {
  const items = await listStaffItems();
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-5 px-5 py-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-serif text-3xl">Piezas</h1>
        <Link
          href="/admin/piezas/nueva"
          className="inline-flex min-h-12 items-center rounded-xl bg-brand px-5 font-bold text-white hover:bg-brand-dark"
        >
          Nueva pieza
        </Link>
      </div>

      {items.length === 0 ? (
        <p className="rounded-xl bg-brand-soft px-5 py-8 text-center text-muted">
          Aún no hay piezas. Toca «Nueva pieza» para publicar la primera.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((item) => {
            const cover = item.item_images[0];
            return (
              <li key={item.id}>
                <Link
                  href={`/admin/piezas/${item.id}`}
                  className="flex items-center gap-3 rounded-xl border border-line bg-white p-3"
                >
                  <div className="relative h-16 w-14 shrink-0 overflow-hidden rounded-lg bg-brand-soft">
                    {cover ? (
                      <Image
                        src={itemImageUrl(cover.path)}
                        alt=""
                        fill
                        sizes="56px"
                        className="object-cover"
                      />
                    ) : null}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{item.title}</p>
                    <p className="text-sm text-muted">
                      {formatPrice(item.price)} · {item.categories?.name}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-brand-tint px-3 py-1 text-xs font-bold text-brand-dark">
                    {STATUS_LABEL[item.status]}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
