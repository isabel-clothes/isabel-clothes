import { z } from "zod";

const text = (max: number) => z.string().trim().max(max, `Máximo ${max} caracteres`);

export const settingsSchema = z.object({
  bank: text(60).min(2, "Escribe el banco"),
  accountType: text(30),
  accountNumber: text(40).regex(/^[0-9 -]*$/, "Solo números, espacios y guiones"),
  holder: text(80),
  reservationHours: z.coerce
    .number({ message: "Escribe un número" })
    .int("Debe ser un número entero")
    .min(1, "Mínimo 1 hora")
    .max(168, "Máximo 168 horas (7 días)"),
  shippingNationwide: z.coerce.number({ message: "Escribe un número" }).min(0).max(10000),
  shippingNearby: z.coerce.number({ message: "Escribe un número" }).min(0).max(10000),
  weightLimitLb: z.coerce.number({ message: "Escribe un número" }).int().min(1).max(200),
  discountPct: z.coerce
    .number({ message: "Escribe un número" })
    .min(0, "Mínimo 0")
    .max(50, "Máximo 50"),
  affiliationThreshold: z.coerce
    .number({ message: "Escribe un número" })
    .min(0)
    .max(1_000_000),
});

export type SettingsInput = z.infer<typeof settingsSchema>;
