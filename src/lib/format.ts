/** Formats a price in Dominican pesos, e.g. "RD$ 1,200" or "RD$ 450.50". */
export function formatPrice(value: number): string {
  const amount = value.toLocaleString("es-DO", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
  return `RD$ ${amount}`;
}
