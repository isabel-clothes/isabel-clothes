"use client";

import Link from "next/link";
import { useCart } from "../use-cart";

export function CartLink() {
  const { count } = useCart();
  return (
    <Link
      href="/carrito"
      className="inline-flex min-h-11 items-center gap-2 rounded-full border-[1.5px] border-brand px-4 text-sm font-bold text-brand"
    >
      Carrito{count > 0 ? ` (${count})` : ""}
    </Link>
  );
}
