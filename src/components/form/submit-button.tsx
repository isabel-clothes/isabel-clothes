"use client";

import { useFormStatus } from "react-dom";

export function SubmitButton({
  children,
  pending,
}: {
  children: string;
  pending: string;
}) {
  const { pending: busy } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={busy}
      className="min-h-12 rounded-xl bg-brand px-5 text-base font-bold text-white hover:bg-brand-dark disabled:opacity-60"
    >
      {busy ? pending : children}
    </button>
  );
}
