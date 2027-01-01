import { readFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { STORE } from "@/config/store";
import { buildReceiptPdf } from "@/features/receipts/pdf";
import { getOrder } from "@/features/orders/queries";
import { getSessionProfile } from "@/lib/auth/session";

export const runtime = "nodejs";

const PAID = new Set(["paid", "shipped", "delivered"]);

async function loadLogo(): Promise<Uint8Array | null> {
  try {
    return new Uint8Array(
      await readFile(
        path.join(process.cwd(), "public", "brand", "logo-isabel-clothes-small.png"),
      ),
    );
  } catch {
    return null; // the receipt falls back to the store name
  }
}

/** Payment receipt (no NCF, not a fiscal document) for an order whose payment is confirmed. Visible to its owner and to staff (RLS decides). */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success)
    return new Response("No encontrado", { status: 404 });
  if (!(await getSessionProfile()))
    return new Response("Inicia sesión para ver el recibo", { status: 401 });

  const order = await getOrder(id);
  if (!order || !PAID.has(order.status))
    return new Response("No encontrado", { status: 404 });

  const pdf = await buildReceiptPdf({
    orderNumber: order.order_number,
    createdAt: new Date(order.created_at),
    paidAt: order.paid_at ? new Date(order.paid_at) : null,
    customerName: order.recipient_name,
    customerPhone: order.recipient_phone,
    delivery: order.delivery_method,
    shippingCompany: order.shipping_company,
    shippingAddress: order.shipping_address,
    lines: order.order_items.map((l) => ({
      title: l.title,
      size: l.size,
      quantity: l.quantity,
      unitPrice: l.unit_price,
    })),
    subtotal: order.subtotal,
    discountPct: order.discount_pct,
    discountKind: order.discount_kind,
    discountLabel: order.discount_label,
    discountAmount: order.discount_amount,
    shippingCost: order.shipping_cost,
    total: order.total,
    store: {
      name: STORE.name,
      location: STORE.location,
      whatsapp: STORE.whatsappDisplay,
    },
    logoPng: await loadLogo(),
  });

  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="Recibo-${order.order_number}.pdf"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
