import type { Role } from "@/lib/auth/session";
import { formatPrice } from "@/lib/format";
import { getPublicSettings } from "@/features/orders/queries";
import { getMyAffiliation } from "../queries";
import { RequestAffiliationButton } from "./request-button";

const card = "flex flex-col gap-3 rounded-xl border border-line bg-white p-4";

export async function AffiliationSection({
  userId,
  role,
}: {
  userId: string;
  role: Role;
}) {
  const settings = await getPublicSettings();
  const perks = `${settings.discountPct} % de descuento en tus compras, acceso anticipado a piezas nuevas y ofertas de temporada.`;

  if (role === "preferential") {
    return (
      <section aria-labelledby="preferencial" className={card}>
        <h2 id="preferencial" className="text-lg font-bold">
          Eres clienta preferencial
        </h2>
        <p>{perks}</p>
      </section>
    );
  }

  const { eligibility, pending, lastRejectionNote } = await getMyAffiliation(userId);

  return (
    <section aria-labelledby="preferencial" className={card}>
      <h2 id="preferencial" className="text-lg font-bold">
        Clienta preferencial
      </h2>
      <p>{perks}</p>

      {pending ? (
        <p role="status" className="rounded-lg bg-brand-soft px-3 py-2 font-semibold">
          Tu solicitud está en revisión.
        </p>
      ) : eligibility.eligible ? (
        <>
          <p>Ya cumples la compra mínima. Envía tu solicitud y la tienda la aprobará.</p>
          {lastRejectionNote ? (
            <p className="text-sm text-muted">
              Tu solicitud anterior no fue aprobada: {lastRejectionNote}
            </p>
          ) : null}
          <RequestAffiliationButton />
        </>
      ) : (
        <>
          <p>
            Para solicitarla, necesitas una compra pagada de{" "}
            {formatPrice(eligibility.threshold)} o más (sin contar el envío).
            {eligibility.best_subtotal > 0
              ? ` Tu mayor compra pagada hasta hoy: ${formatPrice(eligibility.best_subtotal)}.`
              : ""}
          </p>
          {lastRejectionNote ? (
            <p className="text-sm text-muted">
              Tu solicitud anterior no fue aprobada: {lastRejectionNote}
            </p>
          ) : null}
        </>
      )}
    </section>
  );
}
