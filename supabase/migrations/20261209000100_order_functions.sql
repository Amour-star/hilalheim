-- =============================================================================
-- Order creation from Stripe Checkout (called only by the webhook, service role)
-- =============================================================================

-- Creates the order and its items in one transaction. Idempotent: a second call with the
-- same Stripe Checkout Session id returns the existing order and creates nothing.
create or replace function public.create_order_from_checkout(p_order jsonb, p_items jsonb)
returns table (order_id uuid, created boolean)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order_id uuid;
begin
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'order needs at least one item';
  end if;

  insert into public.orders (
    stripe_checkout_session_id, stripe_payment_intent_id, stripe_invoice_id, checkout_snapshot_id,
    status, email, customer_name, phone, shipping_address, billing_address,
    subtotal_cents, shipping_cents, discount_cents, tax_cents, total_cents, currency, locale,
    vat_mode, vat_rate, terms_accepted_at, withdrawal_waiver_accepted_at
  )
  values (
    p_order ->> 'stripe_checkout_session_id',
    p_order ->> 'stripe_payment_intent_id',
    p_order ->> 'stripe_invoice_id',
    (p_order ->> 'checkout_snapshot_id')::uuid,
    'pending',
    p_order ->> 'email',
    p_order ->> 'customer_name',
    p_order ->> 'phone',
    p_order -> 'shipping_address',
    p_order -> 'billing_address',
    (p_order ->> 'subtotal_cents')::integer,
    (p_order ->> 'shipping_cents')::integer,
    coalesce((p_order ->> 'discount_cents')::integer, 0),
    coalesce((p_order ->> 'tax_cents')::integer, 0),
    (p_order ->> 'total_cents')::integer,
    coalesce(p_order ->> 'currency', 'EUR'),
    coalesce(p_order ->> 'locale', 'de'),
    coalesce(p_order ->> 'vat_mode', 'regular'),
    coalesce((p_order ->> 'vat_rate')::numeric, 19),
    (p_order ->> 'terms_accepted_at')::timestamptz,
    (p_order ->> 'withdrawal_waiver_accepted_at')::timestamptz
  )
  on conflict (stripe_checkout_session_id) do nothing
  returning id into v_order_id;

  if v_order_id is null then
    select o.id into v_order_id
    from public.orders o
    where o.stripe_checkout_session_id = p_order ->> 'stripe_checkout_session_id';
    return query select v_order_id, false;
    return;
  end if;

  insert into public.order_items (
    order_id, product_id, variant_id, title_snapshot, variant_snapshot,
    unit_price_cents, quantity, personalization, fulfillment_provider
  )
  select
    v_order_id,
    -- Products/variants may have been deleted since checkout: keep the snapshot, drop the link.
    (select p.id from public.products p where p.id = (i ->> 'product_id')::uuid),
    (select v.id from public.product_variants v where v.id = (i ->> 'variant_id')::uuid),
    i -> 'title_snapshot',
    i -> 'variant_snapshot',
    (i ->> 'unit_price_cents')::integer,
    (i ->> 'quantity')::integer,
    nullif(i -> 'personalization', 'null'::jsonb),
    i ->> 'fulfillment_provider'
  from jsonb_array_elements(p_items) as i;

  update public.checkout_snapshots
  set consumed_at = now()
  where id = (p_order ->> 'checkout_snapshot_id')::uuid and consumed_at is null;

  return query select v_order_id, true;
end;
$$;

-- Marks a pending order as paid and takes self-fulfilled items out of stock.
-- Hosted checkout cannot reserve stock, so a sale beyond the stock sets stock to 0 and
-- flags the order (has_stock_conflict) for the admin. Returns false if the order was not pending.
create or replace function public.mark_order_paid(p_order_id uuid, p_payment_intent_id text default null)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_conflict boolean;
begin
  update public.orders
  set status = 'paid',
      paid_at = now(),
      stripe_payment_intent_id = coalesce(p_payment_intent_id, stripe_payment_intent_id)
  where id = p_order_id and status = 'pending';

  if not found then
    return false;
  end if;

  -- Lock the rows so concurrent webhooks cannot both sell the last item.
  perform 1 from public.product_variants v
  where v.id in (
    select i.variant_id from public.order_items i
    where i.order_id = p_order_id and i.fulfillment_provider = 'self'
  )
  for update;

  select exists (
    select 1
    from public.product_variants v
    join (
      select i.variant_id, sum(i.quantity) as quantity
      from public.order_items i
      where i.order_id = p_order_id and i.fulfillment_provider = 'self' and i.variant_id is not null
      group by i.variant_id
    ) s on s.variant_id = v.id
    where v.stock is not null and v.stock < s.quantity
  ) into v_conflict;

  update public.product_variants v
  set stock = greatest(v.stock - s.quantity, 0)
  from (
    select i.variant_id, sum(i.quantity)::integer as quantity
    from public.order_items i
    where i.order_id = p_order_id and i.fulfillment_provider = 'self' and i.variant_id is not null
    group by i.variant_id
  ) s
  where v.id = s.variant_id and v.stock is not null;

  if v_conflict then
    update public.orders set has_stock_conflict = true where id = p_order_id;
  end if;

  return true;
end;
$$;

revoke all on function public.create_order_from_checkout(jsonb, jsonb) from public, anon, authenticated;
revoke all on function public.mark_order_paid(uuid, text) from public, anon, authenticated;
grant execute on function public.create_order_from_checkout(jsonb, jsonb) to service_role;
grant execute on function public.mark_order_paid(uuid, text) to service_role;
