import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { deleteImage, updateItem } from "@/features/catalog/actions";
import { ItemForm } from "@/features/catalog/components/item-form";
import { PhotoUploader } from "@/features/catalog/components/photo-uploader";
import { getItem, listCategories } from "@/features/catalog/queries";
import { itemImageUrl } from "@/lib/storage";

export const metadata: Metadata = { title: "Editar pieza · Panel Isabel Clothes" };

export default async function EditItemPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ nueva?: string }>;
}) {
  const { id } = await params;
  const { nueva } = await searchParams;
  if (!z.string().uuid().safeParse(id).success) notFound();

  const [item, categories] = await Promise.all([getItem(id), listCategories()]);
  if (!item) notFound();

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-5 py-6">
      <Link href="/admin" className="text-sm font-semibold text-brand">
        ← Volver a piezas
      </Link>
      <h1 className="font-serif text-3xl">{item.title}</h1>

      {nueva ? (
        <p
          role="status"
          className="rounded-xl bg-green-50 px-4 py-3 text-sm text-success"
        >
          Pieza creada. Ahora agrega las fotos.
        </p>
      ) : null}

      <section aria-labelledby="fotos" className="flex flex-col gap-3">
        <h2 id="fotos" className="text-lg font-bold">
          Fotos
        </h2>
        {item.item_images.length > 0 ? (
          <ul className="grid grid-cols-3 gap-2">
            {item.item_images.map((image, index) => (
              <li key={image.id} className="flex flex-col gap-1">
                <div className="relative aspect-[4/5] overflow-hidden rounded-lg bg-brand-soft">
                  <Image
                    src={itemImageUrl(image.path)}
                    alt={`Foto ${index + 1}`}
                    fill
                    sizes="33vw"
                    className="object-cover"
                  />
                  {index === 0 ? (
                    <span className="absolute left-1 top-1 rounded-full bg-brand px-2 py-0.5 text-[11px] font-bold text-white">
                      Portada
                    </span>
                  ) : null}
                </div>
                <form action={deleteImage}>
                  <input type="hidden" name="imageId" value={image.id} />
                  <input type="hidden" name="itemId" value={item.id} />
                  <button
                    type="submit"
                    className="min-h-11 w-full rounded-lg border border-line text-sm font-semibold text-danger"
                  >
                    Quitar
                  </button>
                </form>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted">Esta pieza todavía no tiene fotos.</p>
        )}
        <PhotoUploader itemId={item.id} currentCount={item.item_images.length} />
      </section>

      <section aria-labelledby="datos" className="flex flex-col gap-3">
        <h2 id="datos" className="text-lg font-bold">
          Datos de la pieza
        </h2>
        <ItemForm
          action={updateItem}
          categories={categories}
          item={item}
          submitLabel="Guardar cambios"
          pendingLabel="Guardando…"
        />
      </section>
    </main>
  );
}
