import { createClient } from "@/lib/supabase/server";

/** Releases pieces whose reservation ran out. Idempotent; the database does the work. */
export async function expireOverdueOrders(): Promise<void> {
  const supabase = await createClient();
  await supabase.rpc("expire_overdue_orders");
}
