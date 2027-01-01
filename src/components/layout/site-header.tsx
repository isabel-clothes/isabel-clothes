import Image from "next/image";
import Link from "next/link";
import { CartLink } from "@/features/cart/components/cart-link";
import { NotificationBell } from "@/features/orders/components/notification-bell";
import { listOrderAlerts } from "@/features/orders/queries";
import { getSessionProfile, isStaffRole } from "@/lib/auth/session";
import { STORE } from "@/config/store";

const navLink =
  "inline-flex min-h-11 items-center px-2 text-sm font-semibold text-brand-dark";

export async function SiteHeader() {
  const session = await getSessionProfile();
  const staff = session ? isStaffRole(session.profile.role) : false;
  const alerts = session && !staff ? await listOrderAlerts(session.user.id) : [];
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-white/95 backdrop-blur">
      <nav
        aria-label="Principal"
        className="mx-auto flex max-w-5xl items-center gap-1 px-3 py-1.5"
      >
        <Link
          href="/"
          aria-label={`${STORE.name}, inicio`}
          className="mr-auto flex min-h-11 items-center px-2"
        >
          <Image
            src="/brand/logo-isabel-clothes-header.png"
            alt=""
            width={480}
            height={316}
            priority
            className="h-11 w-auto"
          />
        </Link>
        <Link href="/tienda" className={navLink}>
          Catálogo
        </Link>
        {session && !staff ? <NotificationBell count={alerts.length} /> : null}
        {staff ? null : <CartLink />}
        {session ? (
          <Link href="/cuenta" className={navLink}>
            {staff ? "Mi panel" : "Mi cuenta"}
          </Link>
        ) : (
          <Link href="/ingresar" className={navLink}>
            Ingresar
          </Link>
        )}
      </nav>
    </header>
  );
}
