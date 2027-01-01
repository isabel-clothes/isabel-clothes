"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { compressImage } from "@/lib/image-compress";
import { createClient } from "@/lib/supabase/client";
import { randomUuid } from "@/lib/uuid";
import { submitProof } from "../actions";

const BUCKET = "payment-proofs";
const MAX_PDF_BYTES = 8 * 1024 * 1024;

export function ProofUploader({
  orderId,
  hasProof,
}: {
  orderId: string;
  hasProof: boolean;
}) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setError(null);
    setMessage("Subiendo comprobante…");

    try {
      const isPdf = file.type === "application/pdf";
      if (isPdf && file.size > MAX_PDF_BYTES) throw new Error("El PDF pesa más de 8 MB.");
      if (!isPdf && !file.type.startsWith("image/"))
        throw new Error("Sube una foto o un PDF.");

      const body: Blob = isPdf ? file : await compressImage(file);
      const path = `${orderId}/${randomUuid()}.${isPdf ? "pdf" : "jpg"}`;
      const supabase = createClient();
      const { error: uploadError } = await supabase.storage
        .from(BUCKET)
        .upload(path, body, { contentType: isPdf ? "application/pdf" : "image/jpeg" });
      if (uploadError)
        throw new Error(`No se pudo subir el archivo (${uploadError.message}).`);

      const result = await submitProof(orderId, path);
      if (result.error) throw new Error(result.error);

      setMessage("Comprobante recibido. La tienda lo revisará pronto.");
      router.refresh();
    } catch (cause) {
      setMessage(null);
      setError(
        cause instanceof Error ? cause.message : "No pudimos subir el comprobante.",
      );
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <label
        htmlFor="proof-input"
        aria-disabled={busy}
        className="inline-flex min-h-14 cursor-pointer items-center justify-center rounded-xl border-2 border-dashed border-brand/60 px-4 text-base font-semibold text-brand-dark aria-disabled:opacity-60"
      >
        {hasProof ? "Subir otro comprobante" : "Subir comprobante de pago"}
      </label>
      <input
        ref={input}
        id="proof-input"
        type="file"
        accept="image/*,application/pdf"
        disabled={busy}
        onChange={onChange}
        className="sr-only"
      />
      <p className="text-sm text-muted">
        Una foto de la transferencia o del recibo del depósito, o un PDF de hasta 8 MB.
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
