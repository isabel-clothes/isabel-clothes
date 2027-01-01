import { z } from "zod";

export const SHIPPING_COMPANIES = ["Domex", "Vimen Pac", "Caribe Pac"] as const;

const emptyToUndefined = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

const cartItems = z
  .string()
  .transform((value, ctx) => {
    try {
      return JSON.parse(value) as unknown;
    } catch {
      ctx.addIssue({ code: "custom", message: "Carrito no válido" });
      return z.NEVER;
    }
  })
  .pipe(
    z
      .array(
        z.object({
          itemId: z.string().uuid(),
          quantity: z.number().int().min(1).max(99),
        }),
      )
      .min(1, "Tu carrito está vacío")
      .max(20, "Máximo 20 piezas por pedido"),
  );

/** Dominican phone numbers: 10 digits (809/829/849…), optionally with the leading 1. */
const phone = z
  .string()
  .trim()
  .transform((value) => value.replace(/\D/g, ""))
  .refine(
    (digits) => /^1?\d{10}$/.test(digits),
    "Escribe un teléfono válido, con código de área",
  )
  .transform((digits) => (digits.length === 11 ? digits.slice(1) : digits));

export const checkoutSchema = z
  .object({
    items: cartItems,
    delivery: z.enum(["pickup", "shipping"], {
      message: "Elige cómo recibirás tu pedido",
    }),
    zone: z.preprocess(emptyToUndefined, z.enum(["nearby", "nationwide"]).optional()),
    company: z.preprocess(emptyToUndefined, z.enum(SHIPPING_COMPANIES).optional()),
    name: z.string().trim().min(2, "Escribe tu nombre").max(120, "Máximo 120 caracteres"),
    phone,
    address: z.preprocess(
      emptyToUndefined,
      z.string().trim().max(400, "Máximo 400 caracteres").optional(),
    ),
    notes: z.preprocess(
      emptyToUndefined,
      z.string().trim().max(500, "Máximo 500 caracteres").optional(),
    ),
    coupon: z.preprocess(
      emptyToUndefined,
      z.string().trim().max(20, "Máximo 20 caracteres").optional(),
    ),
  })
  .superRefine((value, ctx) => {
    if (value.delivery !== "shipping") return;
    if (!value.zone)
      ctx.addIssue({ code: "custom", path: ["zone"], message: "Elige la zona de envío" });
    if (!value.company)
      ctx.addIssue({
        code: "custom",
        path: ["company"],
        message: "Elige la empresa de envío",
      });
    if (!value.address)
      ctx.addIssue({
        code: "custom",
        path: ["address"],
        message: "Escribe la dirección de entrega",
      });
  });

export type CheckoutInput = z.infer<typeof checkoutSchema>;
