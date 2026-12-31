-- Orders: settings, orders, order lines, payment proofs, stock reservation with expiry.
-- All writes to orders go through the SECURITY DEFINER functions below; clients have no direct write grants.

-- ---------------------------------------------------------------------------
-- Store settings (never put bank account numbers in code or docs: configure them here, from the admin panel)
-- ---------------------------------------------------------------------------
create table public.store_settings (
  key text primary key,
  value jsonb not null,
  audience text not null check (audience in ('public', 'authenticated', 'staff')),
  label text not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);

create trigger store_settings_set_updated_at
  before update on public.store_settings
  for each row execute function public.set_updated_at();

insert into public.store_settings (key, value, audience, label) values
  ('reservation_hours', '24', 'public', 'Horas que se reserva una pieza sin pago'),
  ('shipping_nationwide', '200', 'public', 'Envío nacional hasta el límite de peso (RD$)'),
  ('shipping_nearby', '100', 'public', 'Envío a sectores próximos (RD$)'),
  ('shipping_weight_limit_lb', '20', 'public', 'Límite de peso del envío fijo (libras)'),
  ('shipping_companies', '["Domex", "Vimen Pac", "Caribe Pac"]', 'public', 'Empresas de envío'),
  ('preferential_discount_pct', '5', 'public', 'Descuento de clientes preferenciales (%)'),
  ('affiliation_threshold', '3000', 'public', 'Compra mínima para afiliarse (RD$, sin envío)'),
  ('bank_details', '{"bank": "Banreservas", "account_type": "Ahorros", "account_number": "", "holder": ""}', 'authenticated', 'Datos para el depósito o transferencia');

alter table public.store_settings enable row level security;

create policy "store_settings_select" on public.store_settings
  for select to anon, authenticated
  using (
    audience = 'public'
    or (audience = 'authenticated' and auth.uid() is not null)
    or public.is_staff()
  );

-- Only the administrator edits settings.
create policy "store_settings_admin_update" on public.store_settings
  for update to authenticated
  using (public.current_role() = 'admin')
  with check (public.current_role() = 'admin');

grant select on public.store_settings to anon, authenticated;
grant update (value, updated_by) on public.store_settings to authenticated;

create function public.setting_numeric(p_key text)
returns numeric
language sql
stable
security definer
set search_path = ''
as $$
  select (value #>> '{}')::numeric from public.store_settings where key = p_key;
$$;
revoke all on function public.setting_numeric(text) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Orders
-- ---------------------------------------------------------------------------
create type public.order_status as enum (
  'pending_payment', 'payment_review', 'paid', 'shipped', 'delivered', 'cancelled', 'expired'
);
create type public.delivery_method as enum ('pickup', 'shipping');
create type public.shipping_zone as enum ('nearby', 'nationwide');

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number bigint generated always as identity (start with 1001),
  customer_id uuid not null references auth.users (id) on delete restrict,
  status public.order_status not null default 'pending_payment',
  delivery_method public.delivery_method not null,
  shipping_zone public.shipping_zone,
  shipping_company text,
  recipient_name text not null check (char_length(recipient_name) between 2 and 120),
  recipient_phone text not null check (char_length(recipient_phone) between 7 and 30),
  shipping_address text check (char_length(shipping_address) <= 400),
  notes text check (char_length(notes) <= 500),
  subtotal numeric(12, 2) not null check (subtotal >= 0),
  discount_pct numeric(5, 2) not null default 0 check (discount_pct between 0 and 100),
  discount_amount numeric(12, 2) not null default 0 check (discount_amount >= 0),
  shipping_cost numeric(12, 2) not null default 0 check (shipping_cost >= 0),
  total numeric(12, 2) not null check (total >= 0),
  expires_at timestamptz not null,
  paid_at timestamptz,
  status_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (delivery_method = 'pickup' or (shipping_zone is not null and shipping_address is not null))
);

create unique index orders_order_number_idx on public.orders (order_number);
create index orders_customer_idx on public.orders (customer_id, created_at desc);
create index orders_status_expires_idx on public.orders (status, expires_at);

create trigger orders_set_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  item_id uuid not null references public.items (id) on delete restrict,
  title text not null,
  size text,
  unit_price numeric(12, 2) not null check (unit_price > 0),
  quantity integer not null check (quantity > 0),
  unique (order_id, item_id)
);
create index order_items_item_idx on public.order_items (item_id);

create table public.payment_proofs (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  path text not null unique,
  uploaded_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index payment_proofs_order_idx on public.payment_proofs (order_id);

alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payment_proofs enable row level security;

create policy "orders_select_own_or_staff" on public.orders
  for select to authenticated
  using (customer_id = auth.uid() or public.is_staff());

create policy "order_items_select_via_order" on public.order_items
  for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id));

create policy "payment_proofs_select_via_order" on public.payment_proofs
  for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id));

-- Read only: every change goes through the functions below.
grant select on public.orders, public.order_items, public.payment_proofs to authenticated;

-- ---------------------------------------------------------------------------
-- Internal helpers (not callable by clients)
-- ---------------------------------------------------------------------------
create function public.refresh_item_status(p_item uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_quantity integer;
  v_status public.item_status;
begin
  select quantity, status into v_quantity, v_status from public.items where id = p_item for update;
  if not found or v_status not in ('available', 'reserved', 'sold') then
    return;
  end if;

  if v_quantity > 0 then
    update public.items set status = 'available' where id = p_item;
  elsif exists (
    select 1
    from public.order_items oi
    join public.orders o on o.id = oi.order_id
    where oi.item_id = p_item and o.status in ('pending_payment', 'payment_review')
  ) then
    update public.items set status = 'reserved' where id = p_item;
  else
    update public.items set status = 'sold' where id = p_item;
  end if;
end;
$$;
revoke all on function public.refresh_item_status(uuid) from public, anon, authenticated;

create function public.release_order_stock(p_order uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  r record;
begin
  for r in select item_id, quantity from public.order_items where order_id = p_order loop
    update public.items set quantity = quantity + r.quantity where id = r.item_id;
    perform public.refresh_item_status(r.item_id);
  end loop;
end;
$$;
revoke all on function public.release_order_stock(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Customer functions
-- ---------------------------------------------------------------------------

-- Places an order: validates every piece, reserves stock, computes prices on the server.
-- p_items: [{"item_id": "<uuid>", "quantity": 1}, ...]
create function public.place_order(
  p_items jsonb,
  p_delivery public.delivery_method,
  p_zone public.shipping_zone,
  p_company text,
  p_name text,
  p_phone text,
  p_address text,
  p_notes text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_role public.app_role;
  v_preferential boolean;
  v_order uuid;
  v_line record;
  v_item public.items;
  v_subtotal numeric(12, 2) := 0;
  v_pct numeric(5, 2) := 0;
  v_discount numeric(12, 2) := 0;
  v_shipping numeric(12, 2) := 0;
  v_hours numeric;
  v_count integer;
begin
  if v_user is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) not between 1 and 20 then
    raise exception 'invalid_items' using errcode = 'P0001';
  end if;
  if p_delivery = 'shipping' and (p_zone is null or coalesce(trim(p_address), '') = ''
      or p_company not in ('Domex', 'Vimen Pac', 'Caribe Pac')) then
    raise exception 'invalid_shipping' using errcode = 'P0001';
  end if;

  select role into v_role from public.profiles where id = v_user;
  v_preferential := coalesce(v_role = 'preferential', false);

  v_hours := coalesce(public.setting_numeric('reservation_hours'), 24);

  insert into public.orders (
    customer_id, delivery_method, shipping_zone, shipping_company, recipient_name, recipient_phone,
    shipping_address, notes, subtotal, total, expires_at
  ) values (
    v_user, p_delivery,
    case when p_delivery = 'shipping' then p_zone end,
    case when p_delivery = 'shipping' then p_company end,
    trim(p_name), trim(p_phone),
    case when p_delivery = 'shipping' then trim(p_address) end,
    nullif(trim(coalesce(p_notes, '')), ''),
    0, 0, now() + make_interval(secs => v_hours * 3600)
  ) returning id into v_order;

  -- Lock pieces in a stable order to avoid deadlocks between concurrent orders.
  for v_line in
    select (e ->> 'item_id')::uuid as item_id, (e ->> 'quantity')::integer as quantity
    from jsonb_array_elements(p_items) e
    order by 1
  loop
    if v_line.quantity is null or v_line.quantity < 1 then
      raise exception 'invalid_items' using errcode = 'P0001';
    end if;

    select * into v_item from public.items where id = v_line.item_id for update;
    if not found
       or v_item.status <> 'available'
       or v_item.quantity < v_line.quantity
       or not (
         v_item.public_from <= now()
         or (v_preferential and coalesce(v_item.preferential_from, v_item.public_from) <= now())
       ) then
      raise exception 'item_unavailable' using errcode = 'P0001', detail = v_line.item_id::text;
    end if;

    insert into public.order_items (order_id, item_id, title, size, unit_price, quantity)
    values (v_order, v_item.id, v_item.title, v_item.size, v_item.price, v_line.quantity);

    update public.items set quantity = quantity - v_line.quantity where id = v_item.id;
    perform public.refresh_item_status(v_item.id);

    v_subtotal := v_subtotal + v_item.price * v_line.quantity;
  end loop;

  select count(*) into v_count from public.order_items where order_id = v_order;
  if v_count <> jsonb_array_length(p_items) then
    raise exception 'duplicate_items' using errcode = 'P0001';
  end if;

  if v_preferential then
    v_pct := coalesce(public.setting_numeric('preferential_discount_pct'), 0);
    v_discount := round(v_subtotal * v_pct / 100, 2);
  end if;

  if p_delivery = 'shipping' then
    v_shipping := case p_zone
      when 'nearby' then coalesce(public.setting_numeric('shipping_nearby'), 0)
      else coalesce(public.setting_numeric('shipping_nationwide'), 0)
    end;
  end if;

  update public.orders
     set subtotal = v_subtotal,
         discount_pct = v_pct,
         discount_amount = v_discount,
         shipping_cost = v_shipping,
         total = v_subtotal - v_discount + v_shipping
   where id = v_order;

  return v_order;
end;
$$;
revoke all on function public.place_order(jsonb, public.delivery_method, public.shipping_zone, text, text, text, text, text)
  from public, anon;
grant execute on function public.place_order(jsonb, public.delivery_method, public.shipping_zone, text, text, text, text, text)
  to authenticated;

-- The customer registers an uploaded payment proof; the order moves to review.
create function public.submit_payment_proof(p_order uuid, p_path text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders;
begin
  select * into v_order from public.orders where id = p_order and customer_id = auth.uid() for update;
  if not found then
    raise exception 'order_not_found' using errcode = 'P0001';
  end if;
  if v_order.status not in ('pending_payment', 'payment_review') then
    raise exception 'order_not_payable' using errcode = 'P0001';
  end if;
  if v_order.status = 'pending_payment' and v_order.expires_at < now() then
    raise exception 'order_expired' using errcode = 'P0001';
  end if;
  if p_path not like p_order::text || '/%' then
    raise exception 'invalid_path' using errcode = 'P0001';
  end if;

  insert into public.payment_proofs (order_id, path, uploaded_by) values (p_order, p_path, auth.uid());
  update public.orders set status = 'payment_review' where id = p_order;
end;
$$;
revoke all on function public.submit_payment_proof(uuid, text) from public, anon;
grant execute on function public.submit_payment_proof(uuid, text) to authenticated;

-- The customer cancels an order that has no payment proof yet.
create function public.cancel_my_order(p_order uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status public.order_status;
begin
  select status into v_status from public.orders where id = p_order and customer_id = auth.uid() for update;
  if not found or v_status <> 'pending_payment' then
    raise exception 'order_not_cancellable' using errcode = 'P0001';
  end if;
  update public.orders set status = 'cancelled', status_note = 'Cancelado por la clienta' where id = p_order;
  perform public.release_order_stock(p_order);
end;
$$;
revoke all on function public.cancel_my_order(uuid) from public, anon;
grant execute on function public.cancel_my_order(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Expiry (called lazily by the app; schedule with pg_cron at hardening, see docs/runbooks/orders.md)
-- ---------------------------------------------------------------------------
create function public.expire_overdue_orders()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  r record;
  v_count integer := 0;
begin
  for r in
    select id from public.orders
    where status = 'pending_payment' and expires_at < now()
    for update skip locked
  loop
    update public.orders set status = 'expired', status_note = 'Reserva vencida' where id = r.id;
    perform public.release_order_stock(r.id);
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;
revoke all on function public.expire_overdue_orders() from public;
grant execute on function public.expire_overdue_orders() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Staff functions
-- ---------------------------------------------------------------------------
create function public.staff_set_order_status(p_order uuid, p_status public.order_status, p_note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders;
  v_ok boolean;
  r record;
begin
  if not public.is_staff() then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  select * into v_order from public.orders where id = p_order for update;
  if not found then
    raise exception 'order_not_found' using errcode = 'P0001';
  end if;

  v_ok := case v_order.status
    when 'pending_payment' then p_status in ('payment_review', 'cancelled')
    when 'payment_review' then p_status in ('paid', 'pending_payment', 'cancelled')
    when 'paid' then p_status in ('shipped', 'delivered', 'cancelled')
    when 'shipped' then p_status in ('delivered')
    else false
  end;
  if not v_ok then
    raise exception 'invalid_transition' using errcode = 'P0001';
  end if;

  update public.orders
     set status = p_status,
         status_note = coalesce(p_note, status_note),
         paid_at = case when p_status = 'paid' then now() else paid_at end,
         -- A rejected proof gives the customer a fresh reservation window.
         expires_at = case
           when p_status = 'pending_payment'
             then now() + make_interval(secs => coalesce(public.setting_numeric('reservation_hours'), 24) * 3600)
           else expires_at
         end
   where id = p_order;

  if p_status = 'cancelled' then
    perform public.release_order_stock(p_order);
  else
    for r in select item_id from public.order_items where order_id = p_order loop
      perform public.refresh_item_status(r.item_id);
    end loop;
  end if;
end;
$$;
revoke all on function public.staff_set_order_status(uuid, public.order_status, text) from public, anon;
grant execute on function public.staff_set_order_status(uuid, public.order_status, text) to authenticated;

-- Manual shipping cost (e.g. packages over the weight limit); allowed before payment is confirmed.
create function public.staff_set_shipping_cost(p_order uuid, p_cost numeric)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_staff() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_cost is null or p_cost < 0 or p_cost > 100000 then
    raise exception 'invalid_cost' using errcode = 'P0001';
  end if;

  update public.orders
     set shipping_cost = p_cost,
         total = subtotal - discount_amount + p_cost
   where id = p_order and status in ('pending_payment', 'payment_review');
  if not found then
    raise exception 'order_not_editable' using errcode = 'P0001';
  end if;
end;
$$;
revoke all on function public.staff_set_shipping_cost(uuid, numeric) from public, anon;
grant execute on function public.staff_set_shipping_cost(uuid, numeric) to authenticated;

-- ---------------------------------------------------------------------------
-- Storage: private bucket for payment proofs. Path: <order_id>/<uuid>.<ext>
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('payment-proofs', 'payment-proofs', false, 8388608,
        array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do nothing;

-- The customer may upload only into the folder of one of their own orders.
create policy "payment_proofs_bucket_owner_insert" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'payment-proofs'
    and exists (
      select 1 from public.orders o
      where o.id::text = (storage.foldername(name))[1] and o.customer_id = auth.uid()
    )
  );

create policy "payment_proofs_bucket_select" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'payment-proofs'
    and (
      public.is_staff()
      or exists (
        select 1 from public.orders o
        where o.id::text = (storage.foldername(name))[1] and o.customer_id = auth.uid()
      )
    )
  );

create policy "payment_proofs_bucket_staff_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'payment-proofs' and public.is_staff());
