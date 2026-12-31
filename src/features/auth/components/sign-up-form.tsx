"use client";

import { useActionState } from "react";
import { signUp, type FormState } from "../actions";
import { Field } from "./field";
import { FormFeedback } from "./form-feedback";
import { SubmitButton } from "./submit-button";

const initial: FormState = {};

export function SignUpForm() {
  const [state, action] = useActionState(signUp, initial);
  if (state.message) return <FormFeedback state={state} />;
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <FormFeedback state={state} />
      <Field
        label="Nombre completo"
        name="fullName"
        autoComplete="name"
        defaultValue={state.values?.fullName}
        errors={state.fieldErrors?.fullName}
      />
      <Field
        label="Correo"
        name="email"
        type="email"
        autoComplete="email"
        defaultValue={state.values?.email}
        errors={state.fieldErrors?.email}
      />
      <Field
        label="Contraseña (mínimo 8 caracteres)"
        name="password"
        type="password"
        autoComplete="new-password"
        errors={state.fieldErrors?.password}
      />
      <SubmitButton pending="Creando cuenta…">Crear cuenta</SubmitButton>
    </form>
  );
}
