"use client";

import { useActionState } from "react";
import { signIn, type FormState } from "../actions";
import { Field } from "./field";
import { FormFeedback } from "./form-feedback";
import { SubmitButton } from "./submit-button";

const initial: FormState = {};

export function SignInForm({ next }: { next: string }) {
  const [state, action] = useActionState(signIn, initial);
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="next" value={next} />
      <FormFeedback state={state} />
      <Field
        label="Correo"
        name="email"
        type="email"
        autoComplete="email"
        defaultValue={state.values?.email}
        errors={state.fieldErrors?.email}
      />
      <Field
        label="Contraseña"
        name="password"
        type="password"
        autoComplete="current-password"
        errors={state.fieldErrors?.password}
      />
      <SubmitButton pending="Entrando…">Entrar</SubmitButton>
    </form>
  );
}
