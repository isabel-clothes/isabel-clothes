begin;
select plan(16);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'cliente@test.local'),
  ('00000000-0000-0000-0000-0000000000d4', 'otra@test.local'),
  ('00000000-0000-0000-0000-0000000000c3', 'admin@test.local'),
  ('00000000-0000-0000-0000-0000000000f7', 'tercera@test.local');
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-0000000000c3';

-- a1: paid purchase of 3500. d4: paid 1000 and an unpaid 5000. f7: paid 4000.
insert into public.orders (customer_id, status, delivery_method, recipient_name, recipient_phone, subtotal, total, expires_at)
values
  ('00000000-0000-0000-0000-0000000000a1', 'paid', 'pickup', 'Ana', '8095550101', 3500, 3500, now() + interval '1 day'),
  ('00000000-0000-0000-0000-0000000000d4', 'paid', 'pickup', 'Otra', '8095550102', 1000, 1000, now() + interval '1 day'),
  ('00000000-0000-0000-0000-0000000000d4', 'pending_payment', 'pickup', 'Otra', '8095550102', 5000, 5000, now() + interval '1 day'),
  ('00000000-0000-0000-0000-0000000000f7', 'paid', 'pickup', 'Tercera', '8095550103', 4000, 4000, now() + interval '1 day');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select is((public.affiliation_eligibility() ->> 'eligible'), 'true', 'a paid purchase over the threshold makes the customer eligible');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000d4","role":"authenticated"}', true);
select is((public.affiliation_eligibility() ->> 'eligible'), 'false', 'small or unpaid purchases do not count');
select throws_ok($$ select public.request_affiliation() $$, 'P0001', 'not_eligible', 'a non-eligible customer cannot request');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select lives_ok($$ select set_config('app.req1', public.request_affiliation()::text, true) $$, 'an eligible customer can request');
select throws_ok($$ select public.request_affiliation() $$, 'P0001', 'already_pending', 'only one open request at a time');
select throws_ok($$ select public.staff_decide_affiliation(current_setting('app.req1')::uuid, true) $$, '42501', null, 'customers cannot decide');
select is((select count(*)::int from public.affiliation_requests), 1, 'the customer sees their own request');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000d4","role":"authenticated"}', true);
select is((select count(*)::int from public.affiliation_requests), 0, 'other customers do not see it');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c3","role":"authenticated"}', true);
select is((select count(*)::int from public.affiliation_requests where status = 'pending'), 1, 'the administrator sees pending requests');
select lives_ok($$ select public.staff_decide_affiliation(current_setting('app.req1')::uuid, true) $$, 'the administrator approves');
select throws_ok($$ select public.staff_decide_affiliation(current_setting('app.req1')::uuid, true) $$, 'P0001', 'request_not_pending', 'a decided request cannot be decided again');

reset role;
select is((select role::text from public.profiles where id = '00000000-0000-0000-0000-0000000000a1'), 'preferential', 'approval makes the customer preferential');

-- Rejection needs a reason and leaves the role alone; the customer may ask again later.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000f7","role":"authenticated"}', true);
select set_config('app.req2', public.request_affiliation()::text, true);
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c3","role":"authenticated"}', true);
select throws_ok($$ select public.staff_decide_affiliation(current_setting('app.req2')::uuid, false, '') $$, 'P0001', 'note_required', 'rejecting requires a reason');
select lives_ok($$ select public.staff_decide_affiliation(current_setting('app.req2')::uuid, false, 'Faltan datos de contacto') $$, 'the administrator rejects with a reason');
reset role;
select is((select role::text from public.profiles where id = '00000000-0000-0000-0000-0000000000f7'), 'customer', 'rejection keeps the customer role');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000f7","role":"authenticated"}', true);
select lives_ok($$ select public.request_affiliation() $$, 'after a rejection the customer can request again');

select * from finish();
rollback;
