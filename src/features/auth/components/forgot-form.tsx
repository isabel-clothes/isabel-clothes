"use client";

import { useActionState } from "react";
import { requestPasswordReset, type FormState } from "../actions";
import { Field } from "./field";
import { FormFeedback } from "./form-feedback";
import { SubmitButton } from "./submit-button";

const initial: FormState = {};

export function ForgotForm() {
  const [state, action] = useActionState(requestPasswordReset, initial);
  if (state.message) return <FormFeedback state={state} />;
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <FormFeedback state={state} />
      <Field
        label="Correo"
        name="email"
        type="email"
        autoComplete="email"
        defaultValue={state.values?.email}
        errors={state.fieldErrors?.email}
      />
      <SubmitButton pending="Enviando…">Enviar enlace</SubmitButton>
    </form>
  );
}
