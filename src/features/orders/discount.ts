export type DiscountKind = "preferential" | "offer" | "coupon";

/** Line shown next to the discount in the order, the admin view and the payment receipt. */
export function discountText(
  kind: DiscountKind | null | undefined,
  label: string | null | undefined,
  pct: number,
): string {
  if (kind === "offer") return `Oferta: ${label ?? "de temporada"} (${pct}%)`;
  if (kind === "coupon") return `Cupón ${label ?? ""} (${pct}%)`.replace("  ", " ");
  return `Descuento preferencial (${pct}%)`;
}
