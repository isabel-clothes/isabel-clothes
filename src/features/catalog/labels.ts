import type { Item, ItemStatus } from "./types";

export const STATUS_LABEL: Record<ItemStatus, string> = {
  draft: "Borrador",
  available: "Disponible",
  reserved: "Reservada",
  sold: "Vendida",
  archived: "Archivada",
};

export const CONDITION_NOTES = [
  "Nuevo con etiqueta",
  "Excelente estado",
  "Muy buen estado",
  "Buen estado",
  "Con detalles",
];
export const SIZE_SUGGESTIONS = [
  "XS",
  "S",
  "M",
  "L",
  "XL",
  "XXL",
  "Única",
  "4",
  "6",
  "8",
  "10",
  "12",
  "14",
  "28",
  "30",
  "32",
  "34",
  "36",
  "38",
  "40",
  "42",
];
export const SUBCATEGORY_SUGGESTIONS = [
  "Blusas",
  "Vestidos",
  "Pantalones",
  "Jeans",
  "Faldas",
  "Camisas",
  "Camisetas",
  "Chaquetas",
  "Ropa interior nueva",
  "Tenis",
  "Zapatos",
  "Sandalias",
  "Toallas",
  "Sábanas",
  "Decoración",
];

/** "Única pieza · Talla M", "Nueva · Talla 8", "De segunda mano". */
export function itemTagline(item: Pick<Item, "condition" | "quantity" | "size">): string {
  const kind =
    item.condition === "new"
      ? "Nueva"
      : item.quantity === 1
        ? "Única pieza"
        : "De segunda mano";
  return item.size ? `${kind} · Talla ${item.size}` : kind;
}

/** True when the piece is only visible now because of preferential early access. */
export function isEarlyAccess(
  item: Pick<Item, "public_from">,
  now = new Date(),
): boolean {
  return new Date(item.public_from).getTime() > now.getTime();
}
