import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { RejectionNotice } from "@/features/orders/components/rejection-notice";
import { ORDER_STATUS_LABEL } from "@/features/orders/labels";
import { listMyOrders } from "@/features/orders/queries";
import { requireUser } from "@/lib/auth/session";
import { formatDateTime, formatPrice } from "@/lib/format";

export const metadata: Metadata = { title: "Mis pedidos · Isabel Clothes" };

export default async function MyOrdersPage() {
  const { user, profile } = await requireUser("/cuenta/pedidos");
  // The store team manages orders from the panel; this page is for customers.
  if (profile.role === "admin" || profile.role === "assistant")
    redirect("/admin/pedidos");
  const orders = await listMyOrders(user.id);

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-5 px-5 py-6">
      <Link href="/cuenta" className="text-sm font-semibold text-brand">
        ← Mi cuenta
      </Link>
      <h1 className="font-serif text-3xl">Mis pedidos</h1>
      {orders.length === 0 ? (
        <p className="rounded-xl bg-brand-soft px-5 py-8 text-center text-muted">
          Aún no tienes pedidos.{" "}
          <Link href="/tienda" className="font-bold text-brand underline">
            Ver el catálogo
          </Link>
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {orders.map((order) => (
            <li key={order.id}>
              <Link
                href={`/pedido/${order.id}`}
                className="flex flex-col gap-3 rounded-xl border border-line bg-white p-4"
              >
                <div className="flex items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">Pedido #{order.order_number}</p>
                    <p className="text-sm text-muted">
                      {formatDateTime(order.created_at)} · {formatPrice(order.total)}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-brand-tint px-3 py-1 text-xs font-bold text-brand-dark">
                    {ORDER_STATUS_LABEL[order.status]}
                  </span>
                </div>
                {order.status === "pending_payment" && order.status_note ? (
                  <RejectionNotice note={order.status_note} compact />
                ) : null}
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Link
        href="/tienda"
        className="inline-flex min-h-12 items-center justify-center rounded-xl bg-brand font-bold text-white hover:bg-brand-dark"
      >
        Seguir comprando
      </Link>
    </main>
  );
}
