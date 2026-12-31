begin;
select plan(21);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'cliente@test.local'),
  ('00000000-0000-0000-0000-0000000000b2', 'preferencial@test.local'),
  ('00000000-0000-0000-0000-0000000000c3', 'admin@test.local'),
  ('00000000-0000-0000-0000-0000000000d4', 'otra@test.local');

update public.profiles set role = 'preferential' where id = '00000000-0000-0000-0000-0000000000b2';
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-0000000000c3';

-- x1, x2: unique pieces. n1: new piece with 3 units. e1: early access for preferential customers only.
insert into public.items (id, title, category_id, condition, price, quantity, status, public_from, preferential_from)
select v.id::uuid, v.title, (select id from public.categories where slug = 'mujer'),
       'used', v.price, v.qty, 'available', v.pub, v.pref
from (values
  ('20000000-0000-0000-0000-000000000001', 'Pieza uno',  1000, 1, now() - interval '1 day',  null::timestamptz),
  ('20000000-0000-0000-0000-000000000002', 'Pieza dos',  2500, 1, now() - interval '1 day',  null),
  ('20000000-0000-0000-0000-000000000003', 'Pieza tres',  100, 3, now() - interval '1 day',  null),
  ('20000000-0000-0000-0000-000000000004', 'Anticipada', 800, 1, now() + interval '2 days', now() - interval '1 hour')
) as v(id, title, price, qty, pub, pref);

-- Customer places an order for x1 (pickup)
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select set_config('app.o1', public.place_order(
  '[{"item_id":"20000000-0000-0000-0000-000000000001","quantity":1}]'::jsonb,
  'pickup'::public.delivery_method, null::public.shipping_zone, null, 'Ana Pérez', '8095550101', null, null)::text, true);
select is((select total from public.orders where id = current_setting('app.o1')::uuid), 1000.00::numeric,
  'order total is computed by the server');

reset role;
select is((select status::text || quantity from public.items where id = '20000000-0000-0000-0000-000000000001'),
  'reserved0', 'placing the order reserves the unique piece');

-- Another customer cannot take the reserved piece and cannot see the order
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000d4","role":"authenticated"}', true);
select throws_ok(
  $$ select public.place_order('[{"item_id":"20000000-0000-0000-0000-000000000001","quantity":1}]'::jsonb,
       'pickup'::public.delivery_method, null::public.shipping_zone, null, 'Otra', '8095550102', null, null) $$,
  'P0001', 'item_unavailable', 'a reserved piece cannot be ordered again');
select is((select count(*)::int from public.orders), 0, 'another customer sees no orders of others');

-- Owner: sees own order, cannot write directly, cannot use staff functions
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select is((select count(*)::int from public.orders), 1, 'customer sees their own order');
select throws_ok(
  $$ insert into public.orders (customer_id, delivery_method, recipient_name, recipient_phone, subtotal, total, expires_at)
     values ('00000000-0000-0000-0000-0000000000a1', 'pickup', 'Ana', '8095550101', 1, 1, now()) $$,
  '42501', null, 'customers cannot insert orders directly');
select throws_ok(
  $$ select public.staff_set_order_status(current_setting('app.o1')::uuid, 'paid') $$,
  '42501', null, 'customers cannot use staff functions');

-- Cancelling releases the piece
select lives_ok($$ select public.cancel_my_order(current_setting('app.o1')::uuid) $$, 'customer can cancel an unpaid order');
reset role;
select is((select status::text || quantity from public.items where id = '20000000-0000-0000-0000-000000000001'),
  'available1', 'cancelling puts the piece back on sale');

-- Preferential customer: 5% discount + nearby shipping (RD$ 100)
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b2","role":"authenticated"}', true);
select set_config('app.o2', public.place_order(
  '[{"item_id":"20000000-0000-0000-0000-000000000002","quantity":1}]'::jsonb,
  'shipping'::public.delivery_method, 'nearby'::public.shipping_zone, 'Domex', 'Berta Díaz', '8095550103', 'Calle 1, Nagua', null)::text, true);
select is((select total from public.orders where id = current_setting('app.o2')::uuid), 2475.00::numeric,
  'preferential order: 2500 - 5% + 100 shipping');

-- Early-access piece: only preferential customers can order it
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select throws_ok(
  $$ select public.place_order('[{"item_id":"20000000-0000-0000-0000-000000000004","quantity":1}]'::jsonb,
       'pickup'::public.delivery_method, null::public.shipping_zone, null, 'Ana Pérez', '8095550101', null, null) $$,
  'P0001', 'item_unavailable', 'regular customers cannot order an early-access piece');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b2","role":"authenticated"}', true);
select lives_ok(
  $$ select public.place_order('[{"item_id":"20000000-0000-0000-0000-000000000004","quantity":1}]'::jsonb,
       'pickup'::public.delivery_method, null::public.shipping_zone, null, 'Berta Díaz', '8095550103', null, null) $$,
  'preferential customers can order an early-access piece');

-- Expiry returns units to the shelf
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select set_config('app.o4', public.place_order(
  '[{"item_id":"20000000-0000-0000-0000-000000000003","quantity":2}]'::jsonb,
  'pickup'::public.delivery_method, null::public.shipping_zone, null, 'Ana Pérez', '8095550101', null, null)::text, true);
reset role;
update public.orders set expires_at = now() - interval '1 hour' where id = current_setting('app.o4')::uuid;
select is(public.expire_overdue_orders(), 1, 'one overdue order expires');
select is((select status::text || quantity from public.items where id = '20000000-0000-0000-0000-000000000003'),
  'available3', 'expired order returns its units');

-- Payment flow: proof -> review -> paid -> piece sold
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select set_config('app.o5', public.place_order(
  '[{"item_id":"20000000-0000-0000-0000-000000000001","quantity":1}]'::jsonb,
  'pickup'::public.delivery_method, null::public.shipping_zone, null, 'Ana Pérez', '8095550101', null, null)::text, true);
select lives_ok(
  $$ select public.submit_payment_proof(current_setting('app.o5')::uuid, current_setting('app.o5') || '/proof.jpg') $$,
  'customer registers a payment proof');
select is((select status::text from public.orders where id = current_setting('app.o5')::uuid),
  'payment_review', 'the order goes to review');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c3","role":"authenticated"}', true);
select lives_ok($$ select public.staff_set_order_status(current_setting('app.o5')::uuid, 'paid') $$,
  'admin confirms the payment');
reset role;
select is((select status::text from public.items where id = '20000000-0000-0000-0000-000000000001'),
  'sold', 'a paid unique piece is marked as sold');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c3","role":"authenticated"}', true);
select throws_ok($$ select public.staff_set_order_status(current_setting('app.o5')::uuid, 'pending_payment') $$,
  'P0001', 'invalid_transition', 'a paid order cannot go back to pending');

-- Settings visibility: the bank details are hidden from visitors
reset role;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;
select is((select count(*)::int from public.store_settings), 7, 'visitors see only public settings');
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select is((select count(*)::int from public.store_settings), 8, 'signed-in customers also see the payment details');

select * from finish();
rollback;
