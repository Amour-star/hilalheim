-- =============================================================================
-- Checkout snapshots, orders, order items, order numbers
-- Orders are written only by the service role (Stripe webhook) and read by admins.
-- =============================================================================

-- Checkout snapshots ------------------------------------------------------------
-- The full server-validated cart at the moment a Stripe Checkout Session is created.
-- Stripe metadata only carries the snapshot id (metadata values are limited to 500 chars).
create table public.checkout_snapshots (
  id uuid primary key default gen_random_uuid(),
  items jsonb not null check (jsonb_typeof(items) = 'array'),
  locale text not null default 'de',
  subtotal_cents integer not null check (subtotal_cents >= 0),
  shipping_rate_id uuid references public.shipping_rates (id) on delete set null,
  -- Customer confirmed that personalised items are excluded from withdrawal (§ 312g Abs. 2 Nr. 1 BGB)
  withdrawal_waiver_accepted_at timestamptz,
  stripe_checkout_session_id text unique,
  consumed_at timestamptz,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '2 days')
);

create index checkout_snapshots_expires_idx on public.checkout_snapshots (expires_at);

-- Human-readable order numbers: HH-2027-00042 (counter restarts every year) --------
create table public.order_number_counters (
  year integer primary key,
  last_value integer not null default 0
);

create or replace function public.next_order_number()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_year integer := extract(year from (now() at time zone 'Europe/Berlin'))::integer;
  v_next integer;
begin
  insert into public.order_number_counters as c (year, last_value)
  values (v_year, 1)
  on conflict (year) do update set last_value = c.last_value + 1
  returning last_value into v_next;

  return format('HH-%s-%s', v_year, lpad(v_next::text, 5, '0'));
end;
$$;

revoke all on function public.next_order_number() from public, anon, authenticated;
grant execute on function public.next_order_number() to service_role;

-- Orders ---------------------------------------------------------------------------
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique default public.next_order_number(),
  stripe_checkout_session_id text not null unique,
  stripe_payment_intent_id text,
  stripe_invoice_id text,
  checkout_snapshot_id uuid references public.checkout_snapshots (id) on delete set null,

  status text not null default 'pending' check (
    status in ('pending', 'paid', 'in_production', 'shipped', 'delivered', 'cancelled', 'refunded')
  ),

  email text not null,
  customer_name text,
  phone text,
  shipping_address jsonb,
  billing_address jsonb,

  subtotal_cents integer not null default 0 check (subtotal_cents >= 0),
  shipping_cents integer not null default 0 check (shipping_cents >= 0),
  discount_cents integer not null default 0 check (discount_cents >= 0),
  tax_cents integer not null default 0 check (tax_cents >= 0),
  total_cents integer not null default 0 check (total_cents >= 0),
  currency text not null default 'EUR' check (currency ~ '^[A-Z]{3}$'),
  locale text not null default 'de',

  -- Tax mode at order time, so emails and invoices stay correct if settings change later
  vat_mode text not null default 'regular' check (vat_mode in ('regular', 'kleinunternehmer')),
  vat_rate numeric(5, 2) not null default 19,

  -- Legal proof
  terms_accepted_at timestamptz,
  withdrawal_waiver_accepted_at timestamptz,

  -- Set when an item could not be fully served from stock (hosted checkout cannot reserve stock)
  has_stock_conflict boolean not null default false,

  tracking_number text,
  tracking_carrier text,
  notes_internal text,
  confirmation_email_sent_at timestamptz,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  paid_at timestamptz,
  shipped_at timestamptz
);

create trigger orders_set_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

create index orders_status_idx on public.orders (status, created_at desc);
create index orders_created_idx on public.orders (created_at desc);
create index orders_email_idx on public.orders (lower(email));

-- Order items ------------------------------------------------------------------------
create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  variant_id uuid references public.product_variants (id) on delete set null,

  -- Snapshots at order time (translated titles + variant details incl. SKU)
  title_snapshot jsonb not null,
  variant_snapshot jsonb not null,
  unit_price_cents integer not null check (unit_price_cents >= 0),
  quantity integer not null check (quantity > 0),

  -- Personalisation
  personalization jsonb,
  print_file_path text,

  -- Fulfilment
  fulfillment_provider text not null check (fulfillment_provider in ('self', 'gelato')),
  fulfillment_status text not null default 'pending' check (fulfillment_status in ('pending', 'sent', 'failed', 'done')),
  fulfillment_error text,
  provider_order_id text,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger order_items_set_updated_at
  before update on public.order_items
  for each row execute function public.set_updated_at();

create index order_items_order_idx on public.order_items (order_id);
create index order_items_product_idx on public.order_items (product_id);
create index order_items_variant_idx on public.order_items (variant_id);
create index order_items_fulfillment_idx on public.order_items (fulfillment_provider, fulfillment_status);

-- RLS -------------------------------------------------------------------------------
alter table public.checkout_snapshots enable row level security;
alter table public.order_number_counters enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

-- Admins read orders. Admin edits (status, tracking, notes) go through server actions
-- that verify the admin role and then use the service role, so no write policies here.
create policy "orders: admin read"
  on public.orders for select
  to authenticated
  using ((select public.is_admin()));

create policy "order_items: admin read"
  on public.order_items for select
  to authenticated
  using ((select public.is_admin()));

-- No policies at all on checkout_snapshots / order_number_counters: service role only.
revoke all on table public.checkout_snapshots from anon, authenticated;
revoke all on table public.order_number_counters from anon, authenticated;
revoke all on table public.orders from anon;
revoke all on table public.order_items from anon;
revoke insert, update, delete, truncate on table public.orders from authenticated;
revoke insert, update, delete, truncate on table public.order_items from authenticated;
