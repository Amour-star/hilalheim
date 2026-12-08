"use client";

import { useLocale, useTranslations } from "next-intl";
import { useActionState, useId } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Link } from "@/i18n/navigation";
import { subscribeNewsletter, type NewsletterState } from "@/lib/actions/newsletter";

export function NewsletterForm({ source = "home" }: { source?: string }) {
  const t = useTranslations("Home.newsletter");
  const locale = useLocale();
  const id = useId();
  const [state, action, pending] = useActionState<NewsletterState, FormData>(subscribeNewsletter, {
    status: "idle",
  });

  if (state.status === "success") {
    return (
      <p role="status" className="rounded-lg bg-linen p-4 text-night">
        {t("success")}
      </p>
    );
  }

  const error =
    state.status === "invalid"
      ? t("errorInvalid")
      : state.status === "rateLimited"
        ? t("errorRateLimit")
        : state.status === "error"
          ? t("errorGeneric")
          : null;

  return (
    <form action={action} className="flex flex-col gap-3" noValidate>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="source" value={source} />
      {/* Honeypot, hidden from people and assistive technology */}
      <div aria-hidden className="absolute -start-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Website
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <label htmlFor={id} className="text-sm font-medium">
        {t("emailLabel")}
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          id={id}
          name="email"
          type="email"
          autoComplete="email"
          required
          dir="ltr"
          className="h-12 bg-white text-base"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
        />
        <Button type="submit" size="lg" className="h-12 rounded-lg px-6 text-base" disabled={pending}>
          {t("submit")}
        </Button>
      </div>
      {error && (
        <p id={`${id}-error`} role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <p className="text-xs text-night/70">
        {t.rich("privacy", {
          link: (c) => (
            <Link href="/datenschutz" className="underline">
              {c}
            </Link>
          ),
        })}
      </p>
    </form>
  );
}
