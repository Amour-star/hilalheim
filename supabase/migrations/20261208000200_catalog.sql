-- =============================================================================
-- Catalog: categories, products, images, variants, shipping rates
-- Translated text columns are jsonb: { "de": "...", "ar": "...", "en": "..." }
-- =============================================================================

-- Categories -------------------------------------------------------------------
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name jsonb not null check (public.is_localized_text(name)),
  description jsonb not null default '{}'::jsonb check (public.is_localized_text(description, false)),
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger categories_set_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();

create index categories_sort_idx on public.categories (sort_order, slug);

-- Products ---------------------------------------------------------------------
create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title jsonb not null check (public.is_localized_text(title)),
  subtitle jsonb not null default '{}'::jsonb check (public.is_localized_text(subtitle, false)),
  description jsonb not null default '{}'::jsonb check (public.is_localized_text(description, false)),
  category_id uuid references public.categories (id) on delete set null,
  status text not null default 'draft' check (status in ('draft', 'active', 'archived')),

  -- Visibility
  is_featured boolean not null default false,
  season_tag text check (season_tag is null or season_tag ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  visible_from date,
  visible_until date,

  -- Shipping
  delivery_time_text jsonb not null default '{}'::jsonb check (public.is_localized_text(delivery_time_text, false)),

  -- Personalisation: array of { key, label: {de, ar, en}, maxLength, required, script }
  is_personalized boolean not null default false,
  personalization_config jsonb not null default '[]'::jsonb check (jsonb_typeof(personalization_config) = 'array'),

  -- Product safety (GPSR)
  gpsr_manufacturer text not null default '',
  gpsr_responsible_person text,
  gpsr_safety_info jsonb not null default '{}'::jsonb check (public.is_localized_text(gpsr_safety_info, false)),

  -- SEO
  seo_title jsonb not null default '{}'::jsonb check (public.is_localized_text(seo_title, false)),
  seo_description jsonb not null default '{}'::jsonb check (public.is_localized_text(seo_description, false)),

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint products_visibility_window check (
    visible_from is null or visible_until is null or visible_from <= visible_until
  )
);

create trigger products_set_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

create index products_category_idx on public.products (category_id);
create index products_status_idx on public.products (status);
create index products_featured_idx on public.products (is_featured) where is_featured;
create index products_season_idx on public.products (season_tag);

-- A product is publicly visible when it is active and today is within its window.
create or replace function public.product_is_public(p_product_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.products p
    where p.id = p_product_id
      and p.status = 'active'
      and (p.visible_from is null or p.visible_from <= public.shop_today())
      and (p.visible_until is null or p.visible_until >= public.shop_today())
  );
$$;

revoke all on function public.product_is_public(uuid) from public;
grant execute on function public.product_is_public(uuid) to anon, authenticated, service_role;

-- Product images ---------------------------------------------------------------
create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  storage_path text not null,
  alt jsonb not null default '{}'::jsonb check (public.is_localized_text(alt, false)),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index product_images_product_idx on public.product_images (product_id, sort_order);

-- Product variants -------------------------------------------------------------
create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  sku text not null unique check (length(trim(sku)) > 0),
  name jsonb not null check (public.is_localized_text(name)),
  price_cents integer not null check (price_cents >= 0),          -- gross, incl. VAT
  compare_at_price_cents integer check (compare_at_price_cents is null or compare_at_price_cents >= 0),
  currency text not null default 'EUR' check (currency ~ '^[A-Z]{3}$'),
  stock integer check (stock is null or stock >= 0),              -- null = unlimited (print on demand)
  weight_grams integer not null default 0 check (weight_grams >= 0),
  fulfillment_provider text not null default 'self' check (fulfillment_provider in ('self', 'gelato')),
  provider_product_uid text,                                      -- Gelato product UID
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger product_variants_set_updated_at
  before update on public.product_variants
  for each row execute function public.set_updated_at();

create index product_variants_product_idx on public.product_variants (product_id, sort_order);

-- Shipping rates ---------------------------------------------------------------
create table public.shipping_rates (
  id uuid primary key default gen_random_uuid(),
  name jsonb not null check (public.is_localized_text(name)),
  price_cents integer not null check (price_cents >= 0),
  free_from_cents integer check (free_from_cents is null or free_from_cents >= 0),
  countries text[] not null default '{DE}' check (cardinality(countries) > 0),
  min_days integer not null check (min_days >= 0),
  max_days integer not null,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint shipping_rates_days check (max_days >= min_days)
);

create trigger shipping_rates_set_updated_at
  before update on public.shipping_rates
  for each row execute function public.set_updated_at();

-- RLS: public can read what is live, only admins write ---------------------------
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.product_variants enable row level security;
alter table public.shipping_rates enable row level security;

create policy "categories: public read active"
  on public.categories for select
  to anon, authenticated
  using (is_active or (select public.is_admin()));

create policy "products: public read visible"
  on public.products for select
  to anon, authenticated
  using (
    (
      status = 'active'
      and (visible_from is null or visible_from <= public.shop_today())
      and (visible_until is null or visible_until >= public.shop_today())
    )
    or (select public.is_admin())
  );

create policy "product_images: public read for visible products"
  on public.product_images for select
  to anon, authenticated
  using (public.product_is_public(product_id) or (select public.is_admin()));

create policy "product_variants: public read active for visible products"
  on public.product_variants for select
  to anon, authenticated
  using ((is_active and public.product_is_public(product_id)) or (select public.is_admin()));

create policy "shipping_rates: public read active"
  on public.shipping_rates for select
  to anon, authenticated
  using (is_active or (select public.is_admin()));

-- Admin write policies (insert / update / delete) for each catalog table.
do $$
declare
  t text;
begin
  foreach t in array array['categories', 'products', 'product_images', 'product_variants', 'shipping_rates']
  loop
    execute format(
      'create policy "%1$s: admin insert" on public.%1$I for insert to authenticated with check ((select public.is_admin()))', t);
    execute format(
      'create policy "%1$s: admin update" on public.%1$I for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))', t);
    execute format(
      'create policy "%1$s: admin delete" on public.%1$I for delete to authenticated using ((select public.is_admin()))', t);
    execute format('revoke insert, update, delete, truncate on table public.%I from anon', t);
  end loop;
end;
$$;
