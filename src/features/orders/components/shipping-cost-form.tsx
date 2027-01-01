"use client";

import { useActionState } from "react";
import { FormFeedback } from "@/components/form/form-feedback";
import { TextField } from "@/components/form/fields";
import { SubmitButton } from "@/components/form/submit-button";
import type { FormState } from "@/lib/form-state";
import { setShippingCost } from "../admin-actions";

export function ShippingCostForm({
  orderId,
  current,
  limitLb,
}: {
  orderId: string;
  current: number;
  limitLb: number;
}) {
  const [state, formAction] = useActionState(setShippingCost, {} as FormState);
  return (
    <form
      action={formAction}
      className="flex flex-col gap-3 rounded-xl border border-line bg-white p-4"
    >
      <h2 className="text-lg font-bold">Costo de envío</h2>
      <p className="text-sm text-muted">
        Para paquetes de más de {limitLb} lb o envíos especiales. El total del pedido se
        recalcula.
      </p>
      <FormFeedback state={state} />
      <input type="hidden" name="orderId" value={orderId} />
      <TextField
        label="Costo de envío en RD$"
        name="cost"
        type="number"
        inputMode="decimal"
        step="0.01"
        min="0"
        defaultValue={state.values?.cost ?? String(current)}
        errors={state.fieldErrors?.cost}
      />
      <SubmitButton pending="Guardando…">Guardar costo de envío</SubmitButton>
    </form>
  );
}
