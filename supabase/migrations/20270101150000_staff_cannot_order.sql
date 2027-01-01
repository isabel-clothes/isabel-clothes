-- Store staff (administrator and assistant) do not buy: their accounts are for running the shop.
-- Checked on every insert into orders, whatever code path creates the order.
create function public.block_staff_orders()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (
    select 1 from public.profiles
    where id = new.customer_id and role in ('admin', 'assistant')
  ) then
    raise exception 'staff_cannot_order' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
revoke all on function public.block_staff_orders() from public, anon, authenticated;

create trigger orders_block_staff
  before insert on public.orders
  for each row execute function public.block_staff_orders();
