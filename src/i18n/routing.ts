import { defineRouting } from "next-intl/routing";
import { defaultLocale, locales } from "./config";

export const routing = defineRouting({
  locales,
  defaultLocale,
  // German URLs have no prefix (hilalheim.de/produkt/…), Arabic lives under /ar/…
  localePrefix: "as-needed",
  // No automatic redirect based on Accept-Language and no locale cookie: German is the
  // shop's default and visitors switch language explicitly.
  localeDetection: false,
});
