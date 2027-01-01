import type { Metadata } from "next";
import Link from "next/link";
import { CartView } from "@/features/orders/components/cart-view";
import { getPublicSettings } from "@/features/orders/queries";
import { getSessionProfile, isStaffRole } from "@/lib/auth/session";
import { STORE } from "@/config/store";

export const metadata: Metadata = { title: `Carrito · ${STORE.name}` };

export default async function CartPage() {
  const [settings, session] = await Promise.all([
    getPublicSettings(),
    getSessionProfile(),
  ]);
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-5 px-5 py-6">
      <Link href="/tienda" className="text-sm font-semibold text-brand">
        ← Seguir comprando
      </Link>
      <h1 className="font-serif text-3xl">Tu carrito</h1>
      {session && isStaffRole(session.profile.role) ? (
        <div className="flex flex-col items-start gap-4 rounded-xl bg-brand-soft px-5 py-8">
          <p className="text-lg font-semibold">Las cuentas del panel no hacen compras.</p>
          <p>Para probar un pedido, entra con una cuenta de clienta.</p>
          <Link
            href="/admin"
            className="inline-flex min-h-12 items-center rounded-xl bg-brand px-5 font-bold text-white hover:bg-brand-dark"
          >
            Ir al panel de la tienda
          </Link>
        </div>
      ) : (
        <CartView
          settings={settings}
          signedIn={Boolean(session)}
          preferential={session?.profile.role === "preferential"}
          defaults={{
            name: session?.profile.full_name ?? "",
            phone: session?.profile.phone ?? "",
          }}
        />
      )}
    </main>
  );
}
