"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/session";
import type { FormState } from "@/lib/form-state";
import { createClient } from "@/lib/supabase/server";
import { couponSchema, endOfDay, offerSchema, startOfDay } from "@/lib/validation/offers";

const rawValues = (data: FormData) =>
  Object.fromEntries(
    [...data.entries()].filter(([k, v]) => k !== "itemIds" && typeof v === "string"),
  ) as Record<string, string>;

const refreshStore = () => {
  revalidatePath("/");
  revalidatePath("/tienda");
  revalidatePath("/admin/ofertas");
};

export async function saveOffer(_prev: FormState, data: FormData): Promise<FormState> {
  const { user } = await requireAdmin();
  const itemIds = data
    .getAll("itemIds")
    .filter((v): v is string => typeof v === "string");
  const values: Record<string, string> = {
    ...rawValues(data),
    itemIds: itemIds.join(","),
  };
  const parsed = offerSchema.safeParse({ ...values, itemIds });
  if (!parsed.success)
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values };

  const idResult = z.string().uuid().safeParse(values.id);
  const input = parsed.data;
  const columns = {
    name: input.name,
    discount_pct: input.discountPct,
    starts_at: startOfDay(input.startsOn),
    ends_at: endOfDay(input.endsOn),
    is_active: input.isActive,
  };

  const supabase = await createClient();
  let offerId: string;
  if (idResult.success) {
    offerId = idResult.data;
    const { error } = await supabase.from("offers").update(columns).eq("id", offerId);
    if (error)
      return { error: "No pudimos guardar la oferta. Intenta de nuevo.", values };
  } else {
    const { data: row, error } = await supabase
      .from("offers")
      .insert({ ...columns, created_by: user.id })
      .select("id")
      .single();
    if (error || !row)
      return { error: "No pudimos crear la oferta. Intenta de nuevo.", values };
    offerId = row.id;
  }

  // Sync the pieces: remove the ones that were unchecked, add the new ones.
  const { data: current } = await supabase
    .from("offer_items")
    .select("item_id")
    .eq("offer_id", offerId);
  const have = new Set((current ?? []).map((l: { item_id: string }) => l.item_id));
  const want = new Set(input.itemIds);
  const toRemove = [...have].filter((id) => !want.has(id));
  const toAdd = [...want].filter((id) => !have.has(id));

  if (toRemove.length > 0) {
    const { error } = await supabase
      .from("offer_items")
      .delete()
      .eq("offer_id", offerId)
      .in("item_id", toRemove);
    if (error)
      return { error: "La oferta se guardó, pero no pudimos quitar piezas.", values };
  }
  if (toAdd.length > 0) {
    const { error } = await supabase
      .from("offer_items")
      .insert(toAdd.map((item_id) => ({ offer_id: offerId, item_id })));
    if (error)
      return { error: "La oferta se guardó, pero no pudimos agregar piezas.", values };
  }

  refreshStore();
  revalidatePath(`/admin/ofertas/${offerId}`);
  if (!idResult.success) redirect(`/admin/ofertas/${offerId}?nueva=1`);
  return { message: "Oferta guardada.", values };
}

export async function deleteOffer(data: FormData): Promise<void> {
  await requireAdmin();
  const id = z.string().uuid().safeParse(data.get("id"));
  if (!id.success) return;
  const supabase = await createClient();
  await supabase.from("offers").delete().eq("id", id.data);
  refreshStore();
  redirect("/admin/ofertas");
}

export async function createCoupon(_prev: FormState, data: FormData): Promise<FormState> {
  const { user } = await requireAdmin();
  const values = rawValues(data);
  const parsed = couponSchema.safeParse(values);
  if (!parsed.success)
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values };

  const input = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.from("coupons").insert({
    code: input.code,
    kind: input.kind,
    value: input.value,
    min_subtotal: input.minSubtotal,
    starts_at: input.startsOn ? startOfDay(input.startsOn) : new Date().toISOString(),
    ends_at: input.endsOn ? endOfDay(input.endsOn) : null,
    max_uses: input.maxUses ?? null,
    one_per_customer: input.onePerCustomer,
    created_by: user.id,
  });
  if (error) {
    if (error.code === "23505")
      return { fieldErrors: { code: ["Ya existe un cupón con ese código"] }, values };
    return { error: "No pudimos crear el cupón. Intenta de nuevo.", values };
  }

  revalidatePath("/admin/cupones");
  return { message: `Cupón ${input.code} creado.` };
}

export async function setCouponActive(data: FormData): Promise<void> {
  await requireAdmin();
  const id = z.string().uuid().safeParse(data.get("id"));
  if (!id.success) return;
  const supabase = await createClient();
  await supabase
    .from("coupons")
    .update({ is_active: data.get("active") === "true" })
    .eq("id", id.data);
  revalidatePath("/admin/cupones");
}
