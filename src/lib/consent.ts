"use client";

import { useSyncExternalStore } from "react";

/**
 * Cookie / storage consent. Only technically necessary storage (cart) is used by default.
 * Optional services (e.g. analytics) must check `useConsent()?.analytics` before loading.
 */
export type Consent = { necessary: true; analytics: boolean; decidedAt: string; version: 1 };

const STORAGE_KEY = "hh-consent";
const EVENT = "hh-consent-change";
const OPEN_EVENT = "hh-consent-open";

function read(): Consent | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<Consent>;
    return value.version === 1 && typeof value.analytics === "boolean" ? (value as Consent) : null;
  } catch {
    return null;
  }
}

let cachedRaw: string | null | undefined;
let cachedValue: Consent | null = null;

function snapshot(): Consent | null {
  const raw = typeof localStorage === "undefined" ? null : localStorage.getItem(STORAGE_KEY);
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedValue = read();
  }
  return cachedValue;
}

export function saveConsent(analytics: boolean) {
  const value: Consent = { necessary: true, analytics, decidedAt: new Date().toISOString(), version: 1 };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** Current consent; `undefined` during server rendering, `null` when not decided yet. */
export function useConsent(): Consent | null | undefined {
  return useSyncExternalStore(subscribe, snapshot, () => undefined);
}

export function openConsentSettings() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

export function onOpenConsentSettings(handler: () => void) {
  window.addEventListener(OPEN_EVENT, handler);
  return () => window.removeEventListener(OPEN_EVENT, handler);
}
