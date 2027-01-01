import { formatPrice } from "@/lib/format";
import { STORE } from "@/config/store";
import type { PublicSettings } from "@/features/orders/types";

export type FaqEntry = { question: string; answer: string };

const list = (items: string[]): string =>
  items.length <= 1
    ? (items[0] ?? "")
    : `${items.slice(0, -1).join(", ")} y ${items[items.length - 1]}`;

/** Questions shown on the home page. Figures come from the store settings. */
export function buildFaq(s: PublicSettings): FaqEntry[] {
  return [
    {
      question: "¿Cuánto tiempo se reserva mi pieza?",
      answer: `Al hacer tu pedido, la pieza queda reservada ${s.reservationHours} horas para que pagues y subas el comprobante. Si el pago no llega a tiempo, la pieza vuelve a estar disponible para otras personas.`,
    },
    {
      question: "¿Por qué cada pieza es única?",
      answer:
        "Muchas prendas son de segunda mano o de una sola existencia. Mientras alguien tiene una pieza reservada, aparece como «Reservada»; si el pago no se confirma, vuelve al catálogo.",
    },
    {
      question: "¿Cómo pago?",
      answer:
        "Por depósito o transferencia a una cuenta de ahorros en Banreservas. Los datos de la cuenta aparecen al hacer tu pedido. Subes una foto del comprobante desde tu celular y la tienda lo verifica.",
    },
    {
      question: "¿En qué estado están las piezas de segunda mano?",
      answer:
        "Cada pieza indica si es nueva o usada y su estado, por ejemplo «Excelente estado» o «Con detalles». Mira las fotos y la descripción antes de reservar.",
    },
    {
      question: "¿Cuánto cuesta el envío?",
      answer: `${formatPrice(s.shippingNationwide)} a todo el país hasta ${s.weightLimitLb} lb, por ${list(s.companies)}. Para sectores hasta ${STORE.nearbyRadiusKm} km de la tienda el envío cuesta ${formatPrice(s.shippingNearby)}. Si tu pedido pesa más de ${s.weightLimitLb} lb, te confirmamos el costo. También puedes retirar en la tienda sin costo.`,
    },
    {
      question: "¿Hacen cambios o devoluciones?",
      answer: `Aceptamos cambios; no hacemos devoluciones de dinero. Si necesitas un cambio, escríbenos por WhatsApp al ${STORE.whatsappDisplay}.`,
    },
    {
      question: "¿Cómo me hago cliente preferencial?",
      answer: `Después de una compra pagada de ${formatPrice(s.affiliationThreshold)} o más (sin contar el envío), puedes solicitar la afiliación desde tu cuenta. Cuando se aprueba, tienes ${s.discountPct} % de descuento, acceso anticipado a piezas nuevas y ofertas de temporada.`,
    },
  ];
}
