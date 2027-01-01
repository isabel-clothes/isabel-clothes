export type ItemStatus = "draft" | "available" | "reserved" | "sold" | "archived";
export type ItemCondition = "new" | "used";

import type { ItemOffer } from "@/features/offers/price";

export type Category = { id: string; slug: string; name: string; sort_order: number };
export type ItemImage = { id: string; path: string; position: number };

export type Item = {
  id: string;
  title: string;
  description: string;
  category_id: string;
  subcategory: string | null;
  size: string | null;
  condition: ItemCondition;
  condition_note: string | null;
  price: number;
  quantity: number;
  status: ItemStatus;
  public_from: string;
  preferential_from: string | null;
  created_at: string;
  categories: { name: string; slug: string } | null;
  item_images: ItemImage[];
  /** Best offer running now, if any. */
  offer: ItemOffer | null;
};
