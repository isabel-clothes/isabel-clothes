"use client";

import { useActionState } from "react";
import { FormFeedback } from "@/components/form/form-feedback";
import { TextField } from "@/components/form/fields";
import { SubmitButton } from "@/components/form/submit-button";
import type { FormState } from "@/lib/form-state";
import { saveSettings } from "../admin-actions";

export type SettingsDefaults = {
  bank: string;
  accountType: string;
  accountNumber: string;
  holder: string;
  reservationHours: string;
  shippingNationwide: string;
  shippingNearby: string;
  weightLimitLb: string;
  discountPct: string;
  affiliationThreshold: string;
};

export function SettingsForm({ defaults }: { defaults: SettingsDefaults }) {
  const [state, formAction] = useActionState(saveSettings, {} as FormState);
  const e = state.fieldErrors ?? {};
  const v = (key: keyof SettingsDefaults) => state.values?.[key] ?? defaults[key];

  return (
    <form action={formAction} className="flex flex-col gap-6" noValidate>
      <FormFeedback state={state} />

      <fieldset className="flex flex-col gap-4 rounded-xl border border-line bg-white p-4">
        <legend className="px-1 text-lg font-bold">Cuenta para depósitos</legend>
        <p className="text-sm text-muted">
          La ven las clientas con sesión iniciada cuando hacen un pedido.
        </p>
        <TextField label="Banco" name="bank" defaultValue={v("bank")} errors={e.bank} />
        <TextField
          label="Tipo de cuenta"
          name="accountType"
          defaultValue={v("accountType")}
          errors={e.accountType}
        />
        <TextField
          label="Número de cuenta"
          name="accountNumber"
          inputMode="numeric"
          defaultValue={v("accountNumber")}
          errors={e.accountNumber}
        />
        <TextField
          label="A nombre de"
          name="holder"
          defaultValue={v("holder")}
          errors={e.holder}
        />
      </fieldset>

      <fieldset className="flex flex-col gap-4 rounded-xl border border-line bg-white p-4">
        <legend className="px-1 text-lg font-bold">Reservas y envíos</legend>
        <TextField
          label="Horas de reserva sin pago"
          name="reservationHours"
          type="number"
          inputMode="numeric"
          step="1"
          min="1"
          defaultValue={v("reservationHours")}
          errors={e.reservationHours}
          hint="Después de este plazo, la pieza vuelve a la venta."
        />
        <TextField
          label="Envío a todo el país (RD$)"
          name="shippingNationwide"
          type="number"
          inputMode="decimal"
          step="0.01"
          min="0"
          defaultValue={v("shippingNationwide")}
          errors={e.shippingNationwide}
        />
        <TextField
          label="Envío a sectores próximos (RD$)"
          name="shippingNearby"
          type="number"
          inputMode="decimal"
          step="0.01"
          min="0"
          defaultValue={v("shippingNearby")}
          errors={e.shippingNearby}
        />
        <TextField
          label="Límite de peso del envío fijo (libras)"
          name="weightLimitLb"
          type="number"
          inputMode="numeric"
          step="1"
          min="1"
          defaultValue={v("weightLimitLb")}
          errors={e.weightLimitLb}
        />
      </fieldset>

      <fieldset className="flex flex-col gap-4 rounded-xl border border-line bg-white p-4">
        <legend className="px-1 text-lg font-bold">Clientas preferenciales</legend>
        <TextField
          label="Descuento (%)"
          name="discountPct"
          type="number"
          inputMode="decimal"
          step="0.5"
          min="0"
          defaultValue={v("discountPct")}
          errors={e.discountPct}
        />
        <TextField
          label="Compra mínima para afiliarse (RD$, sin envío)"
          name="affiliationThreshold"
          type="number"
          inputMode="decimal"
          step="1"
          min="0"
          defaultValue={v("affiliationThreshold")}
          errors={e.affiliationThreshold}
        />
      </fieldset>

      <SubmitButton pending="Guardando…">Guardar ajustes</SubmitButton>
    </form>
  );
}
