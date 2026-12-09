import { createTranslator } from "next-intl";
import type { Locale } from "@/i18n/config";
import ar from "./messages/ar.json";
import de from "./messages/de.json";

/** Email texts live apart from the storefront messages, so they never ship to the browser. */
const messages = { de, ar } satisfies Record<Locale, typeof de>;

export function emailTranslator(locale: Locale) {
  return createTranslator({ locale, messages: messages[locale] ?? messages.de });
}

export type EmailTranslator = ReturnType<typeof emailTranslator>;
