"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { requestAffiliation } from "../actions";

export function RequestAffiliationButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            setError(null);
            const result = await requestAffiliation();
            if (result.error) setError(result.error);
            else router.refresh();
          })
        }
        className="min-h-12 rounded-xl bg-brand px-5 text-base font-bold text-white hover:bg-brand-dark disabled:opacity-60"
      >
        {pending ? "Enviando…" : "Solicitar afiliación"}
      </button>
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
