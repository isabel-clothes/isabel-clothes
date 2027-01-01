import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { ClearCart } from "@/features/cart/components/clear-cart";
import { cancelOrder } from "@/features/orders/actions";
import { RejectionNotice } from "@/features/orders/components/rejection-notice";
import { ProofUploader } from "@/features/orders/components/proof-uploader";
import { discountText } from "@/features/orders/discount";
import {
  ORDER_STATUS_HELP,
  ORDER_STATUS_LABEL,
  ZONE_LABEL,
} from "@/features/orders/labels";
import { getBankDetails, getOrder } from "@/features/orders/queries";
import { requireUser } from "@/lib/auth/session";
import { formatDateTime, formatPrice } from "@/lib/format";
import { STORE } from "@/config/store";

export const metadata: Metadata = { title: `Mi pedido · ${STORE.name}` };

export default async function OrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ nuevo?: string }>;
}) {
  const { id } = await params;
  const { nuevo } = await searchParams;
  if (!z.string().uuid().safeParse(id).success) notFound();
  const { user } = await requireUser(`/pedido/${id}`);

  const order = await getOrder(id);
  if (!order) notFound();

  // Staff can read every order; the customer view (upload proof, cancel) is only for the customer who placed it.
  if (order.customer_id !== user.id) redirect(`/admin/pedidos/${id}`);

  const payable = order.status === "pending_payment" || order.status === "payment_review";
  const bank = payable ? await getBankDetails() : null;
  const hasProof = order.payment_proofs.length > 0;
  const whatsapp = `${STORE.whatsappUrl}?text=${encodeURIComponent(`Hola, escribo por mi pedido #${order.order_number}.`)}`;

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-5 px-5 py-6">
      {nuevo ? <ClearCart /> : null}
      <Link href="/cuenta/pedidos" className="text-sm font-semibold text-brand">
        ← Mis pedidos
      </Link>

      <header className="flex flex-col gap-2">
        <h1 className="font-serif text-3xl">Pedido #{order.order_number}</h1>
        <p className="w-fit rounded-full bg-brand-tint px-3 py-1 text-sm font-bold text-brand-dark">
          {ORDER_STATUS_LABEL[order.status]}
        </p>
        <p role="status">{ORDER_STATUS_HELP[order.status]}</p>
        {order.status === "pending_payment" ? (
          <p className="text-sm font-semibold">
            Reservado hasta el {formatDateTime(order.expires_at)}.
          </p>
        ) : null}
      </header>

      {order.status_note && order.status === "pending_payment" ? (
        <RejectionNotice note={order.status_note} />
      ) : null}

      {payable ? (
        <section
          aria-labelledby="pago"
          className="flex flex-col gap-3 rounded-xl border border-line bg-white p-4"
        >
          <h2 id="pago" className="text-lg font-bold">
            Cómo pagar
          </h2>
          <p>
            Deposita o transfiere <strong>{formatPrice(order.total)}</strong> a esta
            cuenta:
          </p>
          {bank && bank.account_number ? (
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
              <dt className="text-muted">Banco</dt>
              <dd className="font-semibold">{bank.bank}</dd>
              <dt className="text-muted">Tipo</dt>
              <dd className="font-semibold">{bank.account_type}</dd>
              <dt className="text-muted">Cuenta</dt>
              <dd className="font-semibold">{bank.account_number}</dd>
              {bank.holder ? (
                <>
                  <dt className="text-muted">A nombre de</dt>
                  <dd className="font-semibold">{bank.holder}</dd>
                </>
              ) : null}
            </dl>
          ) : (
            <p className="rounded-lg bg-brand-soft px-3 py-2">
              La tienda te enviará los datos de la cuenta por{" "}
              <a className="font-bold underline" href={whatsapp}>
                WhatsApp
              </a>
              .
            </p>
          )}
          <ProofUploader orderId={order.id} hasProof={hasProof} />
        </section>
      ) : null}

      <section aria-labelledby="detalle" className="flex flex-col gap-3">
        <h2 id="detalle" className="text-lg font-bold">
          Detalle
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
            <div className="flex justify-between text-success">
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
            <dt>Total</dt>
            <dd>{formatPrice(order.total)}</dd>
          </div>
        </dl>
        <p className="text-sm text-muted">
          {order.delivery_method === "pickup"
            ? `Recoges en la tienda: ${STORE.location}.`
            : `Envío por ${order.shipping_company} (${order.shipping_zone ? ZONE_LABEL[order.shipping_zone] : ""}) a: ${order.shipping_address}`}{" "}
          Recibe: {order.recipient_name}, {order.recipient_phone}.
        </p>
        <p className="text-sm text-muted">
          Pedido hecho el {formatDateTime(order.created_at)}. Documento emitido por la
          tienda; no es un comprobante fiscal.
        </p>
      </section>

      <div className="flex flex-col gap-3">
        {order.status === "paid" ||
        order.status === "shipped" ||
        order.status === "delivered" ? (
          <a
            href={`/pedido/${order.id}/recibo`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-12 items-center justify-center rounded-xl border-[1.5px] border-brand font-bold text-brand"
          >
            Ver o descargar el recibo de pago (PDF)
          </a>
        ) : null}
        <Link
          href="/tienda"
          className="inline-flex min-h-12 items-center justify-center rounded-xl bg-brand font-bold text-white hover:bg-brand-dark"
        >
          Seguir comprando
        </Link>
        <a
          href={whatsapp}
          className="inline-flex min-h-12 items-center justify-center rounded-xl border-[1.5px] border-brand font-bold text-brand"
        >
          Escribir a la tienda por WhatsApp
        </a>
        {order.status === "pending_payment" ? (
          <form action={cancelOrder}>
            <input type="hidden" name="orderId" value={order.id} />
            <button
              type="submit"
              className="min-h-12 w-full rounded-xl border-[1.5px] border-line font-semibold text-danger"
            >
              Cancelar pedido
            </button>
          </form>
        ) : null}
      </div>
    </main>
  );
}
