import type { Metadata } from "next";
import Link from "next/link";
import { SignInForm } from "@/features/auth/components/sign-in-form";
import { safeNext } from "@/lib/auth/redirect";

export const metadata: Metadata = { title: "Ingresar · Isabel Clothes" };

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next, error } = await searchParams;
  return (
    <section className="flex flex-col gap-5">
      <h1 className="font-serif text-3xl">Ingresar</h1>
      {error === "enlace" ? (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-danger">
          El enlace venció o no es válido. Pide uno nuevo desde &quot;Olvidé mi
          contraseña&quot; o crea tu cuenta de nuevo.
        </p>
      ) : null}
      <SignInForm next={safeNext(next)} />
      <div className="flex flex-col gap-1 text-sm">
        <Link
          href="/recuperar"
          className="inline-flex min-h-11 items-center font-semibold text-brand underline"
        >
          Olvidé mi contraseña
        </Link>
        <Link
          href="/registro"
          className="inline-flex min-h-11 items-center font-semibold text-brand underline"
        >
          Crear una cuenta
        </Link>
      </div>
    </section>
  );
}
