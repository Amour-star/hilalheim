"use client";

import { useLocale, useTranslations } from "next-intl";
import { useId, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useRouter } from "@/i18n/navigation";
import { tr } from "@/lib/i18n-text";
import { formatPrice } from "@/lib/money";
import { cn } from "@/lib/utils";
import {
  validatePersonalization,
  type PersonalizationError,
  type PersonalizationField,
} from "@/lib/validation/personalization";
import { useCartStore } from "@/stores/cart";
import { NamePreview } from "./name-preview";
import { Price } from "./price";
import { QuantityStepper } from "./quantity-stepper";

export type PurchaseVariant = {
  id: string;
  name: string;
  priceCents: number;
  compareAtPriceCents: number | null;
  currency: string;
  stock: number | null;
};

const LOW_STOCK_HINT = 5;
const MAX_QUANTITY = 20;

export function ProductPurchase({
  variants,
  fields,
  deliveryTime,
  shipping,
  priceNote,
}: {
  variants: PurchaseVariant[];
  fields: PersonalizationField[];
  deliveryTime: string;
  shipping: { priceCents: number; freeFromCents: number | null } | null;
  /** Rendered server-side (contains a link to the shipping page). */
  priceNote: React.ReactNode;
}) {
  const t = useTranslations("Product");
  const tErrors = useTranslations("Personalization.errors");
  const locale = useLocale();
  const router = useRouter();
  const addLine = useCartStore((s) => s.addLine);
  const baseId = useId();

  const firstAvailable = variants.find((v) => v.stock === null || v.stock > 0) ?? variants[0];
  const [variantId, setVariantId] = useState(firstAvailable.id);
  const [quantity, setQuantity] = useState(1);
  const [values, setValues] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, PersonalizationError>>({});

  const variant = variants.find((v) => v.id === variantId) ?? firstAvailable;
  const soldOut = variant.stock !== null && variant.stock <= 0;
  const maxQuantity = Math.max(1, Math.min(MAX_QUANTITY, variant.stock ?? MAX_QUANTITY));

  function onAdd(event: React.FormEvent) {
    event.preventDefault();
    const result = validatePersonalization(fields, values);
    if (!result.ok) {
      setErrors(result.errors);
      const firstKey = fields.find((f) => result.errors[f.key])?.key;
      if (firstKey) document.getElementById(`${baseId}-${firstKey}`)?.focus();
      return;
    }
    setErrors({});
    addLine({
      variantId: variant.id,
      quantity: Math.min(quantity, maxQuantity),
      personalization: fields.length > 0 ? result.values : undefined,
    });
    toast.success(t("added"), {
      action: { label: t("viewCart"), onClick: () => router.push("/warenkorb") },
    });
  }

  const scriptHint = (field: PersonalizationField) =>
    field.script === "arabic" ? t("scriptArabic") : field.script === "latin" ? t("scriptLatin") : t("scriptBoth");

  return (
    <form onSubmit={onAdd} noValidate className="flex flex-col gap-6">
      <div>
        <Price
          cents={variant.priceCents}
          compareAtCents={variant.compareAtPriceCents}
          currency={variant.currency}
          size="lg"
        />
        {priceNote}
        <ul className="mt-3 space-y-1 text-sm text-night/80">
          {deliveryTime && <li>{t("deliveryTime", { time: deliveryTime })}</li>}
          {shipping && (
            <li>
              {shipping.freeFromCents !== null
                ? t("shippingCost", {
                    price: formatPrice(shipping.priceCents, locale),
                    threshold: formatPrice(shipping.freeFromCents, locale),
                  })
                : t("shippingCostFlat", { price: formatPrice(shipping.priceCents, locale) })}
            </li>
          )}
        </ul>
      </div>

      {variants.length > 1 && (
        <fieldset>
          <legend className="mb-3 text-sm font-semibold">{t("variant")}</legend>
          <RadioGroup
            value={variantId}
            onValueChange={(id) => {
              setVariantId(id);
              setQuantity(1);
            }}
            className="gap-2"
          >
            {variants.map((v) => {
              const vSoldOut = v.stock !== null && v.stock <= 0;
              return (
                <Label
                  key={v.id}
                  htmlFor={`${baseId}-variant-${v.id}`}
                  className={cn(
                    "flex cursor-pointer items-center gap-3 rounded-lg border border-input bg-linen p-4 font-normal has-[[data-state=checked]]:border-night has-[[data-state=checked]]:ring-1 has-[[data-state=checked]]:ring-night",
                    vSoldOut && "cursor-not-allowed opacity-60",
                  )}
                >
                  <RadioGroupItem id={`${baseId}-variant-${v.id}`} value={v.id} disabled={vSoldOut} />
                  <span className="flex-1">{v.name}</span>
                  <span className="tabular-nums">
                    {vSoldOut ? t("soldOut") : formatPrice(v.priceCents, locale, v.currency)}
                  </span>
                </Label>
              );
            })}
          </RadioGroup>
        </fieldset>
      )}

      {fields.length > 0 && (
        <fieldset className="rounded-lg border border-border bg-linen p-4 md:p-5">
          <legend className="px-1 text-sm font-semibold">{t("personalizationTitle")}</legend>
          <p className="mb-4 text-sm text-night/75">{t("personalizationHint")}</p>
          <div className="flex flex-col gap-5">
            {fields.map((field) => {
              const id = `${baseId}-${field.key}`;
              const value = values[field.key] ?? "";
              const error = errors[field.key];
              const isArabic = field.script === "arabic";
              return (
                <div key={field.key} className="flex flex-col gap-1.5">
                  <Label htmlFor={id}>
                    {tr(field.label, locale)}
                    <span className="font-normal text-night/60">
                      {" "}
                      ({field.required ? t("required") : t("optional")})
                    </span>
                  </Label>
                  <Input
                    id={id}
                    name={field.key}
                    value={value}
                    maxLength={field.maxLength}
                    required={field.required}
                    autoComplete="off"
                    spellCheck={false}
                    lang={isArabic ? "ar" : undefined}
                    dir={isArabic ? "rtl" : field.script === "latin" ? "ltr" : "auto"}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={`${id}-hint${error ? ` ${id}-error` : ""}`}
                    className={cn("h-11 bg-white text-base", isArabic && "font-arabic")}
                    onChange={(e) => {
                      const next = e.target.value;
                      setValues((prev) => ({ ...prev, [field.key]: next }));
                      if (error) setErrors(({ [field.key]: _removed, ...rest }) => rest);
                    }}
                  />
                  <p id={`${id}-hint`} className="flex justify-between gap-2 text-xs text-night/70">
                    <span>{scriptHint(field)}</span>
                    <span className="tabular-nums">
                      {t("characters", { count: [...value].length, max: field.maxLength })}
                    </span>
                  </p>
                  {error && (
                    <p id={`${id}-error`} className="text-sm text-destructive" role="alert">
                      {tErrors(error)}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
          <p className="mt-4 text-xs text-night/70">{t("personalizedNoWithdrawal")}</p>
          <div className="mt-6">
            <p className="mb-2 text-sm font-semibold" aria-hidden>
              {t("preview")}
            </p>
            <NamePreview
              fields={fields}
              values={values}
              label={t("preview")}
              note={t("previewNote")}
              samples={{ arabic: t("previewSampleArabic"), latin: t("previewSampleLatin") }}
            />
          </div>
        </fieldset>
      )}

      {!soldOut && variant.stock !== null && variant.stock <= LOW_STOCK_HINT && (
        <p className="text-sm font-medium text-terracotta-deep">{t("lowStock", { count: variant.stock })}</p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <QuantityStepper
          value={quantity}
          max={maxQuantity}
          onChange={(q) => setQuantity(Math.max(1, Math.min(maxQuantity, q)))}
          label={t("quantity")}
          disabled={soldOut}
        />
        <Button type="submit" size="lg" className="h-12 flex-1 rounded-lg text-base" disabled={soldOut}>
          {soldOut ? t("soldOut") : t("addToCart")}
        </Button>
      </div>
    </form>
  );
}
