import type { Metadata } from "next";
import { CouponForm } from "@/features/offers/components/coupon-form";
import { setCouponActive } from "@/features/offers/actions";
import { listCoupons } from "@/features/offers/queries";
import { couponState, OFFER_STATE_LABEL } from "@/features/offers/status";
import { requireAdmin } from "@/lib/auth/session";
import { formatDay, formatPrice } from "@/lib/format";

export const metadata: Metadata = { title: "Cupones · Panel Isabel Clothes" };

export default async function CouponsPage() {
  await requireAdmin();
  const coupons = await listCoupons();
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-5 px-5 py-6">
      <h1 className="font-serif text-3xl">Cupones</h1>
      <p className="text-muted">
        La clienta escribe el código al hacer el pedido. Si su descuento preferencial o
        una oferta es mayor, se aplica ese y el cupón no se gasta.
      </p>

      <CouponForm />

      <section aria-labelledby="lista" className="flex flex-col gap-3">
        <h2 id="lista" className="text-lg font-bold">
          Cupones creados
        </h2>
        {coupons.length === 0 ? (
          <p className="rounded-xl bg-brand-soft px-5 py-6 text-center text-muted">
            Aún no hay cupones.
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {coupons.map((c) => {
              const state = couponState(c);
              return (
                <li
                  key={c.id}
                  className="flex flex-col gap-2 rounded-xl border border-line bg-white p-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-mono text-lg font-bold">{c.code}</p>
                    <span className="rounded-full bg-brand-tint px-3 py-1 text-xs font-bold text-brand-dark">
                      {OFFER_STATE_LABEL[state]}
                    </span>
                  </div>
                  <p className="text-sm text-muted">
                    {c.kind === "percent" ? `${c.value}%` : formatPrice(c.value)}
                    {c.min_subtotal > 0 ? ` · desde ${formatPrice(c.min_subtotal)}` : ""}
                    {c.ends_at ? ` · hasta ${formatDay(c.ends_at)}` : ""}
                    {" · "}
                    {c.uses}
                    {c.max_uses !== null ? ` de ${c.max_uses}` : ""}{" "}
                    {c.uses === 1 ? "uso" : "usos"}
                    {c.one_per_customer ? " · 1 por clienta" : ""}
                  </p>
                  <form action={setCouponActive}>
                    <input type="hidden" name="id" value={c.id} />
                    <input
                      type="hidden"
                      name="active"
                      value={c.is_active ? "false" : "true"}
                    />
                    <button
                      type="submit"
                      className="min-h-11 rounded-lg border border-line px-4 text-sm font-semibold"
                    >
                      {c.is_active ? "Apagar cupón" : "Activar cupón"}
                    </button>
                  </form>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </main>
  );
}
