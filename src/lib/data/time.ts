import { cacheLife } from "next/cache";

/** Current year for footers; cached so it can be part of the static shell. */
export async function getCurrentYear(): Promise<number> {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}
