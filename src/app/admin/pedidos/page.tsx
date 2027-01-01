import type { Metadata } from "next";
import Link from "next/link";
import { ORDER_STATUS_LABEL } from "@/features/orders/labels";
import { listStaffOrders } from "@/features/orders/queries";
import type { OrderStatus } from "@/features/orders/types";
import { formatDateTime, formatPrice } from "@/lib/format";

export const metadata: Metadata = { title: "Pedidos · Panel Isabel Clothes" };

const TABS: { key: string; label: string; statuses?: OrderStatus[] }[] = [
  { key: "revisar", label: "Por revisar", statuses: ["payment_review"] },
  { key: "pagar", label: "Por pagar", statuses: ["pending_payment"] },
  { key: "pagados", label: "Pagados", statuses: ["paid"] },
  { key: "camino", label: "En camino", statuses: ["shipped"] },
  { key: "entregados", label: "Entregados", statuses: ["delivered"] },
  { key: "cerrados", label: "Cerrados", statuses: ["cancelled", "expired"] },
  { key: "todos", label: "Todos" },
];

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ estado?: string }>;
}) {
  const { estado } = await searchParams;
  const tab = TABS.find((t) => t.key === estado) ?? TABS[0];
  const orders = await listStaffOrders(tab.statuses);

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-5 px-5 py-6">
      <h1 className="font-serif text-3xl">Pedidos</h1>

      <nav aria-label="Estado de los pedidos" className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={`/admin/pedidos?estado=${t.key}`}
            aria-current={t.key === tab.key ? "page" : undefined}
            className={`inline-flex min-h-11 items-center rounded-full border-[1.5px] px-4 text-sm font-semibold ${
              t.key === tab.key
                ? "border-brand bg-brand text-white"
                : "border-line bg-white text-foreground"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </nav>

      {orders.length === 0 ? (
        <p className="rounded-xl bg-brand-soft px-5 py-8 text-center text-muted">
          No hay pedidos en esta sección.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {orders.map((order) => (
            <li key={order.id}>
              <Link
                href={`/admin/pedidos/${order.id}`}
                className="flex items-center gap-3 rounded-xl border border-line bg-white p-4"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">
                    #{order.order_number} · {order.recipient_name}
                  </p>
                  <p className="text-sm text-muted">
                    {formatDateTime(order.created_at)} · {formatPrice(order.total)} ·{" "}
                    {order.delivery_method === "pickup" ? "Recoge en tienda" : "Envío"}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-brand-tint px-3 py-1 text-xs font-bold text-brand-dark">
                  {ORDER_STATUS_LABEL[order.status]}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
