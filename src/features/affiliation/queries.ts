import { createClient } from "@/lib/supabase/server";

export type Eligibility = { eligible: boolean; best_subtotal: number; threshold: number };
export type MyAffiliation = {
  eligibility: Eligibility;
  pending: boolean;
  lastRejectionNote: string | null;
};

export async function getMyAffiliation(userId: string): Promise<MyAffiliation> {
  const supabase = await createClient();
  const [{ data: eligibility }, { data: last }] = await Promise.all([
    supabase.rpc("affiliation_eligibility"),
    supabase
      .from("affiliation_requests")
      .select("status, note")
      .eq("user_id", userId)
      .order("requested_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);
  const e = (eligibility ?? {
    eligible: false,
    best_subtotal: 0,
    threshold: 3000,
  }) as Eligibility;
  return {
    eligibility: {
      eligible: Boolean(e.eligible),
      best_subtotal: Number(e.best_subtotal),
      threshold: Number(e.threshold),
    },
    pending: last?.status === "pending",
    lastRejectionNote:
      last?.status === "rejected" ? ((last.note as string | null) ?? "") : null,
  };
}

export type PendingAffiliation = {
  id: string;
  requested_at: string;
  profiles: { full_name: string | null; phone: string | null } | null;
  orders: { order_number: number; subtotal: number } | null;
};

export async function listPendingAffiliations(): Promise<PendingAffiliation[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("affiliation_requests")
    .select(
      "id, requested_at, profiles(full_name, phone), orders(order_number, subtotal)",
    )
    .eq("status", "pending")
    .order("requested_at", { ascending: true });
  return ((data ?? []) as unknown as PendingAffiliation[]).map((row) => ({
    ...row,
    orders: row.orders ? { ...row.orders, subtotal: Number(row.orders.subtotal) } : null,
  }));
}

export async function countPendingAffiliations(): Promise<number> {
  const supabase = await createClient();
  const { count } = await supabase
    .from("affiliation_requests")
    .select("id", { count: "exact", head: true })
    .eq("status", "pending");
  return count ?? 0;
}
