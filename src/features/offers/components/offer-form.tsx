"use client";

import { useActionState } from "react";
import { FormFeedback } from "@/components/form/form-feedback";
import { TextField } from "@/components/form/fields";
import { SubmitButton } from "@/components/form/submit-button";
import type { FormState } from "@/lib/form-state";
import { formatPrice } from "@/lib/format";
import { saveOffer } from "../actions";

export type OfferFormDefaults = {
  id?: string;
  name: string;
  discountPct: string;
  startsOn: string;
  endsOn: string;
  isActive: boolean;
  itemIds: string[];
};

export type PickableItem = {
  id: string;
  title: string;
  size: string | null;
  price: number;
  category: string;
};

export function OfferForm({
  defaults,
  items,
}: {
  defaults: OfferFormDefaults;
  items: PickableItem[];
}) {
  const [state, formAction] = useActionState(saveOffer, {} as FormState);
  const e = state.fieldErrors ?? {};
  const v = (key: "name" | "discountPct" | "startsOn" | "endsOn") =>
    state.values?.[key] ?? defaults[key];
  const selected = new Set(
    state.values ? (state.values.itemIds ?? "").split(",") : defaults.itemIds,
  );
  const isActive = state.values ? state.values.isActive === "on" : defaults.isActive;

  return (
    <form action={formAction} className="flex flex-col gap-5" noValidate>
      <FormFeedback state={state} />
      {defaults.id ? <input type="hidden" name="id" value={defaults.id} /> : null}

      <TextField
        label="Nombre de la oferta"
        name="name"
        defaultValue={v("name")}
        errors={e.name}
        required
      />
      <TextField
        label="Descuento (%)"
        name="discountPct"
        type="number"
        inputMode="decimal"
        step="0.5"
        min="1"
        defaultValue={v("discountPct")}
        errors={e.discountPct}
        hint="De 1 a 90. Se aplica a las piezas que marques abajo."
        required
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Empieza el"
          name="startsOn"
          type="date"
          defaultValue={v("startsOn")}
          errors={e.startsOn}
          required
        />
        <TextField
          label="Termina el"
          name="endsOn"
          type="date"
          defaultValue={v("endsOn")}
          errors={e.endsOn}
          hint="Incluye todo ese día."
          required
        />
      </div>

      <label className="flex min-h-11 items-center gap-3 font-semibold">
        <input
          type="checkbox"
          name="isActive"
          defaultChecked={isActive}
          className="size-5 accent-brand"
        />
        Oferta activa
      </label>

      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-semibold">Piezas en oferta</legend>
        {e.itemIds?.[0] ? (
          <p role="alert" className="text-sm text-danger">
            {e.itemIds[0]}
          </p>
        ) : null}
        {items.length === 0 ? (
          <p className="text-muted">Todavía no hay piezas para elegir.</p>
        ) : (
          <ul className="max-h-80 overflow-y-auto rounded-xl border border-line bg-white">
            {items.map((item) => (
              <li key={item.id} className="border-b border-line last:border-b-0">
                <label className="flex min-h-12 items-center gap-3 px-3 py-2">
                  <input
                    type="checkbox"
                    name="itemIds"
                    value={item.id}
                    defaultChecked={selected.has(item.id)}
                    className="size-5 shrink-0 accent-brand"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{item.title}</span>
                    <span className="block text-sm text-muted">
                      {formatPrice(item.price)} · {item.category}
                      {item.size ? ` · Talla ${item.size}` : ""}
                    </span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
        )}
      </fieldset>

      <SubmitButton pending="Guardando…">
        {defaults.id ? "Guardar oferta" : "Crear oferta"}
      </SubmitButton>
    </form>
  );
}
