import { createClient } from "@/lib/supabase/server";

export type OfferRow = {
  id: string;
  name: string;
  discount_pct: number;
  starts_at: string;
  ends_at: string;
  is_active: boolean;
  item_ids: string[];
};

export type CouponRow = {
  id: string;
  code: string;
  kind: "percent" | "fixed";
  value: number;
  min_subtotal: number;
  starts_at: string;
  ends_at: string | null;
  max_uses: number | null;
  one_per_customer: boolean;
  is_active: boolean;
  uses: number;
};

const OFFER_SELECT =
  "id, name, discount_pct, starts_at, ends_at, is_active, offer_items(item_id)";

type RawOffer = Omit<OfferRow, "item_ids" | "discount_pct"> & {
  discount_pct: number | string;
  offer_items: { item_id: string }[] | null;
};

const toOffer = (row: RawOffer): OfferRow => ({
  id: row.id,
  name: row.name,
  discount_pct: Number(row.discount_pct),
  starts_at: row.starts_at,
  ends_at: row.ends_at,
  is_active: row.is_active,
  item_ids: (row.offer_items ?? []).map((l) => l.item_id),
});

export async function listOffers(): Promise<OfferRow[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("offers")
    .select(OFFER_SELECT)
    .order("starts_at", { ascending: false });
  return ((data ?? []) as RawOffer[]).map(toOffer);
}

export async function getOffer(id: string): Promise<OfferRow | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("offers")
    .select(OFFER_SELECT)
    .eq("id", id)
    .maybeSingle();
  return data ? toOffer(data as RawOffer) : null;
}

type RawCoupon = Omit<CouponRow, "uses" | "value" | "min_subtotal"> & {
  value: number | string;
  min_subtotal: number | string;
};

/** Coupons with their current uses (cancelled and expired orders do not count). */
export async function listCoupons(): Promise<CouponRow[]> {
  const supabase = await createClient();
  const [{ data: coupons }, { data: redemptions }] = await Promise.all([
    supabase
      .from("coupons")
      .select(
        "id, code, kind, value, min_subtotal, starts_at, ends_at, max_uses, one_per_customer, is_active",
      )
      .order("created_at", { ascending: false }),
    supabase.from("coupon_redemptions").select("coupon_id, orders!inner(status)"),
  ]);

  const uses = new Map<string, number>();
  for (const r of (redemptions ?? []) as unknown as {
    coupon_id: string;
    orders: { status: string } | { status: string }[];
  }[]) {
    const order = Array.isArray(r.orders) ? r.orders[0] : r.orders;
    if (!order || order.status === "cancelled" || order.status === "expired") continue;
    uses.set(r.coupon_id, (uses.get(r.coupon_id) ?? 0) + 1);
  }

  return ((coupons ?? []) as RawCoupon[]).map((c) => ({
    ...c,
    value: Number(c.value),
    min_subtotal: Number(c.min_subtotal),
    uses: uses.get(c.id) ?? 0,
  }));
}
