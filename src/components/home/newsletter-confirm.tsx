"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { confirmNewsletter, type NewsletterConfirmState } from "@/lib/actions/newsletter";

export function NewsletterConfirm({ token }: { token: string }) {
  const t = useTranslations("NewsletterConfirm");
  const [state, action, pending] = useActionState<NewsletterConfirmState, FormData>(confirmNewsletter, {
    status: "idle",
  });

  if (state.status === "confirmed") {
    return (
      <div role="status">
        <p className="text-lg text-night/80">{t("confirmed")}</p>
        <Button asChild size="lg" className="mt-8 h-12 rounded-lg px-8 text-base">
          <Link href="/shop">{t("toShop")}</Link>
        </Button>
      </div>
    );
  }

  return (
    <form action={action}>
      <input type="hidden" name="token" value={token} />
      <p className="text-lg text-night/80">{t("text")}</p>
      {state.status === "invalid" && (
        <p role="alert" className="mt-4 text-destructive">
          {t("invalid")}
        </p>
      )}
      <Button type="submit" size="lg" className="mt-8 h-12 rounded-lg px-8 text-base" disabled={pending}>
        {t("button")}
      </Button>
    </form>
  );
}
