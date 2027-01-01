"use client";

import { useActionState } from "react";
import { FormFeedback } from "@/components/form/form-feedback";
import { SelectField, TextField } from "@/components/form/fields";
import { SubmitButton } from "@/components/form/submit-button";
import type { FormState } from "@/lib/form-state";
import { createCoupon } from "../actions";

export function CouponForm() {
  const [state, formAction] = useActionState(createCoupon, {} as FormState);
  const e = state.fieldErrors ?? {};
  const v = (key: string) => state.values?.[key];

  return (
    <form
      action={formAction}
      className="flex flex-col gap-4 rounded-xl border border-line bg-white p-4"
      noValidate
    >
      <h2 className="text-lg font-bold">Nuevo cupón</h2>
      <FormFeedback state={state} />
      <TextField
        label="Código"
        name="code"
        defaultValue={v("code")}
        errors={e.code}
        hint="Lo escribe la clienta al pagar. Ej. BIENVENIDA10"
        required
      />
      <SelectField
        label="Tipo de descuento"
        name="kind"
        defaultValue={v("kind") ?? "percent"}
        errors={e.kind}
        options={[
          { value: "percent", label: "Porcentaje (%)" },
          { value: "fixed", label: "Monto fijo (RD$)" },
        ]}
      />
      <TextField
        label="Valor"
        name="value"
        type="number"
        inputMode="decimal"
        step="0.5"
        min="0"
        defaultValue={v("value")}
        errors={e.value}
        hint="Porcentaje (hasta 90) o pesos, según el tipo."
        required
      />
      <TextField
        label="Compra mínima (RD$)"
        name="minSubtotal"
        type="number"
        inputMode="decimal"
        step="1"
        min="0"
        defaultValue={v("minSubtotal") ?? "0"}
        errors={e.minSubtotal}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Empieza el (opcional)"
          name="startsOn"
          type="date"
          defaultValue={v("startsOn")}
          errors={e.startsOn}
        />
        <TextField
          label="Termina el (opcional)"
          name="endsOn"
          type="date"
          defaultValue={v("endsOn")}
          errors={e.endsOn}
        />
      </div>
      <TextField
        label="Usos máximos (opcional)"
        name="maxUses"
        type="number"
        inputMode="numeric"
        step="1"
        min="1"
        defaultValue={v("maxUses")}
        errors={e.maxUses}
        hint="Vacío: sin límite."
      />
      <label className="flex min-h-11 items-center gap-3 font-semibold">
        <input
          type="checkbox"
          name="onePerCustomer"
          defaultChecked={state.values ? v("onePerCustomer") === "on" : true}
          className="size-5 accent-brand"
        />
        Un solo uso por clienta
      </label>
      <SubmitButton pending="Creando…">Crear cupón</SubmitButton>
    </form>
  );
}
