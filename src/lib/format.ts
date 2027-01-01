/** Formats a price in Dominican pesos, e.g. "RD$ 1,200" or "RD$ 450.50". */
export function formatPrice(value: number): string {
  const amount = value.toLocaleString("es-DO", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
  return `RD$ ${amount}`;
}

/** "10 ene 2026, 12:00 p. m." in the store's time zone. */
export function formatDateTime(value: string | Date): string {
  return new Intl.DateTimeFormat("es-DO", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "America/Santo_Domingo",
  }).format(new Date(value));
}

/** "5 ene 2027" in the store's time zone. */
export function formatDay(value: string | Date): string {
  return new Intl.DateTimeFormat("es-DO", {
    dateStyle: "medium",
    timeZone: "America/Santo_Domingo",
  }).format(new Date(value));
}
