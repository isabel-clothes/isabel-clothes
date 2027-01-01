import { createClient } from "@/lib/supabase/server";
import { expireOverdueOrders } from "./expire";
import type { BankDetails, Order, OrderStatus, PublicSettings } from "./types";

export const ORDER_SELECT =
  "id, customer_id, order_number, status, delivery_method, shipping_zone, shipping_company, recipient_name, recipient_phone, shipping_address, notes, subtotal, discount_pct, discount_kind, discount_label, discount_amount, shipping_cost, total, expires_at, paid_at, status_note, created_at, order_items(id, item_id, title, size, unit_price, quantity), payment_proofs(id, created_at)";

export const normalizeOrder = (row: Order): Order => ({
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

/** Only the orders the person placed themselves (staff can read every order, so RLS alone is not enough here). */
export async function listMyOrders(userId: string): Promise<Order[]> {
  await expireOverdueOrders();
  const supabase = await createClient();
  const { data } = await supabase
    .from("orders")
    .select(ORDER_SELECT)
    .eq("customer_id", userId)
    .order("created_at", { ascending: false })
    .limit(100);
  return ((data ?? []) as unknown as Order[]).map(normalizeOrder);
}

export async function getOrder(id: string): Promise<Order | null> {
  await expireOverdueOrders();
  const supabase = await createClient();
  const { data } = await supabase
    .from("orders")
    .select(ORDER_SELECT)
    .eq("id", id)
    .maybeSingle();
  return data ? normalizeOrder(data as unknown as Order) : null;
}

export type OrderAlert = {
  id: string;
  order_number: number;
  status_note: string;
  expires_at: string;
};

/**
 * Orders where the store rejected the payment proof and the customer still has to act:
 * back to "pending payment" with the reason in status_note. Uploading a new proof clears it.
 */
export async function listOrderAlerts(userId: string): Promise<OrderAlert[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("orders")
    .select("id, order_number, status_note, expires_at")
    .eq("customer_id", userId)
    .eq("status", "pending_payment")
    .not("status_note", "is", null)
    .order("created_at", { ascending: false })
    .limit(20);
  return (data ?? []) as OrderAlert[];
}

/** Orders for the staff panel (RLS only returns rows to staff). */
export async function listStaffOrders(statuses?: OrderStatus[]): Promise<Order[]> {
  await expireOverdueOrders();
  const supabase = await createClient();
  let query = supabase
    .from("orders")
    .select(ORDER_SELECT)
    .order("created_at", { ascending: false })
    .limit(200);
  if (statuses && statuses.length > 0) query = query.in("status", statuses);
  const { data } = await query;
  return ((data ?? []) as unknown as Order[]).map(normalizeOrder);
}

export async function countOrdersToReview(): Promise<number> {
  const supabase = await createClient();
  const { count } = await supabase
    .from("orders")
    .select("id", { count: "exact", head: true })
    .eq("status", "payment_review");
  return count ?? 0;
}

export type ProofLink = { id: string; url: string; isPdf: boolean; createdAt: string };

/** Short-lived links (5 min) to the payment proofs; the bucket is private. Staff only. */
export async function getProofLinks(orderId: string): Promise<ProofLink[]> {
  const supabase = await createClient();
  const { data: proofs } = await supabase
    .from("payment_proofs")
    .select("id, path, created_at")
    .eq("order_id", orderId)
    .order("created_at", { ascending: true });
  if (!proofs || proofs.length === 0) return [];

  const { data: signed } = await supabase.storage.from("payment-proofs").createSignedUrls(
    proofs.map((p) => p.path as string),
    300,
  );
  return proofs.flatMap((proof, index) => {
    const url = signed?.[index]?.signedUrl;
    return url
      ? [
          {
            id: proof.id as string,
            url,
            isPdf: (proof.path as string).endsWith(".pdf"),
            createdAt: proof.created_at as string,
          },
        ]
      : [];
  });
}

export async function getAllSettings() {
  const supabase = await createClient();
  const { data } = await supabase.from("store_settings").select("key, value");
  return new Map((data ?? []).map((row) => [row.key as string, row.value as unknown]));
}
