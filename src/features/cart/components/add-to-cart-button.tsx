"use client";

import Link from "next/link";
import { useCart } from "../use-cart";

export function AddToCartButton({
  itemId,
  available,
  maxQuantity,
}: {
  itemId: string;
  available: boolean;
  maxQuantity: number;
}) {
  const { lines, add } = useCart();
  const inCart = lines.find((l) => l.itemId === itemId);

  if (!available) return null;

  if (inCart && inCart.quantity >= maxQuantity) {
    return (
      <Link
        href="/carrito"
        className="inline-flex min-h-12 items-center justify-center rounded-xl bg-brand px-5 text-base font-bold text-white hover:bg-brand-dark"
      >
        Ya está en tu carrito · Ver carrito
      </Link>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={() => add(itemId)}
        className="min-h-12 rounded-xl bg-brand px-5 text-base font-bold text-white hover:bg-brand-dark"
      >
        {inCart ? "Agregar otra unidad" : "Agregar al carrito"}
      </button>
      {inCart ? (
        <p role="status" className="text-sm text-success">
          Agregada.{" "}
          <Link href="/carrito" className="font-bold underline">
            Ver carrito
          </Link>
        </p>
      ) : null}
    </div>
  );
}
