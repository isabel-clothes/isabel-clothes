import { createClient } from "@/lib/supabase/server";
import { expireOverdueOrders } from "@/features/orders/expire";
import type { Category, Item } from "./types";

const ITEM_SELECT =
  "id, title, description, category_id, subcategory, size, condition, condition_note, price, quantity, status, public_from, preferential_from, created_at, categories!inner(name, slug), item_images(id, path, position)";

const normalize = (rows: unknown): Item[] =>
  ((rows ?? []) as Item[]).map((row) => ({
    ...row,
    price: Number(row.price),
    item_images: [...(row.item_images ?? [])].sort((a, b) => a.position - b.position),
  }));

export async function listCategories(): Promise<Category[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("categories")
    .select("id, slug, name, sort_order")
    .order("sort_order");
  return (data ?? []) as Category[];
}

/** Pieces for the public store. RLS decides what each person may see. */
export async function listStoreItems(categorySlug?: string): Promise<Item[]> {
  await expireOverdueOrders();
  const supabase = await createClient();
  let query = supabase
    .from("items")
    .select(ITEM_SELECT)
    .in("status", ["available", "reserved"])
    .order("created_at", { ascending: false })
    .limit(60);
  if (categorySlug) query = query.eq("categories.slug", categorySlug);
  const { data } = await query;
  return normalize(data);
}

/** Every piece, for the staff panel (RLS returns all rows to staff only). */
export async function listStaffItems(): Promise<Item[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("items")
    .select(ITEM_SELECT)
    .order("created_at", { ascending: false })
    .limit(200);
  return normalize(data);
}

export async function getItem(id: string): Promise<Item | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("items")
    .select(ITEM_SELECT)
    .eq("id", id)
    .maybeSingle();
  return data ? normalize([data])[0] : null;
}

/** Pieces by id, as the current person is allowed to see them (used by the cart). */
export async function listItemsByIds(ids: string[]): Promise<Item[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("items").select(ITEM_SELECT).in("id", ids);
  return normalize(data);
}
