create table public.lists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 100),
  created_at timestamptz not null default now(),
  unique (id, user_id)
);
create table public.items (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null,
  user_id uuid not null default auth.uid(),
  text text not null check (char_length(btrim(text)) between 1 and 500),
  done boolean not null default false,
  due_date date,
  position double precision not null default extract(epoch from clock_timestamp()),
  created_at timestamptz not null default now(),
  foreign key (list_id, user_id) references public.lists (id, user_id) on delete cascade
);
create index on public.lists (user_id);
create index on public.items (list_id, user_id);
alter table public.lists enable row level security;
alter table public.items enable row level security;
revoke all on public.lists, public.items from anon;
grant select, insert, update, delete on public.lists, public.items to authenticated;
create policy own_lists on public.lists for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy own_items on public.items for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create function public.ping() returns int language sql stable set search_path = '' as 'select 1';
grant execute on function public.ping() to anon;
