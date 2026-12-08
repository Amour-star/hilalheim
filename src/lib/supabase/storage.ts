import { publicEnv } from "@/lib/env";

export const PRODUCT_IMAGES_BUCKET = "product-images";
export const PRINT_FILES_BUCKET = "print-files";

/** Public URL of an object in the public product-images bucket. */
export function publicImageUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (/^https?:\/\//.test(path)) return path;
  const base = publicEnv().NEXT_PUBLIC_SUPABASE_URL.replace(/\/$/, "");
  const encoded = path.split("/").map(encodeURIComponent).join("/");
  return `${base}/storage/v1/object/public/${PRODUCT_IMAGES_BUCKET}/${encoded}`;
}
