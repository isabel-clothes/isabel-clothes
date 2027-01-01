export type ItemOffer = { pct: number; name: string };

const cents = (n: number) => Math.round(n * 100) / 100;

/** Discount per unit, rounded like the database does (round to 2 decimals). */
export const unitDiscount = (price: number, pct: number) => cents((price * pct) / 100);

/** Price of one unit with the offer applied. */
export const salePrice = (price: number, offer?: ItemOffer | null) =>
  offer ? cents(price - unitDiscount(price, offer.pct)) : price;

/** Total offer discount of an order: each line rounds on its own, same as place_order. */
export const offerAmount = (
  lines: { price: number; quantity: number; offer?: ItemOffer | null }[],
) =>
  cents(
    lines.reduce(
      (sum, l) =>
        l.offer ? sum + cents((l.price * l.quantity * l.offer.pct) / 100) : sum,
      0,
    ),
  );

/** "20" or "12.5", never "20.00". */
export const formatPct = (pct: number) => String(Number(pct.toFixed(2)));

/**
 * Estimate of the single discount an order gets, for guests and while the server quote loads.
 * The server (quote_order / place_order) has the last word.
 */
export function estimateDiscount(input: {
  subtotal: number;
  preferentialPct: number;
  offerAmount: number;
}): { kind: "preferential" | "offer" | null; amount: number } {
  const preferential = cents((input.subtotal * input.preferentialPct) / 100);
  if (Math.max(preferential, input.offerAmount) <= 0) return { kind: null, amount: 0 };
  return preferential >= input.offerAmount
    ? { kind: "preferential", amount: preferential }
    : { kind: "offer", amount: Math.min(input.offerAmount, input.subtotal) };
}
