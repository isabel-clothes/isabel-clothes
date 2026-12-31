import type { Metadata } from "next";
import Link from "next/link";
import { ItemCard } from "@/features/catalog/components/item-card";
import { listCategories, listStoreItems } from "@/features/catalog/queries";
import { STORE } from "@/config/store";

export const metadata: Metadata = { title: `Catálogo · ${STORE.name}` };

export default async function StorePage({
  searchParams,
}: {
  searchParams: Promise<{ categoria?: string }>;
}) {
  const { categoria } = await searchParams;
  const [categories, items] = await Promise.all([
    listCategories(),
    listStoreItems(categoria),
  ]);
  const chip = (active: boolean) =>
    `inline-flex min-h-11 items-center rounded-full border-[1.5px] px-4 text-sm font-semibold ${
      active ? "border-brand bg-brand text-white" : "border-line bg-white text-foreground"
    }`;

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-5 px-5 py-8">
      <header className="flex flex-col gap-1">
        <h1 className="font-serif text-3xl">Catálogo</h1>
        <p className="text-muted">
          Ropa, calzado y artículos para el hogar, nuevos y de segunda mano.
        </p>
      </header>

      <nav aria-label="Categorías" className="flex flex-wrap gap-2">
        <Link
          href="/tienda"
          className={chip(!categoria)}
          aria-current={!categoria ? "page" : undefined}
        >
          Todo
        </Link>
        {categories.map((c) => (
          <Link
            key={c.id}
            href={`/tienda?categoria=${c.slug}`}
            className={chip(categoria === c.slug)}
            aria-current={categoria === c.slug ? "page" : undefined}
          >
            {c.name}
          </Link>
        ))}
      </nav>

      {items.length === 0 ? (
        <p className="rounded-xl bg-brand-soft px-5 py-8 text-center text-muted">
          Todavía no hay piezas en esta sección. Vuelve pronto.
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-x-3 gap-y-6 md:grid-cols-4">
          {items.map((item) => (
            <li key={item.id}>
              <ItemCard item={item} href={`/tienda/${item.id}`} />
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
