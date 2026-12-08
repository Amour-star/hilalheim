"use client";

import { useTranslations } from "next-intl";
import { useId, useRef } from "react";
import { sortOptions, type SortOption } from "@/lib/sort-products";

/** Plain GET form: works without JavaScript, submits on change when JavaScript is available. */
export function SortSelect({ value }: { value: SortOption }) {
  const t = useTranslations("Shop");
  const id = useId();
  const formRef = useRef<HTMLFormElement>(null);

  return (
    <form ref={formRef} method="get" className="flex items-center gap-2 text-sm">
      <label htmlFor={id} className="text-night/75">
        {t("sortLabel")}
      </label>
      <select
        id={id}
        name="sort"
        defaultValue={value}
        onChange={() => formRef.current?.requestSubmit()}
        className="h-10 rounded-lg border border-input bg-linen pe-8 ps-3 text-night"
      >
        {sortOptions.map((option) => (
          <option key={option} value={option}>
            {t(`sort.${option}`)}
          </option>
        ))}
      </select>
      <noscript>
        <button type="submit" className="h-10 rounded-lg border border-input px-3">
          {t("sortApply")}
        </button>
      </noscript>
    </form>
  );
}
