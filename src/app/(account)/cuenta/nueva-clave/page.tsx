import type { Metadata } from "next";
import { NewPasswordForm } from "@/features/auth/components/new-password-form";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Contraseña nueva · Isabel Clothes" };

export default async function NewPasswordPage() {
  await requireUser("/cuenta/nueva-clave");
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-5 px-5 py-8">
      <h1 className="font-serif text-3xl">Contraseña nueva</h1>
      <NewPasswordForm />
    </main>
  );
}
