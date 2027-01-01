"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { STORE } from "@/config/store";

const footerLink =
  "inline-flex min-h-11 items-center font-semibold underline hover:text-brand-tint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

/** Public footer. The admin panel has its own layout, so it is hidden there. */
export function SiteFooter() {
  const pathname = usePathname();
  if (pathname.startsWith("/admin")) return null;

  return (
    <footer className="bg-brand-dark text-white">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-5 py-8">
        <div className="flex flex-col gap-1">
          <p className="font-serif text-xl">{STORE.name}</p>
          <p className="text-sm">{STORE.location}</p>
        </div>
        <nav aria-label="Pie de página" className="flex flex-wrap gap-x-5">
          <Link href="/tienda" className={footerLink}>
            Catálogo
          </Link>
          <a href={STORE.whatsappUrl} className={footerLink}>
            WhatsApp {STORE.whatsappDisplay}
          </a>
        </nav>
        <p className="border-t border-white/25 pt-4 text-sm">
          © {new Date().getFullYear()} {STORE.name}. Diseñada por{" "}
          <a
            href="https://narniats.com/"
            target="_blank"
            rel="noopener"
            className="font-semibold underline hover:text-brand-tint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            Narnia Tech Solution
          </a>
        </p>
      </div>
    </footer>
  );
}
