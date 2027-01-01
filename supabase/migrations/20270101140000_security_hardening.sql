-- Security hardening.
-- 1. A customer cannot hold unlimited pieces: unpaid or in-review orders are capped.
-- 2. The signup trigger function is not callable by clients.

insert into public.store_settings (key, value, audience, label) values
  ('max_open_orders', '5', 'staff', 'Pedidos abiertos por clienta (máximo)')
on conflict (key) do nothing;

-- Orders in pending_payment or payment_review hold stock, so a malicious account could reserve
-- the whole catalog. The cap is checked on every insert, whatever code path creates the order.
create function public.limit_open_orders()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_max numeric := coalesce(public.setting_numeric('max_open_orders'), 5);
  v_open integer;
begin
  select count(*) into v_open
  from public.orders
  where customer_id = new.customer_id
    and status in ('pending_payment', 'payment_review');
  if v_open >= v_max then
    raise exception 'too_many_open_orders' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
revoke all on function public.limit_open_orders() from public, anon, authenticated;

create trigger orders_limit_open
  before insert on public.orders
  for each row execute function public.limit_open_orders();

-- Trigger functions run without an EXECUTE check for the caller: nobody needs to call it directly.
revoke all on function public.handle_new_user() from public, anon, authenticated;
