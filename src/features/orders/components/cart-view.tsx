"use client";

import Image from "next/image";
import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { FormFeedback } from "@/components/form/form-feedback";
import { TextAreaField, TextField } from "@/components/form/fields";
import { SubmitButton } from "@/components/form/submit-button";
import { ItemPrice } from "@/features/catalog/components/item-price";
import { itemTagline } from "@/features/catalog/labels";
import type { Item } from "@/features/catalog/types";
import { useCart } from "@/features/cart/use-cart";
import { estimateDiscount, offerAmount } from "@/features/offers/price";
import type { FormState } from "@/lib/form-state";
import { formatPrice } from "@/lib/format";
import { itemImageUrl } from "@/lib/storage";
import { getCartItems, placeOrder, quoteCart } from "../actions";
import { discountText } from "../discount";
import { computeTotals, type DeliveryMethod, type ShippingZone } from "../pricing";
import type { CartQuote, PublicSettings } from "../types";

type Props = {
  settings: PublicSettings;
  signedIn: boolean;
  preferential: boolean;
  defaults: { name: string; phone: string };
};

const radio =
  "flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border-[1.5px] border-line bg-white px-4 has-[:checked]:border-brand has-[:checked]:bg-brand-soft";

function lineProblem(item: Item | undefined, line: { quantity: number }): string | null {
  if (!item || item.status !== "available") return "Ya no está disponible";
  if (item.quantity < line.quantity) return `Solo quedan ${item.quantity}`;
  return null;
}

const couponInputClass =
  "min-h-12 w-full rounded-xl border-[1.5px] border-line bg-white px-3.5 text-base uppercase outline-none focus:border-brand focus:ring-2 focus:ring-brand/30";

export function CartView({ settings, signedIn, preferential, defaults }: Props) {
  const { lines, setQuantity, remove } = useCart();
  const key = lines.map((l) => l.itemId).join(",");
  const [items, setItems] = useState<Item[] | null>(null);
  const [delivery, setDelivery] = useState<DeliveryMethod>("pickup");
  const [zone, setZone] = useState<ShippingZone>("nationwide");
  const [state, formAction] = useActionState(placeOrder, {} as FormState);
  const errors = state.fieldErrors ?? {};
  const value = (name: string, fallback = "") => state.values?.[name] ?? fallback;

  useEffect(() => {
    if (!key) return;
    let cancelled = false;
    getCartItems(key.split(","))
      .then((result) => !cancelled && setItems(result))
      .catch(() => !cancelled && setItems([]));
    return () => {
      cancelled = true;
    };
  }, [key]);

  // Coupon and server quote: the database decides the real discount (best of preferential, offer, coupon).
  const [coupon, setCoupon] = useState("");
  const [couponInput, setCouponInput] = useState("");
  const [couponError, setCouponError] = useState<string | null>(null);
  const [quote, setQuote] = useState<{ id: string; data: CartQuote } | null>(null);

  const quoteKey =
    items && signedIn
      ? lines
          .filter(
            (l) =>
              !lineProblem(
                items.find((i) => i.id === l.itemId),
                l,
              ),
          )
          .map((l) => `${l.itemId}:${l.quantity}`)
          .join(",")
      : "";

  useEffect(() => {
    if (!quoteKey) return;
    let cancelled = false;
    const payload = quoteKey.split(",").map((part) => {
      const [itemId, quantity] = part.split(":");
      return { itemId, quantity: Number(quantity) };
    });
    quoteCart(payload, coupon)
      .then((result) => {
        if (cancelled) return;
        if (result.ok) setQuote({ id: `${quoteKey}|${coupon}`, data: result.quote });
        else if (result.reason === "coupon") {
          setCouponError(result.message);
          setCoupon("");
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [quoteKey, coupon]);

  const applyCoupon = () => {
    setCouponError(null);
    setCoupon(couponInput.trim().toUpperCase());
  };
  const removeCoupon = () => {
    setCouponError(null);
    setCoupon("");
    setCouponInput("");
  };

  if (lines.length === 0) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-xl bg-brand-soft px-5 py-8">
        <p className="text-lg font-semibold">Tu carrito está vacío</p>
        <Link
          href="/tienda"
          className="inline-flex min-h-12 items-center rounded-xl bg-brand px-5 font-bold text-white hover:bg-brand-dark"
        >
          Ver el catálogo
        </Link>
      </div>
    );
  }
  if (items === null)
    return (
      <p role="status" className="text-muted">
        Cargando tu carrito…
      </p>
    );

  const rows = lines.map((line) => {
    const item = items.find((i) => i.id === line.itemId);
    const problem = lineProblem(item, line);
    return { line, item, problem };
  });
  const hasProblem = rows.some((r) => r.problem);
  const subtotal = rows.reduce(
    (sum, r) => (r.item && !r.problem ? sum + r.item.price * r.line.quantity : sum),
    0,
  );
  const estimate = estimateDiscount({
    subtotal,
    preferentialPct: preferential ? settings.discountPct : 0,
    offerAmount: offerAmount(
      rows.flatMap((r) =>
        r.item && !r.problem
          ? [{ price: r.item.price, quantity: r.line.quantity, offer: r.item.offer }]
          : [],
      ),
    ),
  });
  const activeQuote = quote && quote.id === `${quoteKey}|${coupon}` ? quote.data : null;
  const discountTitle = activeQuote
    ? discountText(activeQuote.kind, activeQuote.label, activeQuote.pct)
    : estimate.kind === "offer"
      ? "Descuento por oferta"
      : `Descuento preferencial (${settings.discountPct}%)`;
  const totals = computeTotals({
    subtotal,
    discountPct: 0,
    discountAmount: activeQuote ? activeQuote.discount : estimate.amount,
    delivery,
    zone,
    nearby: settings.shippingNearby,
    nationwide: settings.shippingNationwide,
  });

  return (
    <div className="flex flex-col gap-6">
      <ul className="flex flex-col gap-3">
        {rows.map(({ line, item, problem }) => (
          <li
            key={line.itemId}
            className="flex gap-3 rounded-xl border border-line bg-white p-3"
          >
            <div className="relative h-24 w-20 shrink-0 overflow-hidden rounded-lg bg-brand-soft">
              {item?.item_images[0] ? (
                <Image
                  src={itemImageUrl(item.item_images[0].path)}
                  alt=""
                  fill
                  sizes="80px"
                  className="object-cover"
                />
              ) : null}
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <p className="font-semibold">{item?.title ?? "Pieza no disponible"}</p>
              {item ? <p className="text-sm text-muted">{itemTagline(item)}</p> : null}
              {problem ? (
                <p role="alert" className="text-sm font-semibold text-danger">
                  {problem}
                </p>
              ) : item ? (
                <ItemPrice item={item} />
              ) : null}
              <div className="mt-auto flex items-center gap-3">
                {item && !problem && item.quantity > 1 ? (
                  <div
                    className="flex items-center gap-2"
                    role="group"
                    aria-label={`Cantidad de ${item.title}`}
                  >
                    <button
                      type="button"
                      aria-label="Quitar una unidad"
                      onClick={() => setQuantity(line.itemId, line.quantity - 1)}
                      className="size-11 rounded-lg border border-line text-lg"
                    >
                      −
                    </button>
                    <span className="min-w-6 text-center font-semibold">
                      {line.quantity}
                    </span>
                    <button
                      type="button"
                      aria-label="Agregar una unidad"
                      disabled={line.quantity >= item.quantity}
                      onClick={() => setQuantity(line.itemId, line.quantity + 1)}
                      className="size-11 rounded-lg border border-line text-lg disabled:opacity-40"
                    >
                      +
                    </button>
                  </div>
                ) : null}
                <button
                  type="button"
                  onClick={() => remove(line.itemId)}
                  className="ml-auto min-h-11 px-2 text-sm font-semibold text-danger"
                >
                  Quitar
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>

      {!signedIn ? (
        <section className="flex flex-col gap-3 rounded-xl bg-brand-soft p-5">
          <h2 className="text-lg font-bold">Para terminar tu compra</h2>
          <p>Necesitas una cuenta. Tu carrito se mantiene mientras tanto.</p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/ingresar?next=/carrito"
              className="inline-flex min-h-12 items-center rounded-xl bg-brand px-5 font-bold text-white hover:bg-brand-dark"
            >
              Ingresar
            </Link>
            <Link
              href="/registro"
              className="inline-flex min-h-12 items-center rounded-xl border-[1.5px] border-brand px-5 font-bold text-brand"
            >
              Crear cuenta
            </Link>
          </div>
        </section>
      ) : (
        <form action={formAction} className="flex flex-col gap-4" noValidate>
          <input
            type="hidden"
            name="items"
            value={JSON.stringify(
              rows
                .filter((r) => !r.problem)
                .map((r) => ({ itemId: r.line.itemId, quantity: r.line.quantity })),
            )}
          />
          <FormFeedback state={state} />

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-sm font-semibold">
              ¿Cómo recibes tu pedido?
            </legend>
            <label className={radio}>
              <input
                type="radio"
                name="delivery"
                value="pickup"
                checked={delivery === "pickup"}
                onChange={() => setDelivery("pickup")}
              />
              Recoger en la tienda (gratis)
            </label>
            <label className={radio}>
              <input
                type="radio"
                name="delivery"
                value="shipping"
                checked={delivery === "shipping"}
                onChange={() => setDelivery("shipping")}
              />
              Envío a domicilio
            </label>
            {errors.delivery?.[0] ? (
              <p role="alert" className="text-sm text-danger">
                {errors.delivery[0]}
              </p>
            ) : null}
          </fieldset>

          {delivery === "shipping" ? (
            <div className="flex flex-col gap-4">
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-1 text-sm font-semibold">Zona de envío</legend>
                <label className={radio}>
                  <input
                    type="radio"
                    name="zone"
                    value="nationwide"
                    checked={zone === "nationwide"}
                    onChange={() => setZone("nationwide")}
                  />
                  Todo el país · {formatPrice(settings.shippingNationwide)} (hasta{" "}
                  {settings.weightLimitLb} lb)
                </label>
                <label className={radio}>
                  <input
                    type="radio"
                    name="zone"
                    value="nearby"
                    checked={zone === "nearby"}
                    onChange={() => setZone("nearby")}
                  />
                  Sector próximo a la tienda · {formatPrice(settings.shippingNearby)}
                </label>
                {errors.zone?.[0] ? (
                  <p role="alert" className="text-sm text-danger">
                    {errors.zone[0]}
                  </p>
                ) : null}
              </fieldset>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="field-company" className="text-sm font-semibold">
                  Empresa de envío
                </label>
                <select
                  id="field-company"
                  name="company"
                  defaultValue={value("company")}
                  className="min-h-12 w-full rounded-xl border-[1.5px] border-line bg-white px-3.5 text-base"
                >
                  <option value="">Elige una empresa</option>
                  {settings.companies.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                {errors.company?.[0] ? (
                  <p role="alert" className="text-sm text-danger">
                    {errors.company[0]}
                  </p>
                ) : null}
              </div>
              <TextAreaField
                label="Dirección de entrega"
                name="address"
                rows={3}
                defaultValue={value("address")}
                errors={errors.address}
                hint="Calle, sector, municipio y provincia."
              />
            </div>
          ) : null}

          <TextField
            label="Nombre de quien recibe"
            name="name"
            required
            defaultValue={value("name", defaults.name)}
            errors={errors.name}
          />
          <TextField
            label="Teléfono (WhatsApp)"
            name="phone"
            inputMode="numeric"
            required
            defaultValue={value("phone", defaults.phone)}
            errors={errors.phone}
          />
          <TextAreaField
            label="Notas (opcional)"
            name="notes"
            rows={2}
            defaultValue={value("notes")}
            errors={errors.notes}
          />

          <input type="hidden" name="coupon" value={coupon} />
          <div className="flex flex-col gap-2">
            <label htmlFor="field-coupon" className="text-sm font-semibold">
              Cupón de descuento (opcional)
            </label>
            <div className="flex gap-2">
              <input
                id="field-coupon"
                value={couponInput}
                onChange={(event) => setCouponInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    applyCoupon();
                  }
                }}
                autoComplete="off"
                maxLength={20}
                className={couponInputClass}
              />
              <button
                type="button"
                onClick={applyCoupon}
                disabled={couponInput.trim() === ""}
                className="min-h-12 shrink-0 rounded-xl border-[1.5px] border-brand px-4 font-bold text-brand disabled:opacity-50"
              >
                Aplicar
              </button>
            </div>
            {couponError ? (
              <p role="alert" className="text-sm text-danger">
                {couponError}
              </p>
            ) : null}
            {coupon && activeQuote ? (
              <p role="status" className="text-sm text-success">
                {activeQuote.kind === "coupon"
                  ? `Cupón ${coupon} aplicado.`
                  : `El cupón ${coupon} es válido, pero ya tienes un descuento igual o mayor y se aplica ese.`}{" "}
                <button
                  type="button"
                  onClick={removeCoupon}
                  className="min-h-11 font-semibold underline"
                >
                  Quitar cupón
                </button>
              </p>
            ) : null}
          </div>

          <dl className="flex flex-col gap-1 rounded-xl bg-brand-soft p-4">
            <div className="flex justify-between">
              <dt>Piezas</dt>
              <dd>{formatPrice(totals.subtotal)}</dd>
            </div>
            {totals.discount > 0 ? (
              <div className="flex justify-between text-success">
                <dt>{discountTitle}</dt>
                <dd>− {formatPrice(totals.discount)}</dd>
              </div>
            ) : null}
            <div className="flex justify-between">
              <dt>Envío</dt>
              <dd>{delivery === "pickup" ? "Gratis" : formatPrice(totals.shipping)}</dd>
            </div>
            <div className="flex justify-between border-t border-line pt-2 text-lg font-bold">
              <dt>Total</dt>
              <dd>{formatPrice(totals.total)}</dd>
            </div>
          </dl>
          {hasProblem ? (
            <p role="alert" className="text-sm text-danger">
              Quita las piezas no disponibles para continuar.
            </p>
          ) : null}
          <p className="text-sm text-muted">
            Al hacer el pedido reservamos tus piezas por {settings.reservationHours}{" "}
            horas. En el siguiente paso verás los datos para el depósito o transferencia.
          </p>
          <SubmitButton pending="Creando pedido…" disabled={hasProblem || subtotal === 0}>
            Hacer pedido
          </SubmitButton>
        </form>
      )}
    </div>
  );
}
