"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin, requireStaff } from "@/lib/auth/session";
import type { FormState } from "@/lib/form-state";
import { createClient } from "@/lib/supabase/server";
import { shippingCostSchema, staffStatusSchema } from "@/lib/validation/orders-admin";
import { settingsSchema } from "@/lib/validation/settings";

const raw = (data: FormData) =>
  Object.fromEntries(
    [...data.entries()].filter(([, v]) => typeof v === "string"),
  ) as Record<string, string>;

const refresh = (orderId: string) => {
  revalidatePath("/admin/pedidos");
  revalidatePath(`/admin/pedidos/${orderId}`);
  revalidatePath(`/pedido/${orderId}`);
  revalidatePath("/tienda");
};

const SUCCESS: Record<string, string> = {
  paid: "Pago confirmado.",
  pending_payment:
    "Comprobante rechazado. La clienta verá el motivo y tendrá una nueva ventana de pago.",
  shipped: "Pedido marcado como enviado.",
  delivered: "Pedido marcado como entregado.",
  cancelled: "Pedido cancelado. Las piezas volvieron a la venta.",
};

export async function setOrderStatus(
  _prev: FormState,
  data: FormData,
): Promise<FormState> {
  await requireStaff();
  const values = raw(data);
  const parsed = staffStatusSchema.safeParse(values);
  if (!parsed.success)
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values };

  const supabase = await createClient();
  const { error } = await supabase.rpc("staff_set_order_status", {
    p_order: parsed.data.orderId,
    p_status: parsed.data.status,
    p_note: parsed.data.note ?? null,
  });
  if (error) {
    if (error.message.includes("invalid_transition"))
      return {
        error: "Ese cambio no es posible desde el estado actual. Recarga la página.",
        values,
      };
    return { error: "No pudimos cambiar el estado. Intenta de nuevo.", values };
  }
  refresh(parsed.data.orderId);
  return { message: SUCCESS[parsed.data.status] };
}

export async function setShippingCost(
  _prev: FormState,
  data: FormData,
): Promise<FormState> {
  await requireStaff();
  const values = raw(data);
  const parsed = shippingCostSchema.safeParse(values);
  if (!parsed.success)
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values };

  const supabase = await createClient();
  const { error } = await supabase.rpc("staff_set_shipping_cost", {
    p_order: parsed.data.orderId,
    p_cost: parsed.data.cost,
  });
  if (error) {
    if (error.message.includes("order_not_editable"))
      return { error: "Ya no se puede cambiar el envío de este pedido.", values };
    return { error: "No pudimos guardar el costo de envío.", values };
  }
  refresh(parsed.data.orderId);
  return { message: "Costo de envío actualizado. El total se recalculó.", values };
}

export async function saveSettings(_prev: FormState, data: FormData): Promise<FormState> {
  const { user } = await requireAdmin();
  const values = raw(data);
  const parsed = settingsSchema.safeParse(values);
  if (!parsed.success)
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values };
  const s = parsed.data;

  const updates: [string, unknown][] = [
    [
      "bank_details",
      {
        bank: s.bank,
        account_type: s.accountType,
        account_number: s.accountNumber,
        holder: s.holder,
      },
    ],
    ["reservation_hours", s.reservationHours],
    ["shipping_nationwide", s.shippingNationwide],
    ["shipping_nearby", s.shippingNearby],
    ["shipping_weight_limit_lb", s.weightLimitLb],
    ["preferential_discount_pct", s.discountPct],
    ["affiliation_threshold", s.affiliationThreshold],
  ];

  const supabase = await createClient();
  for (const [key, value] of updates) {
    const { data: rows, error } = await supabase
      .from("store_settings")
      .update({ value, updated_by: user.id })
      .eq("key", key)
      .select("key");
    if (error || !rows || rows.length === 0) {
      return {
        error:
          "No pudimos guardar los ajustes. Revisa que tu cuenta sea de administradora.",
        values,
      };
    }
  }
  revalidatePath("/admin/ajustes");
  revalidatePath("/carrito");
  return { message: "Ajustes guardados.", values };
}
