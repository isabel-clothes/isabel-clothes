export type DeliveryMethod = "pickup" | "shipping";
export type ShippingZone = "nearby" | "nationwide";

/** Same rules as public.place_order in the database; the server is the one that decides the real total. */
export function computeTotals(input: {
  subtotal: number;
  discountPct: number;
  /** When known (server quote or estimate), it replaces the percentage. */
  discountAmount?: number;
  delivery: DeliveryMethod;
  zone?: ShippingZone;
  nearby: number;
  nationwide: number;
}) {
  const subtotalCents = Math.round(input.subtotal * 100);
  const discountCents =
    input.discountAmount !== undefined
      ? Math.round(input.discountAmount * 100)
      : Math.round((subtotalCents * input.discountPct) / 100);
  const shipping =
    input.delivery === "shipping"
      ? input.zone === "nearby"
        ? input.nearby
        : input.nationwide
      : 0;
  const shippingCents = Math.round(shipping * 100);
  return {
    subtotal: subtotalCents / 100,
    discount: discountCents / 100,
    shipping: shippingCents / 100,
    total: (subtotalCents - discountCents + shippingCents) / 100,
  };
}
