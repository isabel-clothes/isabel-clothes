"use client";

import { useActionState } from "react";
import { FormFeedback } from "@/components/form/form-feedback";
import { SelectField, TextAreaField, TextField } from "@/components/form/fields";
import { SubmitButton } from "@/components/form/submit-button";
import type { FormState } from "@/lib/form-state";
import {
  CONDITION_NOTES,
  SIZE_SUGGESTIONS,
  STATUS_LABEL,
  SUBCATEGORY_SUGGESTIONS,
} from "../labels";
import type { Category, Item } from "../types";

type Props = {
  action: (prev: FormState, data: FormData) => Promise<FormState>;
  categories: Category[];
  item?: Item;
  submitLabel: string;
  pendingLabel: string;
};

export function ItemForm({ action, categories, item, submitLabel, pendingLabel }: Props) {
  const [state, formAction] = useActionState(action, {} as FormState);
  const errors = state.fieldErrors ?? {};
  const value = (key: string, fallback = "") => state.values?.[key] ?? fallback;

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      {item ? <input type="hidden" name="id" value={item.id} /> : null}
      <FormFeedback state={state} />

      <TextField
        label="Título"
        name="title"
        required
        defaultValue={value("title", item?.title)}
        errors={errors.title}
      />
      <SelectField
        label="Categoría"
        name="categoryId"
        placeholder="Elige una categoría"
        defaultValue={value("categoryId", item?.category_id)}
        options={categories.map((c) => ({ value: c.id, label: c.name }))}
        errors={errors.categoryId}
      />
      <TextField
        label="Tipo de prenda (opcional)"
        name="subcategory"
        suggestions={SUBCATEGORY_SUGGESTIONS}
        defaultValue={value("subcategory", item?.subcategory ?? "")}
        errors={errors.subcategory}
      />
      <TextField
        label="Talla (opcional)"
        name="size"
        suggestions={SIZE_SUGGESTIONS}
        defaultValue={value("size", item?.size ?? "")}
        errors={errors.size}
      />
      <SelectField
        label="¿Nueva o de segunda mano?"
        name="condition"
        defaultValue={value("condition", item?.condition ?? "used")}
        options={[
          { value: "used", label: "De segunda mano" },
          { value: "new", label: "Nueva" },
        ]}
        errors={errors.condition}
      />
      <TextField
        label="Estado (opcional)"
        name="conditionNote"
        suggestions={CONDITION_NOTES}
        defaultValue={value("conditionNote", item?.condition_note ?? "")}
        errors={errors.conditionNote}
      />
      <TextField
        label="Precio en RD$"
        name="price"
        type="number"
        inputMode="decimal"
        step="0.01"
        min="0"
        required
        defaultValue={value("price", item ? String(item.price) : "")}
        errors={errors.price}
      />
      <TextField
        label="Cantidad"
        name="quantity"
        type="number"
        inputMode="numeric"
        step="1"
        min="1"
        defaultValue={value("quantity", String(item?.quantity ?? 1))}
        errors={errors.quantity}
        hint="Las piezas de segunda mano suelen ser 1."
      />
      <TextAreaField
        label="Descripción (opcional)"
        name="description"
        defaultValue={value("description", item?.description)}
        errors={errors.description}
        hint="Medidas, detalles, marca…"
      />

      <SelectField
        label="Estado de la publicación"
        name="status"
        defaultValue={value("status", item?.status ?? "draft")}
        options={Object.entries(STATUS_LABEL).map(([v, l]) => ({ value: v, label: l }))}
        errors={errors.status}
        hint="Borrador no se ve en la tienda. Disponible se publica."
      />
      <SelectField
        label="Acceso anticipado para preferenciales"
        name="earlyAccessDays"
        defaultValue={value("earlyAccessDays", "0")}
        options={[
          { value: "0", label: "Sin acceso anticipado" },
          { value: "1", label: "1 día antes" },
          { value: "2", label: "2 días antes" },
          { value: "3", label: "3 días antes" },
        ]}
        errors={errors.earlyAccessDays}
        hint="Solo se aplica en el momento de publicar la pieza."
      />

      <SubmitButton pending={pendingLabel}>{submitLabel}</SubmitButton>
    </form>
  );
}
