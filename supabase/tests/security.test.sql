begin;
select plan(7);

-- Every table in the public schema has row level security.
select is(
  (select coalesce(array_agg(tablename::text order by tablename), '{}')
   from pg_tables where schemaname = 'public' and not rowsecurity),
  '{}'::text[],
  'every public table has RLS enabled');

-- The only SECURITY DEFINER functions a visitor may run.
select is(
  (select coalesce(array_agg(p.proname::text order by p.proname), '{}')
   from pg_proc p
   join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and p.prosecdef and has_function_privilege('anon', p.oid, 'execute')),
  array['current_role', 'expire_overdue_orders', 'is_preferential', 'is_staff', 'item_offer'],
  'visitors can run only the read-only helper functions');

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'cliente@test.local'),
  ('00000000-0000-0000-0000-0000000000b2', 'otra@test.local'),
  ('00000000-0000-0000-0000-0000000000c3', 'admin@test.local');

update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-0000000000c3';

insert into public.items (id, title, category_id, condition, price, quantity, status, public_from)
select ('60000000-0000-0000-0000-00000000000' || g)::uuid, 'Pieza ' || g,
       (select id from public.categories where slug = 'mujer'), 'used', 100, 1, 'available', now() - interval '1 day'
from generate_series(1, 7) g;

-- A customer can hold up to 5 open orders, not more.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select lives_ok($$
  select public.place_order(
    format('[{"item_id":"60000000-0000-0000-0000-00000000000%s","quantity":1}]', g)::jsonb,
    'pickup'::public.delivery_method, null::public.shipping_zone, null, 'Ana Pérez', '8095550101', null, null)
  from generate_series(1, 5) g
$$, 'a customer can open five orders');

select throws_ok(
  $$ select public.place_order('[{"item_id":"60000000-0000-0000-0000-000000000006","quantity":1}]'::jsonb,
       'pickup'::public.delivery_method, null::public.shipping_zone, null, 'Ana Pérez', '8095550101', null, null) $$,
  'P0001', 'too_many_open_orders', 'a sixth open order is refused');

-- The cap is per customer and frees up when an order is cancelled.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b2","role":"authenticated"}', true);
select lives_ok(
  $$ select public.place_order('[{"item_id":"60000000-0000-0000-0000-000000000006","quantity":1}]'::jsonb,
       'pickup'::public.delivery_method, null::public.shipping_zone, null, 'Bea', '8095550102', null, null) $$,
  'another customer is not affected by the cap');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select public.cancel_my_order((select id from public.orders where customer_id = '00000000-0000-0000-0000-0000000000a1' limit 1));
select lives_ok(
  $$ select public.place_order('[{"item_id":"60000000-0000-0000-0000-000000000007","quantity":1}]'::jsonb,
       'pickup'::public.delivery_method, null::public.shipping_zone, null, 'Ana Pérez', '8095550101', null, null) $$,
  'cancelling an order frees a slot');

-- Store staff do not buy
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c3","role":"authenticated"}', true);
select throws_ok(
  $$ select public.place_order('[{"item_id":"60000000-0000-0000-0000-000000000007","quantity":1}]'::jsonb,
       'pickup'::public.delivery_method, null::public.shipping_zone, null, 'Admin', '8095550103', null, null) $$,
  'P0001', 'staff_cannot_order', 'the administrator cannot place orders');

select * from finish();
rollback;
