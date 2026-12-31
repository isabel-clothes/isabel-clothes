begin;
select plan(9);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'cliente@test.local'),
  ('00000000-0000-0000-0000-0000000000b2', 'preferencial@test.local'),
  ('00000000-0000-0000-0000-0000000000c3', 'admin@test.local');

update public.profiles set role = 'preferential' where id = '00000000-0000-0000-0000-0000000000b2';
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-0000000000c3';

-- i1 public, i2 draft, i3 early access, i4 not open yet, i5 reserved, i6 sold
insert into public.items (id, title, category_id, condition, price, status, public_from, preferential_from)
select v.id::uuid, v.title, (select id from public.categories where slug = 'mujer'),
       'used', 500, v.status::public.item_status, v.pub, v.pref
from (values
  ('10000000-0000-0000-0000-000000000001', 'Pública',    'available', now() - interval '1 day',  null::timestamptz),
  ('10000000-0000-0000-0000-000000000002', 'Borrador',   'draft',     now() - interval '1 day',  null),
  ('10000000-0000-0000-0000-000000000003', 'Anticipada', 'available', now() + interval '2 days', now() - interval '1 hour'),
  ('10000000-0000-0000-0000-000000000004', 'Futura',     'available', now() + interval '5 days', now() + interval '3 days'),
  ('10000000-0000-0000-0000-000000000005', 'Reservada',  'reserved',  now() - interval '1 day',  null),
  ('10000000-0000-0000-0000-000000000006', 'Vendida',    'sold',      now() - interval '1 day',  null)
) as v(id, title, status, pub, pref);

insert into public.item_images (item_id, path) values
  ('10000000-0000-0000-0000-000000000001', 'test/i1.jpg'),
  ('10000000-0000-0000-0000-000000000003', 'test/i3.jpg');

-- Visitor
set local role anon;
select is((select count(*)::int from public.items), 2, 'visitor sees public and reserved pieces only');
select is((select count(*)::int from public.item_images), 1, 'visitor sees images of visible pieces only');
select is((select count(*)::int from public.categories), 5, 'visitor sees the 5 categories');

-- Customer
reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select is((select count(*)::int from public.items), 2, 'customer sees public and reserved pieces only');
select throws_ok(
  $$ insert into public.items (title, category_id, condition, price)
     values ('Intento', (select id from public.categories limit 1), 'new', 100) $$,
  '42501', null, 'customer cannot create pieces');

-- Preferential customer
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-0000000000b2","role":"authenticated"}', true);
select is((select count(*)::int from public.items), 3, 'preferential also sees the early-access piece');
select is((select count(*)::int from public.item_images), 2, 'preferential sees the early-access image');

-- Admin
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-0000000000c3","role":"authenticated"}', true);
select is((select count(*)::int from public.items), 6, 'admin sees every piece');
select lives_ok(
  $$ update public.items set price = 600 where id = '10000000-0000-0000-0000-000000000001' $$,
  'admin can edit pieces');

select * from finish();
rollback;
