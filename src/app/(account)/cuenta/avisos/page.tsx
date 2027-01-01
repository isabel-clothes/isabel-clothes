import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { RejectionNotice } from "@/features/orders/components/rejection-notice";
import { listOrderAlerts } from "@/features/orders/queries";
import { isStaffRole, requireUser } from "@/lib/auth/session";
import { formatDateTime } from "@/lib/format";

export const metadata: Metadata = { title: "Notificaciones · Isabel Clothes" };

export default async function NoticesPage() {
  const { user, profile } = await requireUser("/cuenta/avisos");
  if (isStaffRole(profile.role)) redirect("/admin");
  const alerts = await listOrderAlerts(user.id);

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-5 px-5 py-6">
      <Link href="/cuenta" className="text-sm font-semibold text-brand">
        ← Mi cuenta
      </Link>
      <h1 className="font-serif text-3xl">Notificaciones</h1>
      {alerts.length === 0 ? (
        <p className="rounded-xl bg-brand-soft px-5 py-8 text-center text-muted">
          No tienes avisos pendientes.
        </p>
      ) : (
        <ul className="flex flex-col gap-4">
          {alerts.map((alert) => (
            <li key={alert.id} className="flex flex-col gap-2">
              <p className="font-semibold">Pedido #{alert.order_number}</p>
              <RejectionNotice note={alert.status_note} compact />
              <p className="text-sm text-muted">
                Tu reserva vence el {formatDateTime(alert.expires_at)}.
              </p>
              <Link
                href={`/pedido/${alert.id}`}
                className="inline-flex min-h-12 items-center justify-center rounded-xl bg-brand font-bold text-white hover:bg-brand-dark"
              >
                Subir otro comprobante
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
