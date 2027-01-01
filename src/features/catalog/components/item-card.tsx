import Image from "next/image";
import Link from "next/link";
import { itemImageUrl } from "@/lib/storage";
import { isEarlyAccess, itemTagline, STATUS_LABEL } from "../labels";
import type { Item } from "../types";
import { ItemPrice, OfferBadge } from "./item-price";

export function ItemCard({ item, href }: { item: Item; href: string }) {
  const cover = item.item_images[0];
  const early = isEarlyAccess(item);
  return (
    <Link href={href} className="group flex flex-col gap-2">
      <div className="relative aspect-[4/5] overflow-hidden rounded-xl bg-brand-soft">
        {cover ? (
          <Image
            src={itemImageUrl(cover.path)}
            alt={item.title}
            fill
            sizes="(min-width: 768px) 25vw, 50vw"
            className="object-cover transition-transform group-hover:scale-105"
          />
        ) : (
          <span className="flex h-full items-center justify-center text-sm text-muted">
            Sin foto
          </span>
        )}
        {item.status === "reserved" ? (
          <span className="absolute left-2 top-2 rounded-full bg-foreground px-2.5 py-1 text-xs font-bold text-white">
            {STATUS_LABEL.reserved}
          </span>
        ) : early ? (
          <span className="absolute left-2 top-2 rounded-full bg-brand px-2.5 py-1 text-xs font-bold text-white">
            Acceso anticipado
          </span>
        ) : null}
        {item.offer ? (
          <span className="absolute right-2 top-2">
            <OfferBadge offer={item.offer} />
          </span>
        ) : null}
      </div>
      <div className="flex flex-col gap-0.5">
        <h3 className="text-base font-semibold leading-snug">{item.title}</h3>
        <p className="text-sm text-muted">{itemTagline(item)}</p>
        <ItemPrice item={item} />
      </div>
    </Link>
  );
}
