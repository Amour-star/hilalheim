import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import type { Tables } from "@/lib/supabase/types";
import { cacheTags } from "./cache-tags";

export type Category = Pick<Tables<"categories">, "id" | "slug" | "name" | "description" | "sort_order">;

/** Active categories in display order (RLS already hides inactive ones). */
export async function getActiveCategories(): Promise<Category[]> {
  "use cache";
  cacheTag(cacheTags.categories);
  cacheLife("max");

  const { data, error } = await createPublicClient()
    .from("categories")
    .select("id, slug, name, description, sort_order")
    .eq("is_active", true)
    .order("sort_order")
    .order("slug");

  if (error) throw new Error(`Kategorien konnten nicht geladen werden: ${error.message}`);
  return data;
}
