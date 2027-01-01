import Link from "next/link";
import { CartLink } from "@/features/cart/components/cart-link";
import { getSessionProfile } from "@/lib/auth/session";
import { STORE } from "@/config/store";

const navLink =
  "inline-flex min-h-11 items-center px-2 text-sm font-semibold text-brand-dark";

export async function SiteHeader() {
  const session = await getSessionProfile();
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-white/95 backdrop-blur">
      <nav
        aria-label="Principal"
        className="mx-auto flex max-w-5xl items-center gap-1 px-3 py-1.5"
      >
        <Link
          href="/tienda"
          className="mr-auto min-h-11 content-center px-2 font-serif text-xl text-brand-dark"
        >
          {STORE.name}
        </Link>
        <Link href="/tienda" className={navLink}>
          Catálogo
        </Link>
        <CartLink />
        {session ? (
          <Link href="/cuenta" className={navLink}>
            Mi cuenta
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
