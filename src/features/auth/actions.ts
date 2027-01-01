"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/auth/redirect";
import { getOrigin } from "@/lib/auth/origin";
import {
  forgotSchema,
  newPasswordSchema,
  signInSchema,
  signUpSchema,
} from "@/lib/validation/auth";

export type FormState = {
  error?: string;
  message?: string;
  fieldErrors?: Record<string, string[] | undefined>;
  values?: Record<string, string>;
};

const text = (data: FormData, key: string) => String(data.get(key) ?? "");

export async function signUp(_prev: FormState, data: FormData): Promise<FormState> {
  const values = { fullName: text(data, "fullName"), email: text(data, "email") };
  const parsed = signUpSchema.safeParse({ ...values, password: text(data, "password") });
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.fullName },
      emailRedirectTo: `${await getOrigin()}/auth/callback?next=/tienda`,
    },
  });
  if (error) {
    return {
      error: "No pudimos crear tu cuenta. Intenta de nuevo en unos minutos.",
      values,
    };
  }
  return {
    message:
      "Te enviamos un correo para confirmar tu cuenta. Revisa también la carpeta de spam.",
  };
}

export async function signIn(_prev: FormState, data: FormData): Promise<FormState> {
  const values = { email: text(data, "email") };
  const parsed = signInSchema.safeParse({ ...values, password: text(data, "password") });
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    return {
      error: "Correo o contraseña incorrectos, o tu cuenta aún no está confirmada.",
      values,
    };
  }
  redirect(safeNext(text(data, "next")));
}

export async function requestPasswordReset(
  _prev: FormState,
  data: FormData,
): Promise<FormState> {
  const values = { email: text(data, "email") };
  const parsed = forgotSchema.safeParse(values);
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values };
  }
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${await getOrigin()}/auth/callback?next=/cuenta/nueva-clave`,
  });
  // Same answer whether or not the account exists.
  return {
    message:
      "Si ese correo tiene una cuenta, te enviamos un enlace para crear una contraseña nueva.",
  };
}

export async function updatePassword(
  _prev: FormState,
  data: FormData,
): Promise<FormState> {
  const parsed = newPasswordSchema.safeParse({
    password: text(data, "password"),
    confirm: text(data, "confirm"),
  });
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    return {
      error:
        "No pudimos cambiar la contraseña. El enlace pudo haber vencido: pide uno nuevo.",
    };
  }
  redirect("/tienda");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
