import type { Metadata } from "next";
import Link from "next/link";
import { ForgotForm } from "@/features/auth/components/forgot-form";

export const metadata: Metadata = { title: "Recuperar contraseña · Isabel Clothes" };

export default function ForgotPage() {
  return (
    <section className="flex flex-col gap-5">
      <h1 className="font-serif text-3xl">Recuperar contraseña</h1>
      <p className="text-muted">
        Escribe tu correo y te enviamos un enlace para crear una contraseña nueva.
      </p>
      <ForgotForm />
      <Link
        href="/ingresar"
        className="inline-flex min-h-11 items-center text-sm font-semibold text-brand underline"
      >
        Volver a ingresar
      </Link>
    </section>
  );
}
