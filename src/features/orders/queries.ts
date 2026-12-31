import { createClient } from "@/lib/supabase/server";
import { expireOverdueOrders } from "./expire";
import type { BankDetails, Order, PublicSettings } from "./types";

const ORDER_SELECT =
  "id, order_number, status, delivery_method, shipping_zone, shipping_company, recipient_name, recipient_phone, shipping_address, notes, subtotal, discount_pct, discount_amount, shipping_cost, total, expires_at, paid_at, status_note, created_at, order_items(id, item_id, title, size, unit_price, quantity), payment_proofs(id, created_at)";

const normalize = (row: Order): Order => ({
  ...row,
  subtotal: Number(row.subtotal),
  discount_pct: Number(row.discount_pct),
  discount_amount: Number(row.discount_amount),
  shipping_cost: Number(row.shipping_cost),
  total: Number(row.total),
  order_items: (row.order_items ?? []).map((l) => ({
    ...l,
    unit_price: Number(l.unit_price),
  })),
  payment_proofs: row.payment_proofs ?? [],
});

const DEFAULTS: PublicSettings = {
  reservationHours: 24,
  shippingNearby: 100,
  shippingNationwide: 200,
  weightLimitLb: 20,
  companies: ["Domex", "Vimen Pac", "Caribe Pac"],
  discountPct: 5,
  affiliationThreshold: 3000,
};

export async function getPublicSettings(): Promise<PublicSettings> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("store_settings")
    .select("key, value")
    .eq("audience", "public");
  const map = new Map(
    (data ?? []).map((row) => [row.key as string, row.value as unknown]),
  );
  const num = (key: string, fallback: number) => {
    const value = Number(map.get(key));
    return Number.isFinite(value) ? value : fallback;
  };
  const companies = map.get("shipping_companies");
  return {
    reservationHours: num("reservation_hours", DEFAULTS.reservationHours),
    shippingNearby: num("shipping_nearby", DEFAULTS.shippingNearby),
    shippingNationwide: num("shipping_nationwide", DEFAULTS.shippingNationwide),
    weightLimitLb: num("shipping_weight_limit_lb", DEFAULTS.weightLimitLb),
    companies: Array.isArray(companies) ? (companies as string[]) : DEFAULTS.companies,
    discountPct: num("preferential_discount_pct", DEFAULTS.discountPct),
    affiliationThreshold: num("affiliation_threshold", DEFAULTS.affiliationThreshold),
  };
}

/** Only visible to signed-in users (RLS). */
export async function getBankDetails(): Promise<BankDetails | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("store_settings")
    .select("value")
    .eq("key", "bank_details")
    .maybeSingle();
  return (data?.value as BankDetails | undefined) ?? null;
}

export async function listMyOrders(): Promise<Order[]> {
  await expireOverdueOrders();
  const supabase = await createClient();
  const { data } = await supabase
    .from("orders")
    .select(ORDER_SELECT)
    .order("created_at", { ascending: false })
    .limit(100);
  return ((data ?? []) as unknown as Order[]).map(normalize);
}

export async function getOrder(id: string): Promise<Order | null> {
  await expireOverdueOrders();
  const supabase = await createClient();
  const { data } = await supabase
    .from("orders")
    .select(ORDER_SELECT)
    .eq("id", id)
    .maybeSingle();
  return data ? normalize(data as unknown as Order) : null;
}
