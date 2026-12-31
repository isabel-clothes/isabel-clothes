"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { compressImage } from "@/lib/image-compress";
import { randomUuid } from "@/lib/uuid";
import { ITEM_IMAGES_BUCKET } from "@/lib/storage";
import { registerImages } from "../actions";

const MAX_FILES = 6;

export function PhotoUploader({
  itemId,
  currentCount,
}: {
  itemId: string;
  currentCount: number;
}) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onChange(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []).slice(0, MAX_FILES);
    if (files.length === 0) return;
    setBusy(true);
    setError(null);
    setMessage(null);

    try {
      const supabase = createClient();
      const paths: string[] = [];
      for (const [index, file] of files.entries()) {
        setMessage(`Subiendo foto ${index + 1} de ${files.length}…`);
        let blob: Blob;
        try {
          blob = await compressImage(file);
        } catch (cause) {
          throw new Error(
            `No se pudo leer «${file.name}» (${file.type || "tipo desconocido"}): ${String(cause)}`,
          );
        }
        const path = `${itemId}/${randomUuid()}.jpg`;
        const { error: uploadError } = await supabase.storage
          .from(ITEM_IMAGES_BUCKET)
          .upload(path, blob, { contentType: "image/jpeg", cacheControl: "31536000" });
        if (uploadError) throw new Error(`Storage: ${uploadError.message}`);
        paths.push(path);
      }
      const result = await registerImages(itemId, paths);
      if (result.error) throw new Error(result.error);
      setMessage(
        paths.length === 1 ? "Foto agregada." : `${paths.length} fotos agregadas.`,
      );
      router.refresh();
    } catch (cause) {
      console.error("photo upload failed", cause);
      const detail = cause instanceof Error ? cause.message : String(cause);
      setError(`No pudimos subir las fotos. Detalle: ${detail}`);
      setMessage(null);
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <label
        htmlFor="photo-input"
        className="inline-flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-brand/60 px-4 text-base font-semibold text-brand-dark aria-disabled:opacity-60"
        aria-disabled={busy}
      >
        {currentCount === 0 ? "Tomar o elegir fotos" : "Agregar más fotos"}
      </label>
      <input
        ref={input}
        id="photo-input"
        type="file"
        accept="image/*"
        multiple
        disabled={busy}
        onChange={onChange}
        className="sr-only"
      />
      <p className="text-sm text-muted">
        Hasta {MAX_FILES} fotos a la vez. La primera es la portada.
      </p>
      {message ? (
        <p role="status" className="text-sm text-success">
          {message}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
