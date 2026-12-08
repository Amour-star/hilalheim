"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { onOpenConsentSettings, openConsentSettings, saveConsent, useConsent } from "@/lib/consent";

/** Non-blocking consent banner. Nothing optional is loaded before the visitor decides. */
export function ConsentBanner() {
  const t = useTranslations("Consent");
  const consent = useConsent();
  const [reopened, setReopened] = useState(false);

  useEffect(() => onOpenConsentSettings(() => setReopened(true)), []);

  if (consent === undefined) return null; // server render / before hydration
  if (consent !== null && !reopened) return null;

  const decide = (analytics: boolean) => {
    saveConsent(analytics);
    setReopened(false);
  };

  return (
    <section
      role="region"
      aria-labelledby="consent-title"
      className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-2xl rounded-lg border border-border bg-linen p-5 shadow-lg md:inset-x-6"
    >
      <h2 id="consent-title" className="font-sans text-base font-semibold">
        {t("title")}
      </h2>
      <p className="mt-2 text-sm text-night/80">
        {t.rich("text", {
          link: (c) => (
            <Link href="/datenschutz" className="underline">
              {c}
            </Link>
          ),
        })}
      </p>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:justify-end">
        {/* Both choices are equally prominent (no dark patterns). */}
        <Button variant="secondary" onClick={() => decide(false)}>
          {t("necessaryOnly")}
        </Button>
        <Button variant="secondary" onClick={() => decide(true)}>
          {t("acceptAll")}
        </Button>
      </div>
    </section>
  );
}

export function ConsentSettingsButton({ label }: { label: string }) {
  return (
    <button type="button" className="rounded text-start hover:underline" onClick={openConsentSettings}>
      {label}
    </button>
  );
}
