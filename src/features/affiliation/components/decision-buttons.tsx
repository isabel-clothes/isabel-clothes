"use client";

import { useActionState } from "react";
import { FormFeedback } from "@/components/form/form-feedback";
import { SubmitButton } from "@/components/form/submit-button";
import type { FormState } from "@/lib/form-state";
import { decideAffiliation } from "../actions";

export function DecisionButtons({ requestId }: { requestId: string }) {
  const [state, formAction] = useActionState(decideAffiliation, {} as FormState);
  const noteError = state.fieldErrors?.note?.[0];

  return (
    <div className="flex flex-col gap-3">
      <FormFeedback state={state} />
      <form action={formAction}>
        <input type="hidden" name="requestId" value={requestId} />
        <input type="hidden" name="decision" value="approve" />
        <SubmitButton pending="Aprobando…">Aprobar afiliación</SubmitButton>
      </form>
      <details className="rounded-xl border border-line p-3">
        <summary className="min-h-11 cursor-pointer content-center font-semibold">
          Rechazar
        </summary>
        <form action={formAction} className="mt-3 flex flex-col gap-2">
          <input type="hidden" name="requestId" value={requestId} />
          <input type="hidden" name="decision" value="reject" />
          <label htmlFor={`note-${requestId}`} className="text-sm font-semibold">
            Motivo (la clienta lo verá)
          </label>
          <textarea
            id={`note-${requestId}`}
            name="note"
            rows={2}
            required
            aria-invalid={noteError ? true : undefined}
            className="w-full rounded-xl border-[1.5px] border-line px-3.5 py-3 text-base"
          />
          {noteError ? (
            <p role="alert" className="text-sm text-danger">
              {noteError}
            </p>
          ) : null}
          <SubmitButton pending="Rechazando…">Rechazar solicitud</SubmitButton>
        </form>
      </details>
    </div>
  );
}
