"use client";

import { useLocale, useTranslations } from "next-intl";
import { useId, useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { createCheckoutSession } from "@/lib/actions/checkout";
import { useCartStore } from "@/stores/cart";

/**
 * Final step before the hosted Stripe Checkout. Personalised items need the explicit
 * acknowledgement that they are excluded from the right of withdrawal (§ 312g Abs. 2 Nr. 1 BGB).
 */
export function CheckoutButton({
  hasPersonalized,
  disabled,
  onCartChanged,
}: {
  hasPersonalized: boolean;
  disabled?: boolean;
  onCartChanged: () => void;
}) {
  const t = useTranslations("Checkout");
  const locale = useLocale();
  const id = useId();
  const [waiver, setWaiver] = useState(false);
  const [waiverError, setWaiverError] = useState(false);
  const [isPending, startTransition] = useTransition();

  function onCheckout() {
    if (hasPersonalized && !waiver) {
      setWaiverError(true);
      document.getElementById(`${id}-waiver`)?.focus();
      return;
    }
    startTransition(async () => {
      const result = await createCheckoutSession({
        cart: useCartStore.getState().lines,
        locale,
        withdrawalWaiverAccepted: hasPersonalized && waiver,
      });
      if (result.ok) {
        window.location.assign(result.url);
        return;
      }
      if (result.error === "cartChanged") onCartChanged();
      if (result.error === "waiverRequired") setWaiverError(true);
      toast.error(t(`errors.${result.error}`));
    });
  }

  return (
    <div className="mt-4 flex flex-col gap-3">
      {hasPersonalized && (
        <div className="flex flex-col gap-1">
          <label htmlFor={`${id}-waiver`} className="flex cursor-pointer items-start gap-3 text-sm leading-snug">
            <input
              id={`${id}-waiver`}
              type="checkbox"
              checked={waiver}
              onChange={(e) => {
                setWaiver(e.target.checked);
                if (e.target.checked) setWaiverError(false);
              }}
              aria-invalid={waiverError ? true : undefined}
              aria-describedby={waiverError ? `${id}-waiver-error` : undefined}
              className="mt-0.5 size-5 shrink-0 accent-night"
            />
            <span>{t("withdrawalWaiver")}</span>
          </label>
          {waiverError && (
            <p id={`${id}-waiver-error`} role="alert" className="text-sm text-destructive">
              {t("withdrawalWaiverRequired")}
            </p>
          )}
        </div>
      )}
      <Button
        size="lg"
        className="h-12 w-full rounded-lg text-base"
        onClick={onCheckout}
        disabled={disabled || isPending}
        aria-busy={isPending}
      >
        {isPending ? t("redirecting") : t("submit")}
      </Button>
      <p className="text-center text-xs text-night/70">{t("redirectNote")}</p>
    </div>
  );
}
