/** The reason the store gave for rejecting a payment proof: stands out from the rest of the page. */
export function RejectionNotice({
  note,
  compact = false,
}: {
  note: string;
  compact?: boolean;
}) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-red-200 border-l-4 border-l-danger bg-red-50 px-4 py-3 text-red-950"
    >
      <p className="text-sm font-bold text-danger">Comprobante rechazado</p>
      <p className={compact ? "text-sm" : "text-base"}>{note}</p>
      {compact ? null : (
        <p className="mt-1 text-sm">
          Corrige lo indicado y vuelve a subir tu comprobante; tu pieza queda reservada de
          nuevo.
        </p>
      )}
    </div>
  );
}
