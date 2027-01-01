"use client";

import { useCart } from "@/features/cart/use-cart";
import { signOut } from "../actions";

/** Signs out and empties the cart, so the next person on this device does not inherit it. */
export function SignOutButton() {
  const { clear } = useCart();
  return (
    <form action={signOut} onSubmit={() => clear()}>
      <button
        type="submit"
        className="min-h-12 w-full rounded-xl border-[1.5px] border-line font-semibold"
      >
        Cerrar sesión
      </button>
    </form>
  );
}
