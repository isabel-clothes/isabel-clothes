-- Catalog: categories, items (pieces) and item images. Single-tenant store.
create type public.item_condition as enum ('new', 'used');
create type public.item_status as enum ('draft', 'available', 'reserved', 'sold', 'archived');

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  sort_order integer not null default 0
);

insert into public.categories (slug, name, sort_order) values
  ('mujer', 'Mujer', 1),
  ('hombre', 'Hombre', 2),
  ('ninos', 'Niños', 3),
  ('calzado', 'Calzado', 4),
  ('hogar', 'Hogar', 5);

create table public.items (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 2 and 120),
  description text not null default '' check (char_length(description) <= 2000),
  category_id uuid not null references public.categories (id),
  subcategory text check (char_length(subcategory) <= 60),
  size text check (char_length(size) <= 20),
  condition public.item_condition not null,
  condition_note text check (char_length(condition_note) <= 80),
  price numeric(12, 2) not null check (price > 0),
  quantity integer not null default 1 check (quantity >= 0),
  status public.item_status not null default 'draft',
  -- Visible to everyone from public_from; preferential customers from preferential_from.
  public_from timestamptz not null default now(),
  preferential_from timestamptz,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (preferential_from is null or preferential_from <= public_from)
);

create index items_status_public_from_idx on public.items (status, public_from);
create index items_category_idx on public.items (category_id);

create trigger items_set_updated_at
  before update on public.items
  for each row execute function public.set_updated_at();

create table public.item_images (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items (id) on delete cascade,
  path text not null unique,
  position integer not null default 0,
  created_at timestamptz not null default now()
);

create index item_images_item_idx on public.item_images (item_id, position);

alter table public.categories enable row level security;
alter table public.items enable row level security;
alter table public.item_images enable row level security;

-- Helpers. Anonymous visitors also evaluate these inside policies.
create function public.is_preferential()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.current_role() = 'preferential', false);
$$;

revoke all on function public.is_preferential() from public;
grant execute on function public.is_preferential() to anon, authenticated;
grant execute on function public.is_staff() to anon;
grant execute on function public.current_role() to anon;

-- Categories: public read, staff write.
create policy "categories_select_all" on public.categories
  for select to anon, authenticated using (true);
create policy "categories_staff_write" on public.categories
  for all to authenticated using (public.is_staff()) with check (public.is_staff());

-- Items: public sees available/reserved pieces whose window has opened.
create policy "items_select_visible" on public.items
  for select to anon, authenticated
  using (
    public.is_staff()
    or (
      status in ('available', 'reserved')
      and (
        public_from <= now()
        or (public.is_preferential() and coalesce(preferential_from, public_from) <= now())
      )
    )
  );
create policy "items_staff_insert" on public.items
  for insert to authenticated with check (public.is_staff());
create policy "items_staff_update" on public.items
  for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "items_staff_delete" on public.items
  for delete to authenticated using (public.is_staff());

-- Images follow the visibility of their item (the subquery runs under items' RLS).
create policy "item_images_select_visible" on public.item_images
  for select to anon, authenticated
  using (exists (select 1 from public.items i where i.id = item_id));
create policy "item_images_staff_insert" on public.item_images
  for insert to authenticated with check (public.is_staff());
create policy "item_images_staff_update" on public.item_images
  for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "item_images_staff_delete" on public.item_images
  for delete to authenticated using (public.is_staff());

grant select on public.categories, public.items, public.item_images to anon, authenticated;
grant insert, update, delete on public.categories, public.items, public.item_images to authenticated;

-- Storage: public bucket for piece photos (random paths), staff-only writes. See ADR-003.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('item-images', 'item-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "item_images_bucket_staff_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'item-images' and public.is_staff());
create policy "item_images_bucket_staff_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'item-images' and public.is_staff())
  with check (bucket_id = 'item-images' and public.is_staff());
create policy "item_images_bucket_staff_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'item-images' and public.is_staff());
