export const ITEM_IMAGES_BUCKET = "item-images";

/** Public URL of a piece photo (the bucket is public, see ADR-003). */
export function itemImageUrl(path: string): string {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${ITEM_IMAGES_BUCKET}/${path}`;
}
