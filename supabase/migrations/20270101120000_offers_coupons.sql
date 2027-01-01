-- Offers (seasonal discounts on chosen pieces) and coupons (codes entered at checkout).
-- Discount rule: only ONE discount applies per order, the largest of preferential, offers and coupon.
-- Offers and coupons are managed by the administrator only; customers redeem coupons through place_order.

-- ---------------------------------------------------------------------------
-- Offers
-- ---------------------------------------------------------------------------
create table public.offers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 80),
  discount_pct numeric(5, 2) not null check (discount_pct > 0 and discount_pct <= 90),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  is_active boolean not null default true,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index offers_window_idx on public.offers (is_active, starts_at, ends_at);

create trigger offers_set_updated_at
  before update on public.offers
  for each row execute function public.set_updated_at();

create table public.offer_items (
  offer_id uuid not null references public.offers (id) on delete cascade,
  item_id uuid not null references public.items (id) on delete cascade,
  primary key (offer_id, item_id)
);
create index offer_items_item_idx on public.offer_items (item_id);

-- ---------------------------------------------------------------------------
-- Coupons
-- ---------------------------------------------------------------------------
create type public.coupon_kind as enum ('percent', 'fixed');

create table public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null check (code ~ '^[A-Z0-9_-]{3,20}$'),
  kind public.coupon_kind not null,
  value numeric(12, 2) not null check (value > 0),
  min_subtotal numeric(12, 2) not null default 0 check (min_subtotal >= 0),
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  max_uses integer check (max_uses > 0),
  one_per_customer boolean not null default true,
  is_active boolean not null default true,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (kind <> 'percent' or value <= 90),
  check (ends_at is null or ends_at > starts_at)
);
create unique index coupons_code_idx on public.coupons (code);

create trigger coupons_set_updated_at
  before update on public.coupons
  for each row execute function public.set_updated_at();

alter table public.orders
  add column discount_kind text check (discount_kind in ('preferential', 'offer', 'coupon')),
  add column discount_label text check (char_length(discount_label) <= 120);

-- Orders created before this migration only ever had the preferential discount.
update public.orders set discount_kind = 'preferential' where discount_amount > 0;

create table public.coupon_redemptions (
  id uuid primary key default gen_random_uuid(),
  coupon_id uuid not null references public.coupons (id) on delete restrict,
  order_id uuid not null unique references public.orders (id) on delete cascade,
  customer_id uuid not null references auth.users (id) on delete restrict,
  discount_amount numeric(12, 2) not null check (discount_amount > 0),
  created_at timestamptz not null default now()
);
create index coupon_redemptions_coupon_idx on public.coupon_redemptions (coupon_id);
create index coupon_redemptions_customer_idx on public.coupon_redemptions (customer_id);

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.offers enable row level security;
alter table public.offer_items enable row level security;
alter table public.coupons enable row level security;
alter table public.coupon_redemptions enable row level security;

-- Everyone sees the offers that are running now; staff sees all of them.
create policy "offers_select_active_or_staff" on public.offers
  for select to anon, authenticated
  using (
    public.is_staff()
    or (is_active and now() >= starts_at and now() < ends_at)
  );
create policy "offers_admin_insert" on public.offers
  for insert to authenticated with check (public.current_role() = 'admin');
create policy "offers_admin_update" on public.offers
  for update to authenticated
  using (public.current_role() = 'admin') with check (public.current_role() = 'admin');
create policy "offers_admin_delete" on public.offers
  for delete to authenticated using (public.current_role() = 'admin');

-- An offer line is visible when its offer and its piece are both visible to the person.
create policy "offer_items_select_visible" on public.offer_items
  for select to anon, authenticated
  using (
    exists (select 1 from public.offers o where o.id = offer_id)
    and exists (select 1 from public.items i where i.id = item_id)
  );
create policy "offer_items_admin_insert" on public.offer_items
  for insert to authenticated with check (public.current_role() = 'admin');
create policy "offer_items_admin_delete" on public.offer_items
  for delete to authenticated using (public.current_role() = 'admin');

-- Coupon codes are private: customers only redeem them through place_order / quote_order.
create policy "coupons_select_staff" on public.coupons
  for select to authenticated using (public.is_staff());
create policy "coupons_admin_insert" on public.coupons
  for insert to authenticated with check (public.current_role() = 'admin');
create policy "coupons_admin_update" on public.coupons
  for update to authenticated
  using (public.current_role() = 'admin') with check (public.current_role() = 'admin');
create policy "coupons_admin_delete" on public.coupons
  for delete to authenticated using (public.current_role() = 'admin');

create policy "coupon_redemptions_select_staff" on public.coupon_redemptions
  for select to authenticated using (public.is_staff());

grant select on public.offers, public.offer_items to anon, authenticated;
grant insert, update, delete on public.offers to authenticated;
grant insert, delete on public.offer_items to authenticated;
grant select, insert, update, delete on public.coupons to authenticated;
grant select on public.coupon_redemptions to authenticated;

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

-- The best offer running now for a piece (none: no rows). Shown in the catalog and used by place_order.
create function public.item_offer(p_item uuid)
returns table (o_pct numeric, o_name text)
language sql
stable
security definer
set search_path = ''
as $$
  select o.discount_pct, o.name
  from public.offer_items oi
  join public.offers o on o.id = oi.offer_id
  where oi.item_id = p_item
    and o.is_active
    and now() >= o.starts_at
    and now() < o.ends_at
  order by o.discount_pct desc, o.name
  limit 1;
$$;
revoke all on function public.item_offer(uuid) from public;
grant execute on function public.item_offer(uuid) to anon, authenticated;

-- Validates a coupon for a customer and returns its discount. Raises invalid_coupon with a reason in detail.
create function public.coupon_quote(p_code text, p_subtotal numeric, p_user uuid)
returns table (o_coupon_id uuid, o_code text, o_discount numeric)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_coupon public.coupons;
  v_used integer;
begin
  select * into v_coupon from public.coupons where code = upper(trim(p_code));
  if not found then
    raise exception 'invalid_coupon' using errcode = 'P0001', detail = 'not_found';
  end if;
  if not v_coupon.is_active then
    raise exception 'invalid_coupon' using errcode = 'P0001', detail = 'inactive';
  end if;
  if now() < v_coupon.starts_at then
    raise exception 'invalid_coupon' using errcode = 'P0001', detail = 'not_started';
  end if;
  if v_coupon.ends_at is not null and now() >= v_coupon.ends_at then
    raise exception 'invalid_coupon' using errcode = 'P0001', detail = 'expired';
  end if;
  if p_subtotal < v_coupon.min_subtotal then
    raise exception 'invalid_coupon' using errcode = 'P0001', detail = 'min_subtotal';
  end if;

  -- Uses held by cancelled or expired orders are free again.
  select count(*) into v_used
  from public.coupon_redemptions r
  join public.orders o on o.id = r.order_id
  where r.coupon_id = v_coupon.id and o.status not in ('cancelled', 'expired');
  if v_coupon.max_uses is not null and v_used >= v_coupon.max_uses then
    raise exception 'invalid_coupon' using errcode = 'P0001', detail = 'exhausted';
  end if;

  if v_coupon.one_per_customer and exists (
    select 1
    from public.coupon_redemptions r
    join public.orders o on o.id = r.order_id
    where r.coupon_id = v_coupon.id
      and r.customer_id = p_user
      and o.status not in ('cancelled', 'expired')
  ) then
    raise exception 'invalid_coupon' using errcode = 'P0001', detail = 'already_used';
  end if;

  return query select
    v_coupon.id,
    v_coupon.code,
    case v_coupon.kind
      when 'percent' then round(p_subtotal * v_coupon.value / 100, 2)
      else least(v_coupon.value, p_subtotal)
    end;
end;
$$;
revoke all on function public.coupon_quote(text, numeric, uuid) from public, anon, authenticated;

-- Picks the single discount that applies: the largest of preferential, offers and coupon.
-- Ties favour preferential, then offer, then coupon. A coupon that is typed but invalid raises.
create function public.compute_discount(
  p_user uuid,
  p_preferential boolean,
  p_subtotal numeric,
  p_offer_amount numeric,
  p_offer_label text,
  p_coupon text
)
returns table (o_kind text, o_amount numeric, o_pct numeric, o_label text, o_coupon_id uuid)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_pref_pct numeric := 0;
  v_pref numeric := 0;
  v_coupon numeric := 0;
  v_coupon_id uuid;
  v_coupon_code text;
begin
  if p_preferential then
    v_pref_pct := coalesce(public.setting_numeric('preferential_discount_pct'), 0);
    v_pref := round(p_subtotal * v_pref_pct / 100, 2);
  end if;

  if coalesce(trim(p_coupon), '') <> '' then
    select q.o_coupon_id, q.o_code, q.o_discount
      into v_coupon_id, v_coupon_code, v_coupon
      from public.coupon_quote(p_coupon, p_subtotal, p_user) q;
  end if;

  if p_subtotal <= 0 or greatest(v_pref, p_offer_amount, v_coupon) <= 0 then
    return query select null::text, 0::numeric, 0::numeric, null::text, null::uuid;
  elsif v_pref >= p_offer_amount and v_pref >= v_coupon then
    return query select 'preferential', v_pref, v_pref_pct, null::text, null::uuid;
  elsif p_offer_amount >= v_coupon then
    return query select 'offer', least(p_offer_amount, p_subtotal),
      least(round(p_offer_amount * 100 / p_subtotal, 2), 100), p_offer_label, null::uuid;
  else
    return query select 'coupon', least(v_coupon, p_subtotal),
      least(round(v_coupon * 100 / p_subtotal, 2), 100), v_coupon_code, v_coupon_id;
  end if;
end;
$$;
revoke all on function public.compute_discount(uuid, boolean, numeric, numeric, text, text)
  from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- place_order: now with offers and coupons (replaces the previous version)
-- ---------------------------------------------------------------------------
drop function public.place_order(jsonb, public.delivery_method, public.shipping_zone, text, text, text, text, text);

create function public.place_order(
  p_items jsonb,
  p_delivery public.delivery_method,
  p_zone public.shipping_zone,
  p_company text,
  p_name text,
  p_phone text,
  p_address text,
  p_notes text,
  p_coupon text default null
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
  v_offer_amount numeric(12, 2) := 0;
  v_offer_names text[] := '{}';
  v_offer_pct numeric;
  v_offer_name text;
  v_offer_label text;
  v_discount record;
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

    v_offer_pct := null;
    v_offer_name := null;
    select o.o_pct, o.o_name into v_offer_pct, v_offer_name from public.item_offer(v_item.id) o;
    if coalesce(v_offer_pct, 0) > 0 then
      v_offer_amount := v_offer_amount + round(v_item.price * v_line.quantity * v_offer_pct / 100, 2);
      v_offer_names := array_append(v_offer_names, v_offer_name);
    end if;
  end loop;

  select count(*) into v_count from public.order_items where order_id = v_order;
  if v_count <> jsonb_array_length(p_items) then
    raise exception 'duplicate_items' using errcode = 'P0001';
  end if;

  -- Serialize redemptions of the same coupon so its use limit cannot be exceeded.
  if coalesce(trim(p_coupon), '') <> '' then
    perform 1 from public.coupons where code = upper(trim(p_coupon)) for update;
  end if;

  select case when count(distinct n) = 1 then min(n) else 'Ofertas de temporada' end
    into v_offer_label
    from unnest(v_offer_names) n;

  select * into v_discount
    from public.compute_discount(v_user, v_preferential, v_subtotal, v_offer_amount, v_offer_label, p_coupon);

  if p_delivery = 'shipping' then
    v_shipping := case p_zone
      when 'nearby' then coalesce(public.setting_numeric('shipping_nearby'), 0)
      else coalesce(public.setting_numeric('shipping_nationwide'), 0)
    end;
  end if;

  update public.orders
     set subtotal = v_subtotal,
         discount_kind = v_discount.o_kind,
         discount_label = v_discount.o_label,
         discount_pct = v_discount.o_pct,
         discount_amount = v_discount.o_amount,
         shipping_cost = v_shipping,
         total = v_subtotal - v_discount.o_amount + v_shipping
   where id = v_order;

  if v_discount.o_coupon_id is not null then
    insert into public.coupon_redemptions (coupon_id, order_id, customer_id, discount_amount)
    values (v_discount.o_coupon_id, v_order, v_user, v_discount.o_amount);
  end if;

  return v_order;
end;
$$;
revoke all on function public.place_order(jsonb, public.delivery_method, public.shipping_zone, text, text, text, text, text, text)
  from public, anon;
grant execute on function public.place_order(jsonb, public.delivery_method, public.shipping_zone, text, text, text, text, text, text)
  to authenticated;

-- ---------------------------------------------------------------------------
-- quote_order: the discount the checkout will get, without creating anything
-- ---------------------------------------------------------------------------
create function public.quote_order(p_items jsonb, p_coupon text default null)
returns table (o_subtotal numeric, o_discount numeric, o_pct numeric, o_kind text, o_label text)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_role public.app_role;
  v_line record;
  v_price numeric;
  v_subtotal numeric(12, 2) := 0;
  v_offer_amount numeric(12, 2) := 0;
  v_offer_names text[] := '{}';
  v_offer_pct numeric;
  v_offer_name text;
  v_offer_label text;
  v_discount record;
begin
  if v_user is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) not between 1 and 20 then
    raise exception 'invalid_items' using errcode = 'P0001';
  end if;

  select role into v_role from public.profiles where id = v_user;

  for v_line in
    select (e ->> 'item_id')::uuid as item_id, (e ->> 'quantity')::integer as quantity
    from jsonb_array_elements(p_items) e
  loop
    if v_line.quantity is null or v_line.quantity < 1 then
      raise exception 'invalid_items' using errcode = 'P0001';
    end if;
    select price into v_price from public.items where id = v_line.item_id;
    if not found then
      raise exception 'item_unavailable' using errcode = 'P0001', detail = v_line.item_id::text;
    end if;
    v_subtotal := v_subtotal + v_price * v_line.quantity;

    v_offer_pct := null;
    v_offer_name := null;
    select o.o_pct, o.o_name into v_offer_pct, v_offer_name from public.item_offer(v_line.item_id) o;
    if coalesce(v_offer_pct, 0) > 0 then
      v_offer_amount := v_offer_amount + round(v_price * v_line.quantity * v_offer_pct / 100, 2);
      v_offer_names := array_append(v_offer_names, v_offer_name);
    end if;
  end loop;

  select case when count(distinct n) = 1 then min(n) else 'Ofertas de temporada' end
    into v_offer_label
    from unnest(v_offer_names) n;

  select * into v_discount
    from public.compute_discount(
      v_user, coalesce(v_role = 'preferential', false), v_subtotal, v_offer_amount, v_offer_label, p_coupon
    );

  return query select v_subtotal::numeric, v_discount.o_amount, v_discount.o_pct, v_discount.o_kind, v_discount.o_label;
end;
$$;
revoke all on function public.quote_order(jsonb, text) from public, anon;
grant execute on function public.quote_order(jsonb, text) to authenticated;
