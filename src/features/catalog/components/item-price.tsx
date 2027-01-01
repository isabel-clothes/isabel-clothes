import { formatPrice } from "@/lib/format";
import { formatPct, salePrice } from "@/features/offers/price";
import type { Item } from "../types";

/** Price of a piece: with an offer it shows the sale price and the old one crossed out. */
export function ItemPrice({
  item,
  className = "text-base font-bold text-brand-dark",
}: {
  item: Pick<Item, "price" | "offer">;
  className?: string;
}) {
  if (!item.offer) return <p className={className}>{formatPrice(item.price)}</p>;
  return (
    <p className={`${className} flex flex-wrap items-baseline gap-x-2`}>
      <span>
        <span className="sr-only">Precio con oferta: </span>
        {formatPrice(salePrice(item.price, item.offer))}
      </span>
      <s className="text-sm font-normal text-muted">
        <span className="sr-only">Precio antes: </span>
        {formatPrice(item.price)}
      </s>
    </p>
  );
}

export function OfferBadge({ offer }: { offer: NonNullable<Item["offer"]> }) {
  return (
    <span className="rounded-full bg-danger px-2.5 py-1 text-xs font-bold text-white">
      Oferta −{formatPct(offer.pct)}%
    </span>
  );
}
