import { z } from "zod";

// America/Santo_Domingo has no daylight saving time: it is always UTC-4.
const DR_OFFSET = "-04:00";
export const startOfDay = (date: string) => `${date}T00:00:00${DR_OFFSET}`;
export const endOfDay = (date: string) => `${date}T23:59:59${DR_OFFSET}`;

/** "2027-01-05" for a moment, as the calendar shows it in the store's time zone. */
export const toDrDate = (value: string | Date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santo_Domingo" }).format(
    new Date(value),
  );

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Elige una fecha");
const optionalDay = z
  .string()
  .trim()
  .transform((v) => (v === "" ? undefined : v))
  .pipe(day.optional());
const checkbox = z
  .string()
  .optional()
  .transform((v) => v === "on");

export const offerSchema = z
  .object({
    name: z.string().trim().min(2, "Escribe un nombre").max(80, "Máximo 80 caracteres"),
    discountPct: z.coerce
      .number({ message: "Escribe el porcentaje" })
      .gt(0, "Debe ser mayor que 0")
      .max(90, "Máximo 90 %")
      .multipleOf(0.01, "Máximo 2 decimales"),
    startsOn: day,
    endsOn: day,
    isActive: checkbox,
    itemIds: z.array(z.string().uuid()).max(200, "Máximo 200 piezas por oferta"),
  })
  .refine((v) => v.endsOn >= v.startsOn, {
    message: "La oferta no puede terminar antes de empezar",
    path: ["endsOn"],
  });

export const couponSchema = z
  .object({
    code: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9_-]{3,20}$/, "De 3 a 20 letras, números, guion o guion bajo"),
    kind: z.enum(["percent", "fixed"], { message: "Elige el tipo de descuento" }),
    value: z.coerce
      .number({ message: "Escribe el valor" })
      .gt(0, "Debe ser mayor que 0")
      .max(1_000_000, "Valor demasiado alto")
      .multipleOf(0.01, "Máximo 2 decimales"),
    minSubtotal: z.coerce
      .number({ message: "Escribe un número" })
      .min(0, "Mínimo 0")
      .max(1_000_000, "Valor demasiado alto"),
    startsOn: optionalDay,
    endsOn: optionalDay,
    maxUses: z
      .string()
      .trim()
      .transform((v) => (v === "" ? undefined : v))
      .transform((v) => (v === undefined ? undefined : Number(v)))
      .pipe(
        z
          .number({ message: "Escribe un número" })
          .int("Debe ser un número entero")
          .min(1, "Mínimo 1")
          .max(1_000_000, "Valor demasiado alto")
          .optional(),
      ),
    onePerCustomer: checkbox,
  })
  .superRefine((v, ctx) => {
    if (v.kind === "percent" && v.value > 90)
      ctx.addIssue({ code: "custom", path: ["value"], message: "Máximo 90 %" });
    if (v.startsOn && v.endsOn && v.endsOn < v.startsOn)
      ctx.addIssue({
        code: "custom",
        path: ["endsOn"],
        message: "No puede terminar antes de empezar",
      });
  });

export type OfferInput = z.infer<typeof offerSchema>;
export type CouponInput = z.infer<typeof couponSchema>;
