export type OfferState = "active" | "scheduled" | "ended" | "off";
export type CouponState = OfferState | "exhausted";

export const OFFER_STATE_LABEL: Record<CouponState, string> = {
  active: "Vigente",
  scheduled: "Programada",
  ended: "Terminada",
  off: "Apagada",
  exhausted: "Agotado",
};

type Window = { starts_at: string; ends_at: string | null; is_active: boolean };

export function windowState(w: Window, now: Date = new Date()): OfferState {
  if (!w.is_active) return "off";
  if (now < new Date(w.starts_at)) return "scheduled";
  if (w.ends_at && now >= new Date(w.ends_at)) return "ended";
  return "active";
}

export function couponState(
  c: Window & { max_uses: number | null; uses: number },
  now: Date = new Date(),
): CouponState {
  const state = windowState(c, now);
  if (state === "active" && c.max_uses !== null && c.uses >= c.max_uses)
    return "exhausted";
  return state;
}
