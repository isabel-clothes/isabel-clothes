"use client";

import { useActionState } from "react";
import { updatePassword, type FormState } from "../actions";
import { Field } from "./field";
import { FormFeedback } from "./form-feedback";
import { SubmitButton } from "./submit-button";

const initial: FormState = {};

export function NewPasswordForm() {
  const [state, action] = useActionState(updatePassword, initial);
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <FormFeedback state={state} />
      <Field
        label="Contraseña nueva"
        name="password"
        type="password"
        autoComplete="new-password"
        errors={state.fieldErrors?.password}
      />
      <Field
        label="Repite la contraseña"
        name="confirm"
        type="password"
        autoComplete="new-password"
        errors={state.fieldErrors?.confirm}
      />
      <SubmitButton pending="Guardando…">Guardar contraseña</SubmitButton>
    </form>
  );
}
