"use client";

import { useActionState } from "react";
import { FormFeedback } from "@/components/form/form-feedback";
import { SubmitButton } from "@/components/form/submit-button";
import type { FormState } from "@/lib/form-state";
import { setOrderStatus } from "../admin-actions";
import type { OrderStatus } from "../types";

function StatusForm({
  orderId,
  status,
  label,
  pending,
  action,
}: {
  orderId: string;
  status: string;
  label: string;
  pending: string;
  action: (data: FormData) => void;
}) {
  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="orderId" value={orderId} />
      <input type="hidden" name="status" value={status} />
      <SubmitButton pending={pending}>{label}</SubmitButton>
    </form>
  );
}

export function StaffOrderActions({
  orderId,
  status,
  delivery,
}: {
  orderId: string;
  status: OrderStatus;
  delivery: "pickup" | "shipping";
}) {
  const [state, formAction] = useActionState(setOrderStatus, {} as FormState);
  const noteError = state.fieldErrors?.note?.[0];
  const open =
    status === "pending_payment" ||
    status === "payment_review" ||
    status === "paid" ||
    status === "shipped";
  if (!open) return null;

  return (
    <section
      aria-labelledby="acciones"
      className="flex flex-col gap-3 rounded-xl border border-line bg-white p-4"
    >
      <h2 id="acciones" className="text-lg font-bold">
        Acciones
      </h2>
      <FormFeedback state={state} />

      {status === "payment_review" ? (
        <>
          <StatusForm
            orderId={orderId}
            status="paid"
            label="Confirmar pago"
            pending="Confirmando…"
            action={formAction}
          />
          <details className="rounded-xl border border-line p-3">
            <summary className="min-h-11 cursor-pointer content-center font-semibold">
              Rechazar comprobante
            </summary>
            <form action={formAction} className="mt-3 flex flex-col gap-2">
              <input type="hidden" name="orderId" value={orderId} />
              <input type="hidden" name="status" value="pending_payment" />
              <label htmlFor="reject-note" className="text-sm font-semibold">
                Motivo (la clienta lo verá)
              </label>
              <textarea
                id="reject-note"
                name="note"
                rows={3}
                required
                aria-invalid={noteError ? true : undefined}
                className="w-full rounded-xl border-[1.5px] border-line px-3.5 py-3 text-base"
                placeholder="Ej.: el monto no coincide con el total del pedido"
              />
              {noteError ? (
                <p role="alert" className="text-sm text-danger">
                  {noteError}
                </p>
              ) : null}
              <SubmitButton pending="Rechazando…">
                Rechazar y pedir otro comprobante
              </SubmitButton>
            </form>
          </details>
        </>
      ) : null}

      {status === "paid" ? (
        delivery === "pickup" ? (
          <StatusForm
            orderId={orderId}
            status="delivered"
            label="Marcar entregado"
            pending="Guardando…"
            action={formAction}
          />
        ) : (
          <StatusForm
            orderId={orderId}
            status="shipped"
            label="Marcar enviado"
            pending="Guardando…"
            action={formAction}
          />
        )
      ) : null}
      {status === "shipped" ? (
        <StatusForm
          orderId={orderId}
          status="delivered"
          label="Marcar entregado"
          pending="Guardando…"
          action={formAction}
        />
      ) : null}

      <details className="rounded-xl border border-line p-3">
        <summary className="min-h-11 cursor-pointer content-center font-semibold text-danger">
          Cancelar pedido
        </summary>
        <form action={formAction} className="mt-3 flex flex-col gap-2">
          <input type="hidden" name="orderId" value={orderId} />
          <input type="hidden" name="status" value="cancelled" />
          <label htmlFor="cancel-note" className="text-sm font-semibold">
            Motivo (opcional)
          </label>
          <textarea
            id="cancel-note"
            name="note"
            rows={2}
            className="w-full rounded-xl border-[1.5px] border-line px-3.5 py-3 text-base"
          />
          <p className="text-sm text-muted">
            Las piezas volverán a la venta. Esta acción no se puede deshacer.
          </p>
          <SubmitButton pending="Cancelando…">Sí, cancelar este pedido</SubmitButton>
        </form>
      </details>
    </section>
  );
}
