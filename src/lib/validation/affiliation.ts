import { z } from "zod";

const emptyToUndefined = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

export const affiliationDecisionSchema = z
  .object({
    requestId: z.string().uuid(),
    decision: z.enum(["approve", "reject"]),
    note: z.preprocess(
      emptyToUndefined,
      z.string().trim().max(300, "Máximo 300 caracteres").optional(),
    ),
  })
  .superRefine((value, ctx) => {
    if (value.decision === "reject" && !value.note) {
      ctx.addIssue({
        code: "custom",
        path: ["note"],
        message: "Escribe el motivo para que la clienta lo entienda",
      });
    }
  });
