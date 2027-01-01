begin;
select plan(19);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'cliente@test.local'),
  ('00000000-0000-0000-0000-0000000000b2', 'preferencial@test.local'),
  ('00000000-0000-0000-0000-0000000000c3', 'admin@test.local'),
  ('00000000-0000-0000-0000-0000000000d4', 'otra@test.local');

update public.profiles set role = 'preferential' where id = '00000000-0000-0000-0000-0000000000b2';
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-0000000000c3';

-- p1: has a 20 % offer running. p2: its only offer already ended. p3: no offer.
insert into public.items (id, title, category_id, condition, price, quantity, status, public_from)
select v.id::uuid, v.title, (select id from public.categories where slug = 'mujer'),
       'used', 1000, 10, 'available', now() - interval '1 day'
from (values
  ('30000000-0000-0000-0000-000000000001', 'Con oferta'),
  ('30000000-0000-0000-0000-000000000002', 'Oferta vencida'),
  ('30000000-0000-0000-0000-000000000003', 'Sin oferta')
) as v(id, title);

insert into public.offers (id, name, discount_pct, starts_at, ends_at, is_active) values
  ('40000000-0000-0000-0000-000000000001', 'Oferta de temporada', 20, now() - interval '1 day', now() + interval '5 days', true),
  ('40000000-0000-0000-0000-000000000002', 'Oferta vencida', 50, now() - interval '10 days', now() - interval '1 day', true),
  ('40000000-0000-0000-0000-000000000003', 'Oferta apagada', 40, now() - interval '1 day', now() + interval '5 days', false);

insert into public.offer_items (offer_id, item_id) values
  ('40000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000001'),
  ('40000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000000002'),
  ('40000000-0000-0000-0000-000000000003', '30000000-0000-0000-0000-000000000003');

insert into public.coupons (id, code, kind, value, min_subtotal, max_uses, one_per_customer) values
  ('50000000-0000-0000-0000-000000000001', 'TREINTA', 'percent', 30, 0, null, true),
  ('50000000-0000-0000-0000-000000000002', 'PEQUE', 'percent', 10, 0, null, true),
  ('50000000-0000-0000-0000-000000000003', 'FIJO500', 'fixed', 500, 5000, null, true),
  ('50000000-0000-0000-0000-000000000004', 'UNICO', 'fixed', 100, 0, 1, false);

-- Visitor: only the offer running now, and nothing of coupons
set local role anon;
select is((select count(*)::int from public.offers), 1, 'visitor sees only the offer that is running now');
select is((select count(*)::int from public.offer_items), 1, 'visitor sees the lines of that offer only');
select throws_ok($$ select * from public.coupons $$, '42501', null, 'visitor cannot read coupons');

-- Customer: no coupons, no writes
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select is((select count(*)::int from public.coupons), 0, 'customer sees no coupon codes');
select throws_ok(
  $$ insert into public.offers (name, discount_pct, starts_at, ends_at)
     values ('Intento', 10, now(), now() + interval '1 day') $$,
  '42501', null, 'customer cannot create offers');

-- Offer wins for a plain customer: 20 % of 1000
select set_config('app.o1', public.place_order(
  '[{"item_id":"30000000-0000-0000-0000-000000000001","quantity":1}]'::jsonb,
  'pickup'::public.delivery_method, null::public.shipping_zone, null, 'Ana Pérez', '8095550101', null, null)::text, true);
select is((select discount_kind || ':' || discount_amount || ':' || total from public.orders where id = current_setting('app.o1')::uuid),
  'offer:200.00:800.00', 'an offer is applied on the server');

-- Expired offer gives nothing
select set_config('app.o2', public.place_order(
  '[{"item_id":"30000000-0000-0000-0000-000000000002","quantity":1}]'::jsonb,
  'pickup'::public.delivery_method, null::public.shipping_zone, null, 'Ana Pérez', '8095550101', null, null)::text, true);
select is((select coalesce(discount_kind, 'none') || ':' || total from public.orders where id = current_setting('app.o2')::uuid),
  'none:1000.00', 'an expired offer gives no discount');

-- Coupon: 30 % of 1000, and it is recorded
select set_config('app.o3', public.place_order(
  '[{"item_id":"30000000-0000-0000-0000-000000000003","quantity":1}]'::jsonb,
  'pickup'::public.delivery_method, null::public.shipping_zone, null, 'Ana Pérez', '8095550101', null, null, ' treinta ')::text, true);
select is((select discount_kind || ':' || discount_label || ':' || total from public.orders where id = current_setting('app.o3')::uuid),
  'coupon:TREINTA:700.00', 'a coupon is applied, trimmed and case-insensitive');
select is((select count(*)::int from public.coupon_redemptions where order_id = current_setting('app.o3')::uuid),
  0, 'customer cannot read redemptions');

-- One use per customer
select throws_ok(
  $$ select public.place_order('[{"item_id":"30000000-0000-0000-0000-000000000003","quantity":1}]'::jsonb,
       'pickup'::public.delivery_method, null::public.shipping_zone, null, 'Ana', '8095550101', null, null, 'TREINTA') $$,
  'P0001', 'invalid_coupon', 'a coupon cannot be used twice by the same customer');

-- Cancelling the order frees the use
select public.cancel_my_order(current_setting('app.o3')::uuid);
select lives_ok(
  $$ select public.place_order('[{"item_id":"30000000-0000-0000-0000-000000000003","quantity":1}]'::jsonb,
       'pickup'::public.delivery_method, null::public.shipping_zone, null, 'Ana', '8095550101', null, null, 'TREINTA') $$,
  'cancelling an order frees the coupon use');

-- Unknown code and minimum subtotal
select throws_ok(
  $$ select public.place_order('[{"item_id":"30000000-0000-0000-0000-000000000003","quantity":1}]'::jsonb,
       'pickup'::public.delivery_method, null::public.shipping_zone, null, 'Ana', '8095550101', null, null, 'NOEXISTE') $$,
  'P0001', 'invalid_coupon', 'an unknown code is rejected');
select throws_ok(
  $$ select public.place_order('[{"item_id":"30000000-0000-0000-0000-000000000003","quantity":1}]'::jsonb,
       'pickup'::public.delivery_method, null::public.shipping_zone, null, 'Ana', '8095550101', null, null, 'FIJO500') $$,
  'P0001', 'invalid_coupon', 'the minimum subtotal of a coupon is enforced');

-- Only the best discount applies (no stacking): preferential 5 % < offer 20 %
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b2","role":"authenticated"}', true);
select set_config('app.o4', public.place_order(
  '[{"item_id":"30000000-0000-0000-0000-000000000001","quantity":1}]'::jsonb,
  'pickup'::public.delivery_method, null::public.shipping_zone, null, 'Bea', '8095550102', null, null, 'PEQUE')::text, true);
select is((select discount_kind || ':' || total from public.orders where id = current_setting('app.o4')::uuid),
  'offer:800.00', 'the best of preferential, offer and coupon applies, never a sum');

-- Preferential wins when it is the best
select set_config('app.o5', public.place_order(
  '[{"item_id":"30000000-0000-0000-0000-000000000003","quantity":1}]'::jsonb,
  'pickup'::public.delivery_method, null::public.shipping_zone, null, 'Bea', '8095550102', null, null)::text, true);
select is((select discount_kind || ':' || discount_pct || ':' || total from public.orders where id = current_setting('app.o5')::uuid),
  'preferential:5.00:950.00', 'the preferential discount applies when it is the best');

-- The quote matches what the order will get
select is((select o_kind || ':' || o_discount from public.quote_order(
  '[{"item_id":"30000000-0000-0000-0000-000000000001","quantity":1}]'::jsonb, 'TREINTA')),
  'coupon:300.00', 'quote_order previews the best discount');

-- Coupon with a use limit: the second customer cannot use it
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000d4","role":"authenticated"}', true);
select set_config('app.o6', public.place_order(
  '[{"item_id":"30000000-0000-0000-0000-000000000003","quantity":1}]'::jsonb,
  'pickup'::public.delivery_method, null::public.shipping_zone, null, 'Dani', '8095550103', null, null, 'UNICO')::text, true);
select throws_ok(
  $$ select public.place_order('[{"item_id":"30000000-0000-0000-0000-000000000003","quantity":1}]'::jsonb,
       'pickup'::public.delivery_method, null::public.shipping_zone, null, 'Eva', '8095550104', null, null, 'UNICO') $$,
  'P0001', 'invalid_coupon', 'a coupon with a use limit stops at its limit');

-- Admin manages offers and coupons
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c3","role":"authenticated"}', true);
select is((select count(*)::int from public.coupons), 4, 'admin sees every coupon');
select lives_ok(
  $$ insert into public.coupons (code, kind, value) values ('BIENVENIDA', 'percent', 10) $$,
  'admin can create coupons');

select * from finish();
rollback;
