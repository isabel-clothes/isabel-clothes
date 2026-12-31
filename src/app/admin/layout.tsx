import Link from "next/link";
import { requireStaff } from "@/lib/auth/session";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireStaff();
  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b border-line bg-brand-tint">
        <nav
          aria-label="Panel"
          className="mx-auto flex max-w-3xl items-center gap-4 px-5 py-3 text-sm font-semibold"
        >
          <Link href="/admin" className="text-brand-dark">
            Piezas
          </Link>
          <Link href="/tienda" className="text-brand-dark">
            Ver tienda
          </Link>
          <Link href="/cuenta" className="ml-auto text-brand-dark">
            Mi cuenta
          </Link>
        </nav>
      </header>
      {children}
    </div>
  );
}
