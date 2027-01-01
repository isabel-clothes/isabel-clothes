"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { isStaffRole, requireUser } from "@/lib/auth/session";
import type { FormState } from "@/lib/form-state";
import { createClient } from "@/lib/supabase/server";
import { checkoutSchema } from "@/lib/validation/orders";
import { listItemsByIds } from "@/features/catalog/queries";
import type { Item } from "@/features/catalog/types";
import { expireOverdueOrders } from "./expire";
import type { CartQuote, QuoteResult } from "./types";

/** Fresh data for the cart lines (price, availability). RLS decides what the person may see. */
export async function getCartItems(ids: string[]): Promise<Item[]> {
  const valid = z.array(z.string().uuid()).max(20).safeParse(ids);
  if (!valid.success || valid.data.length === 0) return [];
  await expireOverdueOrders();
  return listItemsByIds(valid.data);
}

const COUPON_REASON: Record<string, string> = {
  not_found: "Ese código no existe. Revisa cómo está escrito.",
  inactive: "Ese cupón ya no está disponible.",
  not_started: "Ese cupón todavía no está vigente.",
  expired: "Ese cupón ya venció.",
  min_subtotal: "Tu compra no llega al mínimo que pide este cupón.",
  exhausted: "Ese cupón ya se agotó.",
  already_used: "Ya usaste este cupón.",
};

const quoteLinesSchema = z
  .array(
    z.object({ itemId: z.string().uuid(), quantity: z.number().int().min(1).max(99) }),
  )
  .min(1)
  .max(20);

/** The real discount of the cart (preferential, offers or coupon: the best one), computed by the database. */
export async function quoteCart(
  lines: { itemId: string; quantity: number }[],
  coupon: string,
): Promise<QuoteResult> {
  await requireUser("/carrito");
  const parsed = quoteLinesSchema.safeParse(lines);
  const code = z.string().trim().max(20).safeParse(coupon);
  if (!parsed.success || !code.success)
    return { ok: false, reason: "other", message: "Revisa tu carrito." };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("quote_order", {
    p_items: parsed.data.map((l) => ({ item_id: l.itemId, quantity: l.quantity })),
    p_coupon: code.data === "" ? null : code.data,
  });
  if (error) {
    if (error.message.includes("invalid_coupon"))
      return {
        ok: false,
        reason: "coupon",
        message: COUPON_REASON[error.details ?? ""] ?? "Ese cupón no es válido.",
      };
    return { ok: false, reason: "other", message: "No pudimos calcular el descuento." };
  }
  const row = (Array.isArray(data) ? data[0] : data) as {
    o_subtotal: number | string;
    o_discount: number | string;
    o_pct: number | string;
    o_kind: CartQuote["kind"];
    o_label: string | null;
  } | null;
  if (!row)
    return { ok: false, reason: "other", message: "No pudimos calcular el descuento." };
  return {
    ok: true,
    quote: {
      subtotal: Number(row.o_subtotal),
      discount: Number(row.o_discount),
      pct: Number(row.o_pct),
      kind: row.o_kind,
      label: row.o_label,
    },
  };
}

export async function placeOrder(_prev: FormState, data: FormData): Promise<FormState> {
  const { profile } = await requireUser("/carrito");
  if (isStaffRole(profile.role))
    return {
      error: "Las cuentas del panel no hacen compras. Usa una cuenta de clienta.",
    };
  const values = Object.fromEntries(
    [...data.entries()].filter(([, v]) => typeof v === "string"),
  ) as Record<string, string>;
  const parsed = checkoutSchema.safeParse(values);
  if (!parsed.success) {
    return {
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
      error: parsed.error.issues.some((i) => i.path[0] === "items")
        ? "Revisa tu carrito."
        : undefined,
      values,
    };
  }
  const input = parsed.data;

  const supabase = await createClient();
  const { data: orderId, error } = await supabase.rpc("place_order", {
    p_items: input.items.map((l) => ({ item_id: l.itemId, quantity: l.quantity })),
    p_delivery: input.delivery,
    p_zone: input.delivery === "shipping" ? (input.zone ?? null) : null,
    p_company: input.delivery === "shipping" ? (input.company ?? null) : null,
    p_name: input.name,
    p_phone: input.phone,
    p_address: input.delivery === "shipping" ? (input.address ?? null) : null,
    p_notes: input.notes ?? null,
    p_coupon: input.coupon ?? null,
  });

  if (error || !orderId) {
    if (error?.message.includes("item_unavailable")) {
      return {
        error:
          "Alguna pieza ya no está disponible. Quítala del carrito y vuelve a intentar.",
        values,
      };
    }
    if (error?.message.includes("staff_cannot_order")) {
      return { error: "Las cuentas del panel no hacen compras.", values };
    }
    if (error?.message.includes("too_many_open_orders")) {
      return {
        error:
          "Tienes varios pedidos sin pagar. Paga o cancela alguno desde «Mis pedidos» para hacer otro.",
        values,
      };
    }
    if (error?.message.includes("invalid_coupon")) {
      return {
        error:
          COUPON_REASON[error.details ?? ""] ??
          "El cupón no es válido. Quítalo o revisa el código.",
        values,
      };
    }
    return { error: "No pudimos crear el pedido. Intenta de nuevo.", values };
  }

  revalidatePath("/tienda");
  redirect(`/pedido/${orderId}?nuevo=1`);
}

const proofPath = (orderId: string) =>
  new RegExp(`^${orderId}/[0-9a-f-]{36}\\.(jpg|png|webp|pdf)$`);

export async function submitProof(
  orderId: string,
  path: string,
): Promise<{ error?: string }> {
  await requireUser("/cuenta/pedidos");
  const id = z.string().uuid().safeParse(orderId);
  if (!id.success || !proofPath(id.data).test(path))
    return { error: "Archivo no válido." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("submit_payment_proof", {
    p_order: id.data,
    p_path: path,
  });
  if (error) {
    if (error.message.includes("order_expired"))
      return { error: "La reserva de este pedido ya venció." };
    if (error.message.includes("order_not_payable"))
      return { error: "Este pedido ya no admite comprobantes." };
    return { error: "No pudimos registrar el comprobante." };
  }
  revalidatePath(`/pedido/${id.data}`);
  revalidatePath("/cuenta/pedidos");
  return {};
}

export async function cancelOrder(data: FormData): Promise<void> {
  await requireUser("/cuenta/pedidos");
  const id = z.string().uuid().safeParse(data.get("orderId"));
  if (!id.success) return;

  const supabase = await createClient();
  await supabase.rpc("cancel_my_order", { p_order: id.data });
  revalidatePath(`/pedido/${id.data}`);
  revalidatePath("/cuenta/pedidos");
  revalidatePath("/tienda");
  redirect(`/pedido/${id.data}`);
}
