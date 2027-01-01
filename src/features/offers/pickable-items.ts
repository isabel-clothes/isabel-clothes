import { listStaffItems } from "@/features/catalog/queries";
import type { PickableItem } from "./components/offer-form";

/** Pieces an offer can be applied to: anything not sold or archived. */
export async function listPickableItems(): Promise<PickableItem[]> {
  const items = await listStaffItems();
  return items
    .filter(
      (i) => i.status === "available" || i.status === "reserved" || i.status === "draft",
    )
    .map((i) => ({
      id: i.id,
      title: i.title,
      size: i.size,
      price: i.price,
      category: i.categories?.name ?? "",
    }));
}
