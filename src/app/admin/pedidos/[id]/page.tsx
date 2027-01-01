import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { ShippingCostForm } from "@/features/orders/components/shipping-cost-form";
import { StaffOrderActions } from "@/features/orders/components/staff-order-actions";
import { discountText } from "@/features/orders/discount";
import { ORDER_STATUS_LABEL, ZONE_LABEL } from "@/features/orders/labels";
import { getOrder, getProofLinks, getPublicSettings } from "@/features/orders/queries";
import { formatDateTime, formatPrice } from "@/lib/format";

export const metadata: Metadata = { title: "Pedido · Panel Isabel Clothes" };

export default async function AdminOrderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();

  const order = await getOrder(id);
  if (!order) notFound();
  const [proofs, settings] = await Promise.all([getProofLinks(id), getPublicSettings()]);

  const editableShipping =
    order.delivery_method === "shipping" &&
    (order.status === "pending_payment" || order.status === "payment_review");
  const phone = order.recipient_phone.replace(/\D/g, "");
  const whatsapp = `https://wa.me/1${phone}?text=${encodeURIComponent(`Hola ${order.recipient_name}, te escribimos de Isabel Clothes por tu pedido #${order.order_number}.`)}`;

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-5 px-5 py-6">
      <Link href="/admin/pedidos" className="text-sm font-semibold text-brand">
        ← Pedidos
      </Link>

      <header className="flex flex-col gap-2">
        <h1 className="font-serif text-3xl">Pedido #{order.order_number}</h1>
        <p className="w-fit rounded-full bg-brand-tint px-3 py-1 text-sm font-bold text-brand-dark">
          {ORDER_STATUS_LABEL[order.status]}
        </p>
        <p className="text-sm text-muted">Hecho el {formatDateTime(order.created_at)}</p>
        {order.status === "pending_payment" ? (
          <p className="text-sm font-semibold">
            Reservado hasta el {formatDateTime(order.expires_at)}
          </p>
        ) : null}
        {order.status_note ? (
          <p className="text-sm text-muted">Nota: {order.status_note}</p>
        ) : null}
      </header>

      {order.status === "paid" ||
      order.status === "shipped" ||
      order.status === "delivered" ? (
        <a
          href={`/pedido/${order.id}/recibo`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-12 items-center justify-center rounded-xl border-[1.5px] border-brand font-bold text-brand"
        >
          Ver el recibo de pago (PDF)
        </a>
      ) : null}

      <section
        aria-labelledby="clienta"
        className="flex flex-col gap-2 rounded-xl border border-line bg-white p-4"
      >
        <h2 id="clienta" className="text-lg font-bold">
          Clienta y entrega
        </h2>
        <p>
          {order.recipient_name} · {order.recipient_phone}
        </p>
        <p className="text-muted">
          {order.delivery_method === "pickup"
            ? "Recoge en la tienda."
            : `Envío por ${order.shipping_company} (${order.shipping_zone ? ZONE_LABEL[order.shipping_zone] : ""}): ${order.shipping_address}`}
        </p>
        {order.notes ? <p>Notas de la clienta: {order.notes}</p> : null}
        <a
          href={whatsapp}
          className="inline-flex min-h-12 items-center justify-center rounded-xl border-[1.5px] border-brand font-bold text-brand"
        >
          Escribirle por WhatsApp
        </a>
      </section>

      <section
        aria-labelledby="detalle"
        className="flex flex-col gap-3 rounded-xl border border-line bg-white p-4"
      >
        <h2 id="detalle" className="text-lg font-bold">
          Piezas
        </h2>
        <ul className="flex flex-col gap-2">
          {order.order_items.map((line) => (
            <li key={line.id} className="flex justify-between gap-3">
              <span>
                {line.title}
                {line.size ? ` · Talla ${line.size}` : ""}
                {line.quantity > 1 ? ` × ${line.quantity}` : ""}
              </span>
              <span className="font-semibold">
                {formatPrice(line.unit_price * line.quantity)}
              </span>
            </li>
          ))}
        </ul>
        <dl className="flex flex-col gap-1 rounded-xl bg-brand-soft p-4">
          <div className="flex justify-between">
            <dt>Piezas</dt>
            <dd>{formatPrice(order.subtotal)}</dd>
          </div>
          {order.discount_amount > 0 ? (
            <div className="flex justify-between">
              <dt>
                {discountText(
                  order.discount_kind,
                  order.discount_label,
                  order.discount_pct,
                )}
              </dt>
              <dd>− {formatPrice(order.discount_amount)}</dd>
            </div>
          ) : null}
          <div className="flex justify-between">
            <dt>Envío</dt>
            <dd>
              {order.delivery_method === "pickup"
                ? "Gratis"
                : formatPrice(order.shipping_cost)}
            </dd>
          </div>
          <div className="flex justify-between border-t border-line pt-2 text-lg font-bold">
            <dt>Total a recibir</dt>
            <dd>{formatPrice(order.total)}</dd>
          </div>
        </dl>
      </section>

      <section
        aria-labelledby="comprobantes"
        className="flex flex-col gap-3 rounded-xl border border-line bg-white p-4"
      >
        <h2 id="comprobantes" className="text-lg font-bold">
          Comprobantes de pago
        </h2>
        {proofs.length === 0 ? (
          <p className="text-muted">La clienta todavía no ha subido comprobante.</p>
        ) : (
          <ul className="flex flex-col gap-4">
            {proofs.map((proof, index) => (
              <li key={proof.id} className="flex flex-col gap-2">
                <p className="text-sm text-muted">
                  Comprobante {index + 1} · {formatDateTime(proof.createdAt)}
                </p>
                {proof.isPdf ? (
                  <a
                    href={proof.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-12 items-center justify-center rounded-xl border-[1.5px] border-brand font-bold text-brand"
                  >
                    Abrir PDF
                  </a>
                ) : (
                  <a
                    href={proof.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="relative block aspect-[3/4] max-h-[70vh] w-full overflow-hidden rounded-xl bg-brand-soft"
                  >
                    <Image
                      src={proof.url}
                      alt={`Comprobante ${index + 1}`}
                      fill
                      unoptimized
                      sizes="(min-width: 768px) 700px, 100vw"
                      className="object-contain"
                    />
                  </a>
                )}
              </li>
            ))}
          </ul>
        )}
        <p className="text-sm text-muted">
          Los enlaces son temporales (5 minutos). Recarga la página si se vencen.
        </p>
      </section>

      <StaffOrderActions
        orderId={order.id}
        status={order.status}
        delivery={order.delivery_method}
      />
      {editableShipping ? (
        <ShippingCostForm
          orderId={order.id}
          current={order.shipping_cost}
          limitLb={settings.weightLimitLb}
        />
      ) : null}
    </main>
  );
}
