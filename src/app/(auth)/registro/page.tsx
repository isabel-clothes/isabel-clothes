import type { Metadata } from "next";
import Link from "next/link";
import { SignUpForm } from "@/features/auth/components/sign-up-form";

export const metadata: Metadata = { title: "Crear cuenta · Isabel Clothes" };

export default function SignUpPage() {
  return (
    <section className="flex flex-col gap-5">
      <h1 className="font-serif text-3xl">Crear cuenta</h1>
      <p className="text-muted">
        Con tu cuenta puedes hacer pedidos y seguir su estado desde el celular.
      </p>
      <SignUpForm />
      <Link
        href="/ingresar"
        className="inline-flex min-h-11 items-center text-sm font-semibold text-brand underline"
      >
        Ya tengo cuenta
      </Link>
    </section>
  );
}
