"use client";

import { useEffect } from "react";
import { useCart } from "../use-cart";

/** Empties the cart once the order has been created. */
export function ClearCart() {
  const { clear } = useCart();
  useEffect(() => {
    clear();
  }, [clear]);
  return null;
}
