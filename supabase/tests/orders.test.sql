-- pgTAP tests for order creation from Stripe Checkout. Run with: pnpm db:test
begin;
create extension if not exists pgtap with schema extensions;

select plan(14);

-- Fixtures: a self-fulfilled variant with stock 3 and a print-on-demand variant ------------
insert into public.products (id, slug, title, status)
values ('40000000-0000-4000-8000-000000000001', 'test-produkt', '{"de": "Test"}', 'active');
insert into public.product_variants (id, product_id, sku, name, price_cents, stock, fulfillment_provider) values
  ('40000000-0000-4000-8000-0000000000a1', '40000000-0000-4000-8000-000000000001', 'T-SELF', '{"de": "Self"}', 1000, 3, 'self'),
  ('40000000-0000-4000-8000-0000000000a2', '40000000-0000-4000-8000-000000000001', 'T-POD', '{"de": "POD"}', 2000, null, 'gelato');

create temporary table t_items as select $j$[
  {"product_id": "40000000-0000-4000-8000-000000000001", "variant_id": "40000000-0000-4000-8000-0000000000a1",
   "title_snapshot": {"de": "Test"}, "variant_snapshot": {"sku": "T-SELF"}, "unit_price_cents": 1000, "quantity": 2,
   "personalization": null, "fulfillment_provider": "self"},
  {"product_id": "40000000-0000-4000-8000-000000000001", "variant_id": "40000000-0000-4000-8000-0000000000a2",
   "title_snapshot": {"de": "Test"}, "variant_snapshot": {"sku": "T-POD"}, "unit_price_cents": 2000, "quantity": 1,
   "personalization": {"name_latin": "Amira"}, "fulfillment_provider": "gelato"}
]$j$::jsonb as items;
grant select on t_items to anon, authenticated, service_role;

create temporary table t_order as select jsonb_build_object(
  'email', 'kunde@example.com', 'subtotal_cents', 4000, 'shipping_cents', 0, 'tax_cents', 639, 'total_cents', 4000
) as base;
grant select on t_order to anon, authenticated, service_role;

-- Not callable by visitors -----------------------------------------------------------------
set local role anon;
select throws_ok(
  $q$select * from public.create_order_from_checkout(
    (select base || '{"stripe_checkout_session_id": "cs_x"}' from t_order), (select items from t_items))$q$,
  '42501', null, 'anon cannot create orders'
);
select throws_ok($q$select public.mark_order_paid(gen_random_uuid())$q$, '42501', null, 'anon cannot mark orders paid');
reset role;
set local role authenticated;
select throws_ok(
  $q$select * from public.create_order_from_checkout(
    (select base || '{"stripe_checkout_session_id": "cs_x"}' from t_order), (select items from t_items))$q$,
  '42501', null, 'signed-in users cannot create orders'
);
reset role;

-- Service role (webhook) -------------------------------------------------------------------
set local role service_role;

select is(
  (select created from public.create_order_from_checkout(
    (select base || '{"stripe_checkout_session_id": "cs_test_1"}' from t_order), (select items from t_items))),
  true, 'first call creates the order'
);
select is(
  (select created from public.create_order_from_checkout(
    (select base || '{"stripe_checkout_session_id": "cs_test_1"}' from t_order), (select items from t_items))),
  false, 'second call with the same session is a no-op'
);
select is((select count(*)::int from public.orders where stripe_checkout_session_id = 'cs_test_1'), 1, 'exactly one order');
select is(
  (select count(*)::int from public.order_items i join public.orders o on o.id = i.order_id
   where o.stripe_checkout_session_id = 'cs_test_1'),
  2, 'items are created once'
);
select matches(
  (select order_number from public.orders where stripe_checkout_session_id = 'cs_test_1'),
  '^HH-\d{4}-\d{5}$', 'order number has the HH-YYYY-NNNNN format'
);
select is((select status from public.orders where stripe_checkout_session_id = 'cs_test_1'), 'pending', 'new orders are pending');

select is(
  public.mark_order_paid((select id from public.orders where stripe_checkout_session_id = 'cs_test_1'), 'pi_1'),
  true, 'pending order is marked paid'
);
select is((select stock from public.product_variants where sku = 'T-SELF'), 1, 'self-fulfilled stock is decremented (3 - 2)');
select is(
  public.mark_order_paid((select id from public.orders where stripe_checkout_session_id = 'cs_test_1')),
  false, 'marking paid twice does nothing'
);
select is((select stock from public.product_variants where sku = 'T-SELF'), 1, 'stock is decremented only once');

-- Overselling: 2 more ordered while only 1 is left ---------------------------------------------
select public.mark_order_paid(
  (select order_id from public.create_order_from_checkout(
    (select base || '{"stripe_checkout_session_id": "cs_test_2"}' from t_order), (select items from t_items)))
);
select ok(
  (select has_stock_conflict and (select stock from public.product_variants where sku = 'T-SELF') = 0
   from public.orders where stripe_checkout_session_id = 'cs_test_2'),
  'oversold order is flagged and stock stops at 0'
);

reset role;
select * from finish();
rollback;
