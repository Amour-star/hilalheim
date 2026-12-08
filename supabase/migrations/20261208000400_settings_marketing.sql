-- =============================================================================
-- Settings (single row), public_settings view, discount codes, newsletter,
-- audit log and rate limiting
-- =============================================================================

-- Settings ---------------------------------------------------------------------
create table public.settings (
  id integer primary key default 1 check (id = 1),

  -- Shop identity
  shop_name text not null default 'Hilal & Heim',
  tagline jsonb not null default '{}'::jsonb check (public.is_localized_text(tagline, false)),
  logo_path text,
  favicon_path text,
  theme jsonb not null default '{}'::jsonb check (jsonb_typeof(theme) = 'object'),  -- colour overrides, e.g. {"gold": "#C9A45C"}

  -- Storefront copy (brand texts live here, not in code)
  hero_title jsonb not null default '{}'::jsonb check (public.is_localized_text(hero_title, false)),
  hero_subtitle jsonb not null default '{}'::jsonb check (public.is_localized_text(hero_subtitle, false)),
  hero_image_path text,
  brand_story_title jsonb not null default '{}'::jsonb check (public.is_localized_text(brand_story_title, false)),
  brand_story_body jsonb not null default '{}'::jsonb check (public.is_localized_text(brand_story_body, false)),
  footer_text jsonb not null default '{}'::jsonb check (public.is_localized_text(footer_text, false)),

  -- Contact
  contact_email text,
  contact_phone text,

  -- Legal texts (markdown per language)
  impressum jsonb not null default '{}'::jsonb check (public.is_localized_text(impressum, false)),
  privacy_policy jsonb not null default '{}'::jsonb check (public.is_localized_text(privacy_policy, false)),
  terms jsonb not null default '{}'::jsonb check (public.is_localized_text(terms, false)),
  withdrawal_policy jsonb not null default '{}'::jsonb check (public.is_localized_text(withdrawal_policy, false)),
  shipping_info jsonb not null default '{}'::jsonb check (public.is_localized_text(shipping_info, false)),

  -- Tax
  vat_mode text not null default 'regular' check (vat_mode in ('regular', 'kleinunternehmer')),
  vat_rate numeric(5, 2) not null default 19 check (vat_rate >= 0 and vat_rate < 100),

  -- Banner: { "text": {de, ar, en}, "is_active": bool }
  announcement_bar jsonb not null default '{"text": {}, "is_active": false}'::jsonb
    check (jsonb_typeof(announcement_bar) = 'object'),

  -- Social links
  instagram_url text,
  tiktok_url text,
  pinterest_url text,

  -- Operations (internal: not exposed through public_settings)
  maintenance_mode boolean not null default false,
  order_email_bcc text,
  low_stock_threshold integer not null default 5 check (low_stock_threshold >= 0),

  updated_at timestamptz not null default now()
);

create trigger settings_set_updated_at
  before update on public.settings
  for each row execute function public.set_updated_at();

insert into public.settings (id) values (1);

alter table public.settings enable row level security;

-- Row access: everyone may read the single row, but anon/authenticated only get
-- SELECT privileges on the public columns (below). Admin reads of the full row
-- happen server-side with the service role after an admin check.
create policy "settings: read row"
  on public.settings for select
  to anon, authenticated
  using (true);

create policy "settings: admin update"
  on public.settings for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

revoke all on table public.settings from anon, authenticated;

grant select (
  id, shop_name, tagline, logo_path, favicon_path, theme,
  hero_title, hero_subtitle, hero_image_path, brand_story_title, brand_story_body, footer_text,
  contact_email, contact_phone,
  impressum, privacy_policy, terms, withdrawal_policy, shipping_info,
  vat_mode, vat_rate, announcement_bar,
  instagram_url, tiktok_url, pinterest_url,
  maintenance_mode, updated_at
) on public.settings to anon, authenticated;

grant update on public.settings to authenticated;  -- RLS limits this to admins

-- The storefront reads settings only through this view (security_invoker: the
-- caller's column privileges and RLS apply, so internal fields cannot leak).
create view public.public_settings
with (security_invoker = true)
as
select
  id, shop_name, tagline, logo_path, favicon_path, theme,
  hero_title, hero_subtitle, hero_image_path, brand_story_title, brand_story_body, footer_text,
  contact_email, contact_phone,
  impressum, privacy_policy, terms, withdrawal_policy, shipping_info,
  vat_mode, vat_rate, announcement_bar,
  instagram_url, tiktok_url, pinterest_url,
  maintenance_mode, updated_at
from public.settings
where id = 1;

grant select on public.public_settings to anon, authenticated;

-- Discount codes (mirrors Stripe coupons / promotion codes) ------------------------
create table public.discount_codes (
  id uuid primary key default gen_random_uuid(),
  code text not null check (code ~ '^[A-Z0-9_-]{3,40}$'),
  stripe_promotion_code_id text unique,
  stripe_coupon_id text,
  percent_off numeric(5, 2) check (percent_off is null or (percent_off > 0 and percent_off <= 100)),
  amount_off_cents integer check (amount_off_cents is null or amount_off_cents > 0),
  valid_until timestamptz,
  max_redemptions integer check (max_redemptions is null or max_redemptions > 0),
  times_redeemed integer not null default 0 check (times_redeemed >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint discount_codes_one_amount check ((percent_off is null) <> (amount_off_cents is null))
);

create unique index discount_codes_code_idx on public.discount_codes (code);

create trigger discount_codes_set_updated_at
  before update on public.discount_codes
  for each row execute function public.set_updated_at();

alter table public.discount_codes enable row level security;

create policy "discount_codes: admin read"
  on public.discount_codes for select
  to authenticated
  using ((select public.is_admin()));

create policy "discount_codes: admin insert"
  on public.discount_codes for insert
  to authenticated
  with check ((select public.is_admin()));

create policy "discount_codes: admin update"
  on public.discount_codes for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "discount_codes: admin delete"
  on public.discount_codes for delete
  to authenticated
  using ((select public.is_admin()));

revoke all on table public.discount_codes from anon;

-- Newsletter subscribers (double opt-in) ---------------------------------------------
create table public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  locale text not null default 'de',
  confirmed_at timestamptz,
  source text,
  confirm_token_hash text,
  unsubscribed_at timestamptz,
  created_at timestamptz not null default now()
);

create unique index newsletter_subscribers_email_idx on public.newsletter_subscribers (lower(email));

alter table public.newsletter_subscribers enable row level security;

-- Sign-ups go through a rate-limited route handler using the service role.
create policy "newsletter_subscribers: admin read"
  on public.newsletter_subscribers for select
  to authenticated
  using ((select public.is_admin()));

create policy "newsletter_subscribers: admin delete"
  on public.newsletter_subscribers for delete
  to authenticated
  using ((select public.is_admin()));

revoke all on table public.newsletter_subscribers from anon;
revoke insert, update, truncate on table public.newsletter_subscribers from authenticated;

-- Audit log ------------------------------------------------------------------------
create table public.audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  entity text not null,
  entity_id text,
  diff jsonb,
  created_at timestamptz not null default now()
);

create index audit_log_created_idx on public.audit_log (created_at desc);
create index audit_log_entity_idx on public.audit_log (entity, entity_id);
create index audit_log_actor_idx on public.audit_log (actor_id);

alter table public.audit_log enable row level security;

create policy "audit_log: admin read"
  on public.audit_log for select
  to authenticated
  using ((select public.is_admin()));

create policy "audit_log: admin insert own"
  on public.audit_log for insert
  to authenticated
  with check ((select public.is_admin()) and actor_id = (select auth.uid()));

-- Append-only: nobody but the service role may change or delete entries.
revoke all on table public.audit_log from anon;
revoke update, delete, truncate on table public.audit_log from authenticated;

-- Rate limiting (fixed window, used by checkout and newsletter endpoints) -----------
create table public.rate_limits (
  key text not null,
  window_start timestamptz not null,
  count integer not null default 0,
  primary key (key, window_start)
);

alter table public.rate_limits enable row level security;
revoke all on table public.rate_limits from anon, authenticated;

-- Returns true when the call is allowed, false when the limit is reached.
create or replace function public.check_rate_limit(p_key text, p_limit integer, p_window_seconds integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_window timestamptz := to_timestamp(
    floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds
  );
  v_count integer;
begin
  insert into public.rate_limits as r (key, window_start, count)
  values (p_key, v_window, 1)
  on conflict (key, window_start) do update set count = r.count + 1
  returning count into v_count;

  -- Opportunistic cleanup of old windows.
  if random() < 0.01 then
    delete from public.rate_limits where window_start < now() - interval '1 day';
  end if;

  return v_count <= p_limit;
end;
$$;

revoke all on function public.check_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.check_rate_limit(text, integer, integer) to service_role;
