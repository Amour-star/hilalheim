"use client";

import { Minus, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

export function QuantityStepper({
  value,
  max,
  onChange,
  label,
  className,
  disabled = false,
}: {
  value: number;
  max: number;
  onChange: (value: number) => void;
  label: string;
  className?: string;
  disabled?: boolean;
}) {
  const t = useTranslations("Product");
  const button =
    "inline-flex size-10 items-center justify-center rounded-md text-night hover:bg-sand disabled:opacity-40 disabled:hover:bg-transparent";

  return (
    <div
      role="group"
      aria-label={label}
      className={cn("inline-flex items-center rounded-lg border border-input bg-linen", className)}
    >
      <button
        type="button"
        className={button}
        onClick={() => onChange(value - 1)}
        disabled={disabled || value <= 1}
        aria-label={t("decrease")}
      >
        <Minus aria-hidden className="size-4" />
      </button>
      <output aria-live="polite" className="w-8 text-center tabular-nums">
        {value}
      </output>
      <button
        type="button"
        className={button}
        onClick={() => onChange(value + 1)}
        disabled={disabled || value >= max}
        aria-label={t("increase")}
      >
        <Plus aria-hidden className="size-4" />
      </button>
    </div>
  );
}
