"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import {
  addLine,
  CART_KEY,
  parseCart,
  removeLine,
  serializeCart,
  setLineQuantity,
  type CartLine,
} from "./cart";

const listeners = new Set<() => void>();
let memoryRaw = ""; // fallback when localStorage is blocked

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function getSnapshot(): string {
  try {
    return window.localStorage.getItem(CART_KEY) ?? memoryRaw;
  } catch {
    return memoryRaw;
  }
}

function write(lines: CartLine[]) {
  memoryRaw = serializeCart(lines);
  try {
    window.localStorage.setItem(CART_KEY, memoryRaw);
  } catch {
    /* storage unavailable: the in-memory copy keeps the cart for this visit */
  }
  listeners.forEach((listener) => listener());
}

export function useCart() {
  const raw = useSyncExternalStore(subscribe, getSnapshot, () => "");
  const lines = useMemo(() => parseCart(raw), [raw]);

  const add = useCallback(
    (itemId: string, quantity = 1) =>
      write(addLine(parseCart(getSnapshot()), itemId, quantity)),
    [],
  );
  const setQuantity = useCallback(
    (itemId: string, quantity: number) =>
      write(setLineQuantity(parseCart(getSnapshot()), itemId, quantity)),
    [],
  );
  const remove = useCallback(
    (itemId: string) => write(removeLine(parseCart(getSnapshot()), itemId)),
    [],
  );
  const clear = useCallback(() => write([]), []);

  return {
    lines,
    count: lines.reduce((n, l) => n + l.quantity, 0),
    add,
    setQuantity,
    remove,
    clear,
  };
}
