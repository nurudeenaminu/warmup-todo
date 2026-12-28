-- Run after schema.sql: list sharing.
create table public.list_members (
  list_id uuid not null references public.lists on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  label text not null,
  primary key (list_id, user_id)
);
create schema if not exists private;
grant usage on schema private to authenticated;
create function private.owns(l uuid) returns boolean language sql stable security definer set search_path = '' as
  'select exists(select 1 from public.lists where id = l and user_id = auth.uid())';
create function private.member(l uuid) returns boolean language sql stable security definer set search_path = '' as
  'select exists(select 1 from public.list_members where list_id = l and user_id = auth.uid())';

alter table public.list_members enable row level security;
revoke all on public.list_members from anon, authenticated;
grant select, delete on public.list_members to authenticated;
create policy see_members on public.list_members for select to authenticated using (user_id = auth.uid() or private.owns(list_id));
create policy remove_members on public.list_members for delete to authenticated using (user_id = auth.uid() or private.owns(list_id));
create policy shared_lists on public.lists for select to authenticated using (private.member(id));
create policy shared_items on public.items for all to authenticated using (private.member(list_id)) with check (private.member(list_id));

-- an item always belongs to the list owner, whoever adds it
create function private.item_owner() returns trigger language plpgsql security definer set search_path = '' as $$
begin new.user_id := coalesce((select user_id from public.lists where id = new.list_id), new.user_id); return new; end $$;
create trigger item_owner before insert on public.items for each row execute function private.item_owner();

create function public.share_list(list uuid, who text) returns void language plpgsql security definer set search_path = '' as $$
declare name text := lower(btrim(who)); target uuid;
begin
  if not private.owns(list) then raise exception 'Only the owner can share this list'; end if;
  select id into target from auth.users where email = case when position('@' in name) > 0 then name else name || '@users.warmup-todo.pages.dev' end;
  if target is null then raise exception 'No account with that username or email'; end if;
  if target = auth.uid() then raise exception 'You already own this list'; end if;
  insert into public.list_members values (list, target, name) on conflict do nothing;
end $$;
revoke execute on function public.share_list(uuid, text) from public, anon;
grant execute on function public.share_list(uuid, text) to authenticated;
