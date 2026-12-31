"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/auth/session";
import { ITEM_IMAGES_BUCKET } from "@/lib/storage";
import { itemInputSchema } from "@/lib/validation/items";
import type { FormState } from "@/lib/form-state";
import { publishWindow } from "./window";

const rawValues = (data: FormData) =>
  Object.fromEntries(
    [...data.entries()].filter(([, v]) => typeof v === "string"),
  ) as Record<string, string>;

const refresh = (id?: string) => {
  revalidatePath("/tienda");
  revalidatePath("/admin");
  if (id) {
    revalidatePath(`/tienda/${id}`);
    revalidatePath(`/admin/piezas/${id}`);
  }
};

function itemColumns(input: z.infer<typeof itemInputSchema>) {
  return {
    title: input.title,
    description: input.description,
    category_id: input.categoryId,
    subcategory: input.subcategory ?? null,
    size: input.size ?? null,
    condition: input.condition,
    condition_note: input.conditionNote ?? null,
    price: input.price,
    quantity: input.quantity,
    status: input.status,
  };
}

export async function createItem(_prev: FormState, data: FormData): Promise<FormState> {
  const { user } = await requireStaff();
  const values = rawValues(data);
  const parsed = itemInputSchema.safeParse(values);
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values };
  }

  const window =
    parsed.data.status === "available" ? publishWindow(parsed.data.earlyAccessDays) : {};
  const supabase = await createClient();
  const { data: row, error } = await supabase
    .from("items")
    .insert({ ...itemColumns(parsed.data), ...window, created_by: user.id })
    .select("id")
    .single();
  if (error || !row)
    return { error: "No pudimos guardar la pieza. Intenta de nuevo.", values };

  refresh();
  redirect(`/admin/piezas/${row.id}?nueva=1`);
}

export async function updateItem(_prev: FormState, data: FormData): Promise<FormState> {
  await requireStaff();
  const values = rawValues(data);
  const id = z.string().uuid().safeParse(values.id);
  const parsed = itemInputSchema.safeParse(values);
  if (!id.success) return { error: "Pieza no válida.", values };
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values };
  }

  const supabase = await createClient();
  const { data: current } = await supabase
    .from("items")
    .select("status")
    .eq("id", id.data)
    .maybeSingle();
  if (!current) return { error: "No encontramos la pieza.", values };

  // The visibility window is set when the piece goes from not-available to available.
  const publishing = current.status !== "available" && parsed.data.status === "available";
  const window = publishing ? publishWindow(parsed.data.earlyAccessDays) : {};

  const { error } = await supabase
    .from("items")
    .update({ ...itemColumns(parsed.data), ...window })
    .eq("id", id.data);
  if (error)
    return { error: "No pudimos guardar los cambios. Intenta de nuevo.", values };

  refresh(id.data);
  return { message: "Cambios guardados.", values };
}

const imagePath = (itemId: string) => new RegExp(`^${itemId}/[0-9a-f-]{36}\\.jpg$`);

export async function registerImages(
  itemId: string,
  paths: string[],
): Promise<{ error?: string }> {
  await requireStaff();
  const id = z.string().uuid().safeParse(itemId);
  if (!id.success || paths.length === 0 || paths.length > 10)
    return { error: "Datos no válidos." };
  if (!paths.every((p) => imagePath(id.data).test(p)))
    return { error: "Archivo no válido." };

  const supabase = await createClient();
  const { data: last } = await supabase
    .from("item_images")
    .select("position")
    .eq("item_id", id.data)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();
  const start = (last?.position ?? -1) + 1;

  const { error } = await supabase
    .from("item_images")
    .insert(paths.map((path, i) => ({ item_id: id.data, path, position: start + i })));
  if (error) return { error: "No pudimos guardar las fotos." };

  refresh(id.data);
  return {};
}

export async function deleteImage(data: FormData): Promise<void> {
  await requireStaff();
  const imageId = z.string().uuid().safeParse(data.get("imageId"));
  const itemId = z.string().uuid().safeParse(data.get("itemId"));
  if (!imageId.success || !itemId.success) return;

  const supabase = await createClient();
  const { data: image } = await supabase
    .from("item_images")
    .select("path")
    .eq("id", imageId.data)
    .eq("item_id", itemId.data)
    .maybeSingle();
  if (!image) return;

  await supabase.storage.from(ITEM_IMAGES_BUCKET).remove([image.path]);
  await supabase.from("item_images").delete().eq("id", imageId.data);
  refresh(itemId.data);
}
