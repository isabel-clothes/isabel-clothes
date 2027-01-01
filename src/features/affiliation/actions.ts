"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin, requireUser } from "@/lib/auth/session";
import type { FormState } from "@/lib/form-state";
import { createClient } from "@/lib/supabase/server";
import { affiliationDecisionSchema } from "@/lib/validation/affiliation";

export async function requestAffiliation(): Promise<FormState> {
  await requireUser("/cuenta");
  const supabase = await createClient();
  const { error } = await supabase.rpc("request_affiliation");
  if (error) {
    if (error.message.includes("not_eligible"))
      return { error: "Todavía no cumples la compra mínima pagada." };
    if (error.message.includes("already_pending"))
      return { error: "Ya tienes una solicitud en revisión." };
    return { error: "No pudimos enviar tu solicitud. Intenta de nuevo." };
  }
  revalidatePath("/cuenta");
  revalidatePath("/admin/afiliaciones");
  return { message: "Solicitud enviada. La tienda la revisará pronto." };
}

export async function decideAffiliation(
  _prev: FormState,
  data: FormData,
): Promise<FormState> {
  await requireAdmin();
  const values = Object.fromEntries(
    [...data.entries()].filter(([, v]) => typeof v === "string"),
  ) as Record<string, string>;
  const parsed = affiliationDecisionSchema.safeParse(values);
  if (!parsed.success)
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values };

  const supabase = await createClient();
  const { error } = await supabase.rpc("staff_decide_affiliation", {
    p_request: parsed.data.requestId,
    p_approve: parsed.data.decision === "approve",
    p_note: parsed.data.note ?? null,
  });
  if (error) {
    if (error.message.includes("request_not_pending"))
      return { error: "Esta solicitud ya fue resuelta. Recarga la página.", values };
    return { error: "No pudimos guardar la decisión. Intenta de nuevo.", values };
  }
  revalidatePath("/admin/afiliaciones");
  revalidatePath("/cuenta");
  return {
    message:
      parsed.data.decision === "approve"
        ? "Clienta afiliada como preferencial."
        : "Solicitud rechazada.",
  };
}
