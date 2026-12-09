"use client";

import { useEffect } from "react";
import { useCartStore } from "@/stores/cart";

/** Empties the browser cart once the customer is back from a completed checkout. */
export function ClearCart() {
  useEffect(() => {
    const clear = () => useCartStore.getState().clear();
    if (useCartStore.persist.hasHydrated()) clear();
    else return useCartStore.persist.onFinishHydration(clear);
  }, []);
  return null;
}
