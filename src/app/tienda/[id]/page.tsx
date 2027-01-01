import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { AddToCartButton } from "@/features/cart/components/add-to-cart-button";
import { getItem } from "@/features/catalog/queries";
import { itemTagline, STATUS_LABEL } from "@/features/catalog/labels";
import { STORE } from "@/config/store";
import { ItemPrice, OfferBadge } from "@/features/catalog/components/item-price";
import { salePrice } from "@/features/offers/price";
import { getSessionProfile, isStaffRole } from "@/lib/auth/session";
import { formatPrice } from "@/lib/format";
import { itemImageUrl } from "@/lib/storage";

type Props = { params: Promise<{ id: string }> };

async function load(id: string) {
  return z.string().uuid().safeParse(id).success ? getItem(id) : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const item = await load((await params).id);
  return { title: item ? `${item.title} · ${STORE.name}` : STORE.name };
}

export default async function ItemPage({ params }: Props) {
  const item = await load((await params).id);
  if (!item || item.status === "draft" || item.status === "archived") notFound();

  const session = await getSessionProfile();
  const staff = session ? isStaffRole(session.profile.role) : false;
  const reserved = item.status === "reserved";
  const sold = item.status === "sold";
  const question = encodeURIComponent(
    `Hola, me interesa la pieza "${item.title}" (${formatPrice(salePrice(item.price, item.offer))}).`,
  );

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-5 px-5 py-6">
      <Link href="/tienda" className="text-sm font-semibold text-brand">
        ← Volver al catálogo
      </Link>

      <div className="grid gap-5 md:grid-cols-2">
        <div className="flex flex-col gap-2">
          {item.item_images.length === 0 ? (
            <div className="flex aspect-[4/5] items-center justify-center rounded-xl bg-brand-soft text-muted">
              Sin foto
            </div>
          ) : (
            item.item_images.map((image, index) => (
              <div
                key={image.id}
                className="relative aspect-[4/5] overflow-hidden rounded-xl bg-brand-soft"
              >
                <Image
                  src={itemImageUrl(image.path)}
                  alt={index === 0 ? item.title : `${item.title}, foto ${index + 1}`}
                  fill
                  sizes="(min-width: 768px) 50vw, 100vw"
                  priority={index === 0}
                  className="object-cover"
                />
              </div>
            ))
          )}
        </div>

        <div className="flex flex-col gap-3">
          <p className="text-sm text-muted">{item.categories?.name}</p>
          <h1 className="font-serif text-3xl">{item.title}</h1>
          <p className="text-muted">{itemTagline(item)}</p>
          {item.offer ? (
            <p className="flex flex-wrap items-center gap-2">
              <OfferBadge offer={item.offer} />
              <span className="text-sm text-muted">{item.offer.name}</span>
            </p>
          ) : null}
          <ItemPrice item={item} className="text-2xl font-bold text-brand-dark" />
          {item.condition_note ? (
            <p className="text-base">Estado: {item.condition_note}</p>
          ) : null}
          {item.description ? (
            <p className="whitespace-pre-line text-base">{item.description}</p>
          ) : null}

          {reserved || sold ? (
            <p role="status" className="rounded-xl bg-brand-soft px-4 py-3 font-semibold">
              {sold ? STATUS_LABEL.sold : "Esta pieza está reservada por otra persona."}
            </p>
          ) : null}

          {staff ? (
            <p role="status" className="rounded-xl bg-brand-soft px-4 py-3 text-base">
              Las cuentas del panel no hacen compras. Para probar un pedido, usa una
              cuenta de clienta.
            </p>
          ) : (
            <AddToCartButton
              itemId={item.id}
              available={item.status === "available"}
              maxQuantity={item.quantity}
            />
          )}
          <a
            href={`${STORE.whatsappUrl}?text=${question}`}
            className="inline-flex min-h-12 items-center justify-center rounded-xl border-[1.5px] border-brand px-5 text-base font-bold text-brand"
          >
            Preguntar por WhatsApp
          </a>
        </div>
      </div>
    </main>
  );
}
