import type { DiscountKind } from "./discount";
export type OrderStatus =
  | "pending_payment"
  | "payment_review"
  | "paid"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "expired";

export type OrderLine = {
  id: string;
  item_id: string;
  title: string;
  size: string | null;
  unit_price: number;
  quantity: number;
};

export type Order = {
  id: string;
  customer_id: string;
  order_number: number;
  status: OrderStatus;
  delivery_method: "pickup" | "shipping";
  shipping_zone: "nearby" | "nationwide" | null;
  shipping_company: string | null;
  recipient_name: string;
  recipient_phone: string;
  shipping_address: string | null;
  notes: string | null;
  subtotal: number;
  discount_pct: number;
  discount_kind: DiscountKind | null;
  discount_label: string | null;
  discount_amount: number;
  shipping_cost: number;
  total: number;
  expires_at: string;
  paid_at: string | null;
  status_note: string | null;
  created_at: string;
  order_items: OrderLine[];
  payment_proofs: { id: string; created_at: string }[];
};

export type PublicSettings = {
  reservationHours: number;
  shippingNearby: number;
  shippingNationwide: number;
  weightLimitLb: number;
  companies: string[];
  discountPct: number;
  affiliationThreshold: number;
};

export type BankDetails = {
  bank: string;
  account_type: string;
  account_number: string;
  holder: string;
};

/** What the server says the discount of a cart will be (quote_order). */
export type CartQuote = {
  subtotal: number;
  discount: number;
  pct: number;
  kind: DiscountKind | null;
  label: string | null;
};

export type QuoteResult =
  | { ok: true; quote: CartQuote }
  | { ok: false; reason: "coupon" | "other"; message: string };
