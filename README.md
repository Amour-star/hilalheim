# Hilal & Heim – Webshop

German–Arabic Ramadan, Eid and home-decor shop for [hilalheim.de](https://hilalheim.de).

Next.js 16 (App Router, Cache Components) · TypeScript strict · Tailwind CSS 4 + shadcn/ui · Supabase (Postgres, Auth,
Storage, RLS) · Stripe Checkout · Resend + React Email · next-intl (`de` default, `ar` RTL) · Zod · Vitest · Playwright ·
pnpm · Vercel

> Deployment to Vercel and going live follow in milestone 7.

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
src/lib/checkout/         Stripe Checkout Session parameters (pure) + cart snapshot schema
src/lib/orders/           Webhook handling, order building, order emails
src/emails/               React Email templates (de/ar)
src/app/api/stripe/webhook  Stripe webhook (Node runtime, raw body, signature check)
tests/unit, tests/e2e     Vitest and Playwright tests (tests/e2e/fake-stripe.mjs: local fake Stripe API)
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
- **Newsletter** (double opt-in): the sign-up stores a hashed token and sends a confirmation email. The link opens
  `/newsletter/bestaetigen`, where a button confirms (link scanners cannot confirm by just opening it). Links expire
  after 7 days.
- **Legal texts** in the seed are placeholders (`TODO – durch Rechtstexte von Händlerbund/IT-Recht Kanzlei ersetzen`).

## Checkout & payments (Stripe)

Flow: cart → `createCheckoutSession` (server action; prices, stock and personalisation re-validated on the server,
cart stored as a snapshot in `checkout_snapshots`) → hosted Stripe Checkout → webhook creates the order.

- **Test mode only during development.** `getStripe()` refuses `sk_live_…` keys outside the production deployment
  (`VERCEL_ENV=production`).
- **VAT**: `settings.vat_mode = 'regular'` adds a manual inclusive 19 % tax rate (created once in Stripe, metadata
  `key=hh-vat-inclusive`) to every line; no Stripe Tax. `kleinunternehmer` adds no tax rate and puts
  "Gemäß § 19 UStG wird keine Umsatzsteuer berechnet." in the invoice footer, emails and shop footer.
- **Stripe dashboard settings** (test and live): set the terms of service URL (`https://hilalheim.de/agb`) under
  Settings → Public details – Checkout requires it because `consent_collection.terms_of_service` is `required`.
  Turn on invoice emails to customers (Settings → Customer emails) if Stripe should email the invoice PDF.
- **Webhook events** to enable: `checkout.session.completed`, `checkout.session.async_payment_succeeded`,
  `checkout.session.async_payment_failed`, `charge.refunded`. Endpoint: `https://<domain>/api/stripe/webhook`.

### Testing the webhook locally with the Stripe CLI

```bash
stripe login
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

Copy the printed `whsec_…` secret into `.env.local` as `STRIPE_WEBHOOK_SECRET` and restart `pnpm dev`. Put a
**test** secret key (`sk_test_…`) into `STRIPE_SECRET_KEY`. Then place an order with the card `4242 4242 4242 4242`,
or send single events:

```bash
stripe trigger checkout.session.completed
```

(Triggered events carry no cart snapshot, so the shop answers 500 and logs "snapshot missing" – that is expected.
Use a real test checkout to create an order.) Delivery is idempotent: the same session never creates two orders,
decrements stock twice or sends two confirmation emails.

### Automated tests without a Stripe key

`pnpm test:e2e` starts `tests/e2e/fake-stripe.mjs` on port 12111 and points the shop at it (`STRIPE_API_URL`, ignored
in production). Its fake hosted checkout sends a correctly signed `checkout.session.completed` webhook, so the whole
flow up to the order and confirmation email runs locally.

## Emails (Resend)

| `EMAIL_MODE`    | Behaviour                                                                                                                                                                                             |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `log` (default) | Nothing is sent. The rendered HTML is written to `.outbox/` (git-ignored) and logged.                                                                                                                 |
| `send`          | Sent via Resend (`RESEND_API_KEY`, `EMAIL_FROM`). Outside production every email goes to `EMAIL_TEST_RECIPIENT` instead of the customer (subject prefixed `[TEST → …]`); without it, nothing is sent. |

Templates: order confirmation, shipping confirmation (with tracking link), admin notification (to
`settings.order_email_bcc`, skipped when empty) and newsletter confirmation – German and Arabic (RTL).
