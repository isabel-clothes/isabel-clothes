import { z } from "zod";

export type CartLine = { itemId: string; quantity: number };

export const CART_KEY = "isabel-clothes:cart:v1";
export const MAX_CART_LINES = 20;
const MAX_QUANTITY = 99;

const lineSchema = z.object({
  itemId: z.string().uuid(),
  quantity: z.number().int().min(1).max(MAX_QUANTITY),
});

/** Reads the stored cart defensively: anything invalid is dropped, duplicates are merged. */
export function parseCart(raw: string | null | undefined): CartLine[] {
  if (!raw) return [];
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(data)) return [];

  const merged = new Map<string, number>();
  for (const entry of data) {
    const parsed = lineSchema.safeParse(entry);
    if (!parsed.success) continue;
    merged.set(
      parsed.data.itemId,
      Math.min(
        MAX_QUANTITY,
        (merged.get(parsed.data.itemId) ?? 0) + parsed.data.quantity,
      ),
    );
  }
  return [...merged]
    .slice(0, MAX_CART_LINES)
    .map(([itemId, quantity]) => ({ itemId, quantity }));
}

export const serializeCart = (lines: CartLine[]): string => JSON.stringify(lines);

export function addLine(lines: CartLine[], itemId: string, quantity = 1): CartLine[] {
  if (lines.some((l) => l.itemId === itemId)) {
    return lines.map((l) =>
      l.itemId === itemId
        ? { ...l, quantity: Math.min(MAX_QUANTITY, l.quantity + quantity) }
        : l,
    );
  }
  if (lines.length >= MAX_CART_LINES) return lines;
  return [...lines, { itemId, quantity }];
}

export function setLineQuantity(
  lines: CartLine[],
  itemId: string,
  quantity: number,
): CartLine[] {
  if (quantity < 1) return removeLine(lines, itemId);
  return lines.map((l) =>
    l.itemId === itemId ? { ...l, quantity: Math.min(MAX_QUANTITY, quantity) } : l,
  );
}

export const removeLine = (lines: CartLine[], itemId: string): CartLine[] =>
  lines.filter((l) => l.itemId !== itemId);
