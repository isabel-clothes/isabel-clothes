import type { Metadata } from "next";
import Link from "next/link";
import { DecisionButtons } from "@/features/affiliation/components/decision-buttons";
import { listPendingAffiliations } from "@/features/affiliation/queries";
import { requireAdmin } from "@/lib/auth/session";
import { formatDateTime, formatPrice } from "@/lib/format";

export const metadata: Metadata = { title: "Afiliaciones · Panel Isabel Clothes" };

export default async function AffiliationsPage() {
  await requireAdmin();
  const requests = await listPendingAffiliations();

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-5 px-5 py-6">
      <h1 className="font-serif text-3xl">Afiliaciones preferenciales</h1>
      {requests.length === 0 ? (
        <p className="rounded-xl bg-brand-soft px-5 py-8 text-center text-muted">
          No hay solicitudes por revisar.
        </p>
      ) : (
        <ul className="flex flex-col gap-4">
          {requests.map((request) => (
            <li
              key={request.id}
              className="flex flex-col gap-3 rounded-xl border border-line bg-white p-4"
            >
              <div>
                <p className="text-lg font-semibold">
                  {request.profiles?.full_name || "Sin nombre"}
                </p>
                <p className="text-sm text-muted">
                  {request.profiles?.phone ? `${request.profiles.phone} · ` : ""}Solicitó
                  el {formatDateTime(request.requested_at)}
                </p>
                {request.orders ? (
                  <p className="text-sm">
                    Compra que la califica:{" "}
                    <strong>{formatPrice(request.orders.subtotal)}</strong> en piezas
                    (pedido #{request.orders.order_number}).
                  </p>
                ) : null}
              </div>
              <DecisionButtons requestId={request.id} />
            </li>
          ))}
        </ul>
      )}
      <Link href="/admin/pedidos" className="text-sm font-semibold text-brand">
        ← Pedidos
      </Link>
    </main>
  );
}
