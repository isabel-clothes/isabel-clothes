import { z } from "zod";

const emptyToUndefined = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

export const STAFF_STATUSES = [
  "paid",
  "pending_payment",
  "shipped",
  "delivered",
  "cancelled",
] as const;

/** A rejected proof (payment_review -> pending_payment) must say why; the customer reads it. */
export const staffStatusSchema = z
  .object({
    orderId: z.string().uuid(),
    status: z.enum(STAFF_STATUSES),
    note: z.preprocess(
      emptyToUndefined,
      z.string().trim().max(300, "Máximo 300 caracteres").optional(),
    ),
  })
  .superRefine((value, ctx) => {
    if (value.status === "pending_payment" && !value.note) {
      ctx.addIssue({
        code: "custom",
        path: ["note"],
        message: "Escribe el motivo para que la clienta sepa qué corregir",
      });
    }
  });

export const shippingCostSchema = z.object({
  orderId: z.string().uuid(),
  cost: z.coerce
    .number({ message: "Escribe el costo" })
    .min(0, "No puede ser negativo")
    .max(100000, "Costo demasiado alto")
    .multipleOf(0.01, "Máximo 2 decimales"),
});
