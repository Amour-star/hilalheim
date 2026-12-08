"use client";

import { useSyncExternalStore } from "react";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { MAX_QUANTITY_PER_LINE, cartInputSchema, type CartLineInput } from "@/lib/cart/schema";

/**
 * Browser cart: variant ids, quantities and personalisation values only.
 * Prices, stock and availability always come from the server (getCartSummary).
 */

type CartState = {
  lines: CartLineInput[];
  addLine: (line: Omit<CartLineInput, "lineId">) => void;
  setQuantity: (lineId: string, quantity: number) => void;
  removeLine: (lineId: string) => void;
  /** Replace lines after server validation (drops unavailable lines, applies reduced quantities). */
  replaceLines: (lines: CartLineInput[]) => void;
  clear: () => void;
};

function samePersonalization(a?: Record<string, string>, b?: Record<string, string>) {
  const ka = Object.keys(a ?? {}).sort();
  const kb = Object.keys(b ?? {}).sort();
  return ka.length === kb.length && ka.every((k, i) => k === kb[i] && a?.[k] === b?.[k]);
}

function newLineId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      addLine: (line) =>
        set((state) => {
          // Same variant with identical personalisation → increase quantity instead of a new line.
          const existing = state.lines.find(
            (l) => l.variantId === line.variantId && samePersonalization(l.personalization, line.personalization),
          );
          if (existing) {
            return {
              lines: state.lines.map((l) =>
                l.lineId === existing.lineId
                  ? { ...l, quantity: Math.min(MAX_QUANTITY_PER_LINE, l.quantity + line.quantity) }
                  : l,
              ),
            };
          }
          return { lines: [...state.lines, { ...line, lineId: newLineId() }] };
        }),
      setQuantity: (lineId, quantity) =>
        set((state) => ({
          lines: state.lines.map((l) =>
            l.lineId === lineId ? { ...l, quantity: Math.max(1, Math.min(MAX_QUANTITY_PER_LINE, quantity)) } : l,
          ),
        })),
      removeLine: (lineId) => set((state) => ({ lines: state.lines.filter((l) => l.lineId !== lineId) })),
      replaceLines: (lines) => set({ lines }),
      clear: () => set({ lines: [] }),
    }),
    {
      name: "hh-cart",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ lines: state.lines }),
      // Never trust what is in localStorage: drop anything that does not match the schema.
      merge: (persisted, current) => {
        const parsed = cartInputSchema.safeParse((persisted as { lines?: unknown } | undefined)?.lines);
        return { ...current, lines: parsed.success ? parsed.data : [] };
      },
    },
  ),
);

/** True after the persisted cart has been loaded in the browser (avoids hydration mismatches). */
export function useCartHydrated(): boolean {
  return useSyncExternalStore(
    (onChange) => useCartStore.persist.onFinishHydration(onChange),
    () => useCartStore.persist.hasHydrated(),
    () => false,
  );
}

export function useCartCount(): number {
  const hydrated = useCartHydrated();
  const count = useCartStore((s) => s.lines.reduce((sum, l) => sum + l.quantity, 0));
  return hydrated ? count : 0;
}
