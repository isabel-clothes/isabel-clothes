import type { Metadata } from "next";
import Link from "next/link";
import { AffiliationSection } from "@/features/affiliation/components/affiliation-section";
import { listOrderAlerts } from "@/features/orders/queries";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { ROLE_LABEL, requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Mi cuenta · Isabel Clothes" };

export default async function AccountPage() {
  const { user, profile } = await requireUser("/cuenta");
  const isStaff = profile.role === "admin" || profile.role === "assistant";
  const alerts = isStaff ? [] : await listOrderAlerts(user.id);
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-5 px-5 py-8">
      <h1 className="font-serif text-3xl">Hola, {profile.full_name || "bienvenida"}</h1>
      {alerts.length > 0 ? (
        <Link
          href="/cuenta/avisos"
          className="rounded-xl border border-red-200 border-l-4 border-l-danger bg-red-50 px-4 py-3 font-semibold text-red-950"
        >
          {alerts.length === 1
            ? "Tienes 1 aviso: un comprobante fue rechazado. Ver detalles"
            : `Tienes ${alerts.length} avisos: comprobantes rechazados. Ver detalles`}
        </Link>
      ) : null}
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-base">
        <dt className="text-muted">Correo</dt>
        <dd className="font-semibold">{user.email}</dd>
        <dt className="text-muted">Tipo de cuenta</dt>
        <dd className="font-semibold">{ROLE_LABEL[profile.role]}</dd>
      </dl>
      {!isStaff ? <AffiliationSection userId={user.id} role={profile.role} /> : null}
      {!isStaff ? (
        <Link
          href="/cuenta/pedidos"
          className="inline-flex min-h-12 items-center justify-center rounded-xl bg-brand font-bold text-white hover:bg-brand-dark"
        >
          Mis pedidos
        </Link>
      ) : null}
      {isStaff ? (
        <Link
          href="/admin"
          className="inline-flex min-h-12 items-center justify-center rounded-xl border-[1.5px] border-brand font-bold text-brand"
        >
          Ir al panel de la tienda
        </Link>
      ) : null}
      <SignOutButton />
    </main>
  );
}
