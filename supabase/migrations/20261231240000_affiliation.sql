-- Preferential affiliation: a customer with a paid purchase of at least `affiliation_threshold`
-- (pieces only, no shipping) can request it; the administrator approves or rejects.

create type public.affiliation_status as enum ('pending', 'approved', 'rejected');

create table public.affiliation_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  qualifying_order_id uuid references public.orders (id) on delete set null,
  status public.affiliation_status not null default 'pending',
  note text check (char_length(note) <= 300),
  requested_at timestamptz not null default now(),
  decided_at timestamptz,
  decided_by uuid references auth.users (id) on delete set null
);

-- One open request per person.
create unique index affiliation_one_pending_idx on public.affiliation_requests (user_id) where status = 'pending';
create index affiliation_status_idx on public.affiliation_requests (status, requested_at);

alter table public.affiliation_requests enable row level security;

create policy "affiliation_select_own_or_staff" on public.affiliation_requests
  for select to authenticated
  using (user_id = auth.uid() or public.is_staff());

-- Read only: changes go through the functions below.
grant select on public.affiliation_requests to authenticated;

-- How close the signed-in customer is: best paid purchase (pieces only) against the threshold.
create function public.affiliation_eligibility()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_threshold numeric := coalesce(public.setting_numeric('affiliation_threshold'), 3000);
  v_best numeric(12, 2) := 0;
begin
  if v_user is not null then
    select coalesce(max(subtotal), 0) into v_best
    from public.orders
    where customer_id = v_user and status in ('paid', 'shipped', 'delivered');
  end if;
  return jsonb_build_object('eligible', v_best >= v_threshold, 'best_subtotal', v_best, 'threshold', v_threshold);
end;
$$;
revoke all on function public.affiliation_eligibility() from public, anon;
grant execute on function public.affiliation_eligibility() to authenticated;

create function public.request_affiliation()
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_role public.app_role;
  v_threshold numeric := coalesce(public.setting_numeric('affiliation_threshold'), 3000);
  v_order uuid;
  v_request uuid;
begin
  if v_user is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  select role into v_role from public.profiles where id = v_user;
  if v_role is distinct from 'customer' then
    raise exception 'not_customer' using errcode = 'P0001';
  end if;

  select id into v_order
  from public.orders
  where customer_id = v_user and status in ('paid', 'shipped', 'delivered') and subtotal >= v_threshold
  order by subtotal desc, created_at desc
  limit 1;
  if v_order is null then
    raise exception 'not_eligible' using errcode = 'P0001';
  end if;

  if exists (select 1 from public.affiliation_requests where user_id = v_user and status = 'pending') then
    raise exception 'already_pending' using errcode = 'P0001';
  end if;

  insert into public.affiliation_requests (user_id, qualifying_order_id)
  values (v_user, v_order)
  returning id into v_request;
  return v_request;
end;
$$;
revoke all on function public.request_affiliation() from public, anon;
grant execute on function public.request_affiliation() to authenticated;

-- Only the administrator decides. Approving makes the customer preferential.
create function public.staff_decide_affiliation(p_request uuid, p_approve boolean, p_note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_request public.affiliation_requests;
begin
  if public.current_role() is distinct from 'admin' then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  select * into v_request from public.affiliation_requests where id = p_request for update;
  if not found or v_request.status <> 'pending' then
    raise exception 'request_not_pending' using errcode = 'P0001';
  end if;
  if not p_approve and coalesce(trim(p_note), '') = '' then
    raise exception 'note_required' using errcode = 'P0001';
  end if;

  update public.affiliation_requests
     set status = case when p_approve then 'approved'::public.affiliation_status else 'rejected'::public.affiliation_status end,
         note = nullif(trim(coalesce(p_note, '')), ''),
         decided_at = now(),
         decided_by = auth.uid()
   where id = p_request;

  if p_approve then
    update public.profiles set role = 'preferential' where id = v_request.user_id and role = 'customer';
  end if;
end;
$$;
revoke all on function public.staff_decide_affiliation(uuid, boolean, text) from public, anon;
grant execute on function public.staff_decide_affiliation(uuid, boolean, text) to authenticated;
