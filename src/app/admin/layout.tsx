import Link from "next/link";
import { countPendingAffiliations } from "@/features/affiliation/queries";
import { countOrdersToReview } from "@/features/orders/queries";
import { requireStaff } from "@/lib/auth/session";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireStaff();
  const [toReview, toApprove] = await Promise.all([
    countOrdersToReview(),
    profile.role === "admin" ? countPendingAffiliations() : Promise.resolve(0),
  ]);
  const link = "inline-flex min-h-11 items-center text-brand-dark";
  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b border-line bg-brand-tint">
        <nav
          aria-label="Panel"
          className="mx-auto flex max-w-3xl flex-wrap items-center gap-x-5 px-5 py-1 text-sm font-semibold"
        >
          <Link href="/admin" className={link}>
            Piezas
          </Link>
          <Link href="/admin/pedidos" className={link}>
            Pedidos
            {toReview > 0 ? (
              <span
                aria-label={`${toReview} por revisar`}
                className="ml-1.5 rounded-full bg-brand px-2 py-0.5 text-xs font-bold text-white"
              >
                {toReview}
              </span>
            ) : null}
          </Link>
          {profile.role === "admin" ? (
            <Link href="/admin/afiliaciones" className={link}>
              Afiliaciones
              {toApprove > 0 ? (
                <span
                  aria-label={`${toApprove} por revisar`}
                  className="ml-1.5 rounded-full bg-brand px-2 py-0.5 text-xs font-bold text-white"
                >
                  {toApprove}
                </span>
              ) : null}
            </Link>
          ) : null}
          {profile.role === "admin" ? (
            <Link href="/admin/ofertas" className={link}>
              Ofertas
            </Link>
          ) : null}
          {profile.role === "admin" ? (
            <Link href="/admin/cupones" className={link}>
              Cupones
            </Link>
          ) : null}
          {profile.role === "admin" ? (
            <Link href="/admin/ajustes" className={link}>
              Ajustes
            </Link>
          ) : null}
        </nav>
      </header>
      {children}
    </div>
  );
}
