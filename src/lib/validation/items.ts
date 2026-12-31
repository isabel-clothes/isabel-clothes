import { z } from "zod";

export const ITEM_STATUSES = [
  "draft",
  "available",
  "reserved",
  "sold",
  "archived",
] as const;

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Máximo ${max} caracteres`)
    .transform((v) => (v === "" ? undefined : v))
    .optional();

export const itemInputSchema = z.object({
  title: z.string().trim().min(2, "Escribe un título").max(120, "Máximo 120 caracteres"),
  description: z.string().trim().max(2000, "Máximo 2000 caracteres").default(""),
  categoryId: z.string().uuid("Elige una categoría"),
  subcategory: optionalText(60),
  size: optionalText(20),
  condition: z.enum(["new", "used"], { message: "Elige nuevo o usado" }),
  conditionNote: optionalText(80),
  price: z.coerce
    .number({ message: "Escribe el precio" })
    .positive("El precio debe ser mayor que 0")
    .max(1_000_000, "Precio demasiado alto")
    .multipleOf(0.01, "Máximo 2 decimales"),
  quantity: z.coerce.number().int("Debe ser un número entero").min(1).max(999).default(1),
  status: z.enum(ITEM_STATUSES).default("draft"),
  /** Days before the public opening that preferential customers can already see it (0 to 3). */
  earlyAccessDays: z.coerce.number().int().min(0).max(3).default(0),
});

export type ItemInput = z.infer<typeof itemInputSchema>;
