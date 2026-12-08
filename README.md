# Hilal & Heim – Webshop

German–Arabic Ramadan, Eid and home-decor shop for [hilalheim.de](https://hilalheim.de).

Next.js 16 (App Router, Cache Components) · TypeScript strict · Tailwind CSS 4 + shadcn/ui · Supabase (Postgres, Auth,
Storage, RLS) · Stripe Checkout · Resend + React Email · next-intl (`de` default, `ar` RTL) · Zod · Vitest · Playwright ·
pnpm · Vercel

> A full guide (Stripe CLI, deployment to Vercel, going live) follows in milestone 7.

## Local setup

Requirements: Node.js ≥ 22, pnpm, Docker (for the local Supabase stack).

```bash
pnpm install
pnpm db:start            # starts local Supabase, prints URL + keys
cp .env.example .env.local
# fill NEXT_PUBLIC_SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY from the `pnpm db:start` output
pnpm db:reset            # applies migrations + seed data
pnpm dev                 # http://localhost:3000 (German), http://localhost:3000/ar (Arabic)
```

## Scripts

| Script          | What it does                                                         |
| --------------- | -------------------------------------------------------------------- |
| `pnpm dev`      | Development server                                                   |
| `pnpm build`    | Production build (needs a running Supabase for prerendering)         |
| `pnpm check`    | Type check + lint + unit tests                                       |
| `pnpm test`     | Vitest unit tests                                                    |
| `pnpm test:e2e` | Playwright tests against `pnpm start` (run `pnpm build` first)       |
| `pnpm db:reset` | Re-create the local database from `supabase/migrations` + `seed.sql` |
| `pnpm db:test`  | pgTAP tests for row level security (`supabase/tests`)                |
| `pnpm db:types` | Regenerate `src/lib/supabase/database.types.ts` from the local DB    |

First time running Playwright: `pnpm exec playwright install chromium`.

## Project structure

```
messages/                 UI strings (de.json, ar.json) – brand texts live in the database
supabase/migrations/      Schema, RLS policies, storage buckets
supabase/seed.sql         Launch products, shipping rate, placeholder legal texts
supabase/tests/           pgTAP RLS tests
src/proxy.ts              Locale routing (later: admin guard, maintenance mode)
src/i18n/                 next-intl config (locales, routing, request config)
src/app/[locale]/         Storefront (root layout sets lang + dir)
src/components/layout/    Header, footer, announcement bar, language switcher
src/lib/data/             Cached ("use cache" + cacheTag) storefront reads
src/lib/supabase/         Clients: public (cacheable), server (user session), admin (service role, server-only)
src/lib/validation/       Zod schemas
tests/unit, tests/e2e     Vitest and Playwright tests
```

## Conventions

- **Translated fields** are `jsonb` `{ "de": "…", "ar": "…", "en": "…" }`. Read them with `tr(value, locale)`, which
  falls back to German. Adding English later: add `"en"` to `src/i18n/config.ts` and create `messages/en.json`.
- **Money** is always integer cents, gross (incl. VAT). Prices are never taken from the client.
- **RTL**: use logical Tailwind utilities (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`), never `ml-`/`mr-`/`left-`/`right-`.
- **Settings** are read by the storefront only through the `public_settings` view; internal fields (BCC address,
  low-stock threshold) are not readable by anonymous users.
- **Cart** lives in `localStorage` (`hh-cart`): variant ids, quantities and personalisation only. Every view of the
  cart is re-validated on the server (`getCartSummary`).
- **Consent**: nothing optional loads before a choice in the banner (`hh-consent`); check `useConsent()?.analytics`.
- **Newsletter** (double opt-in): until the email templates exist (milestone 3), the confirmation token is only logged
  to the server console in development.
- **Legal texts** in the seed are placeholders (`TODO – durch Rechtstexte von Händlerbund/IT-Recht Kanzlei ersetzen`).
