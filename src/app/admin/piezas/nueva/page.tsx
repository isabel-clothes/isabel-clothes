import type { Metadata } from "next";
import Link from "next/link";
import { createItem } from "@/features/catalog/actions";
import { ItemForm } from "@/features/catalog/components/item-form";
import { listCategories } from "@/features/catalog/queries";

export const metadata: Metadata = { title: "Nueva pieza · Panel Isabel Clothes" };

export default async function NewItemPage() {
  const categories = await listCategories();
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-5 px-5 py-6">
      <Link href="/admin" className="text-sm font-semibold text-brand">
        ← Volver a piezas
      </Link>
      <h1 className="font-serif text-3xl">Nueva pieza</h1>
      <p className="text-muted">
        Primero los datos; las fotos se agregan en el siguiente paso.
      </p>
      <ItemForm
        action={createItem}
        categories={categories}
        submitLabel="Guardar y agregar fotos"
        pendingLabel="Guardando…"
      />
    </main>
  );
}
