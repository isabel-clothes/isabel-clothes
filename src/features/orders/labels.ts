import type { OrderStatus } from "./types";

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  pending_payment: "Pendiente de pago",
  payment_review: "Pago en revisión",
  paid: "Pagado",
  shipped: "Enviado",
  delivered: "Entregado",
  cancelled: "Cancelado",
  expired: "Vencido",
};

/** What happens next, in the customer's words. */
export const ORDER_STATUS_HELP: Record<OrderStatus, string> = {
  pending_payment:
    "Haz el depósito o transferencia y sube el comprobante antes de que venza la reserva.",
  payment_review:
    "Recibimos tu comprobante. La tienda lo revisa y te confirmará el pago.",
  paid: "Pago confirmado. Estamos preparando tu pedido.",
  shipped: "Tu pedido va en camino.",
  delivered: "Pedido entregado. ¡Gracias por tu compra!",
  cancelled: "Este pedido fue cancelado y las piezas volvieron a la venta.",
  expired: "La reserva venció sin recibir el pago y las piezas volvieron a la venta.",
};

export const ZONE_LABEL = {
  nearby: "Sector próximo",
  nationwide: "Resto del país",
} as const;
