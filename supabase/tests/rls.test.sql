-- pgTAP tests for row level security. Run with: pnpm db:test
begin;
create extension if not exists pgtap with schema extensions;

select plan(24);

-- Fixtures: one customer, one admin, one draft product -------------------------------
insert into auth.users (id, email, instance_id, aud, role) values
  ('aaaaaaaa-0000-4000-8000-000000000001', 'kunde@example.com', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated'),
  ('aaaaaaaa-0000-4000-8000-000000000002', 'admin@example.com', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated');
update public.profiles set role = 'admin' where id = 'aaaaaaaa-0000-4000-8000-000000000002';

insert into public.products (id, slug, title, status)
values ('30000000-0000-4000-8000-000000000001', 'entwurf', '{"de": "Entwurf"}', 'draft');
insert into public.product_variants (product_id, sku, name, price_cents)
values ('30000000-0000-4000-8000-000000000001', 'TEST-DRAFT', '{"de": "Standard"}', 100);
insert into public.products (id, slug, title, status, visible_from)
values ('30000000-0000-4000-8000-000000000002', 'zukunft', '{"de": "Zukunft"}', 'active', current_date + 30);

select ok(
  (select count(*) from public.profiles where email in ('kunde@example.com', 'admin@example.com')) = 2,
  'profiles are created for new auth users'
);

-- Anonymous visitor ---------------------------------------------------------------
set local role anon;

select is((select count(*)::int from public.products where slug = 'entwurf'), 0, 'anon cannot see draft products');
select is((select count(*)::int from public.products where slug = 'zukunft'), 0, 'anon cannot see products before visible_from');
select ok((select count(*) from public.products) >= 5, 'anon sees active seed products');
select is((select count(*)::int from public.product_variants where sku = 'TEST-DRAFT'), 0, 'anon cannot see variants of draft products');
select is((select shop_name from public.public_settings), 'Hilal & Heim', 'anon reads public_settings');
select throws_ok('select order_email_bcc from public.settings', '42501', null, 'anon cannot read internal settings columns');
select throws_ok('select count(*) from public.orders', '42501', null, 'anon cannot read orders');
select throws_ok('select count(*) from public.checkout_snapshots', '42501', null, 'anon cannot read checkout snapshots');
select throws_ok('select count(*) from public.newsletter_subscribers', '42501', null, 'anon cannot read newsletter subscribers');
select throws_ok($$insert into public.categories (slug, name) values ('x', '{"de": "x"}')$$, '42501', null, 'anon cannot write categories');
select throws_ok('select public.next_order_number()', '42501', null, 'anon cannot create order numbers');
select throws_ok($$select public.check_rate_limit('k', 1, 60)$$, '42501', null, 'anon cannot call the rate limiter');

-- Customer -------------------------------------------------------------------------
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub": "aaaaaaaa-0000-4000-8000-000000000001", "role": "authenticated"}';

select is(public.is_admin(), false, 'customer is not admin');
select is((select count(*)::int from public.profiles), 1, 'customer sees only own profile');
update public.profiles set role = 'admin' where id = 'aaaaaaaa-0000-4000-8000-000000000001';
select is((select role from public.profiles where id = 'aaaaaaaa-0000-4000-8000-000000000001'), 'customer', 'customer cannot promote themselves');
select throws_ok($$insert into public.categories (slug, name) values ('x', '{"de": "x"}')$$, '42501', null, 'customer cannot write categories');
select is((select count(*)::int from public.orders), 0, 'customer cannot read orders');
select is((select count(*)::int from public.products where slug = 'entwurf'), 0, 'customer cannot see draft products');

-- Admin ----------------------------------------------------------------------------
set local request.jwt.claims = '{"sub": "aaaaaaaa-0000-4000-8000-000000000002", "role": "authenticated"}';

select is(public.is_admin(), true, 'admin is admin');
select is((select count(*)::int from public.products where slug = 'entwurf'), 1, 'admin sees draft products');
select lives_ok($$insert into public.categories (slug, name) values ('admin-test', '{"de": "Test"}')$$, 'admin can create categories');
select lives_ok($$update public.settings set maintenance_mode = false where id = 1$$, 'admin can update settings');
select throws_ok(
  $$insert into public.audit_log (actor_id, action, entity) values ('aaaaaaaa-0000-4000-8000-000000000001', 'x', 'y')$$,
  '42501', null, 'admin cannot write audit entries for another actor'
);

select * from finish();
rollback;
