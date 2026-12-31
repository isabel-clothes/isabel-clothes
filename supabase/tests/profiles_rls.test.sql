begin;
select plan(5);

-- Two customers and one admin
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000a1', 'a@test.local', '{"full_name":"Ana"}'),
  ('00000000-0000-0000-0000-0000000000b2', 'b@test.local', '{"full_name":"Berta"}'),
  ('00000000-0000-0000-0000-0000000000c3', 'admin@test.local', '{"full_name":"Admin"}');

update public.profiles set role = 'admin'
  where id = '00000000-0000-0000-0000-0000000000c3';

select is((select count(*)::int from public.profiles), 3, 'trigger created 3 profiles');

-- Customer A
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);

select is((select count(*)::int from public.profiles), 1, 'customer sees only own profile');

select throws_ok(
  $$ update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-0000000000a1' $$,
  '42501', null, 'customer cannot change own role');

select lives_ok(
  $$ update public.profiles set full_name = 'Ana M.' where id = '00000000-0000-0000-0000-0000000000a1' $$,
  'customer can edit own name');

-- Admin
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-0000000000c3","role":"authenticated"}', true);

select is((select count(*)::int from public.profiles), 3, 'admin sees all profiles');

select * from finish();
rollback;
