-- Private, encrypted personal data for the GitHub Pages version of the Daily Map app.
-- Never grant anon direct access to these tables. A publishable key is safe only with RLS.

create table if not exists public.daily_map_sync (
  user_id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  password_salt text not null,
  sync_id text not null unique check (sync_id ~ '^[a-f0-9]{64}$'),
  wrapped_key jsonb not null,
  encrypted_bundle text,
  revision bigint not null default 0 check (revision >= 0),
  updated_at timestamptz not null default now()
);

alter table public.daily_map_sync enable row level security;
alter table public.daily_map_sync force row level security;

revoke all on public.daily_map_sync from anon, authenticated;
grant select, insert, update on public.daily_map_sync to authenticated;

drop policy if exists "users read their own sync row" on public.daily_map_sync;
create policy "users read their own sync row"
  on public.daily_map_sync for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "users create their own sync row" on public.daily_map_sync;
create policy "users create their own sync row"
  on public.daily_map_sync for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "users update their own sync row" on public.daily_map_sync;
create policy "users update their own sync row"
  on public.daily_map_sync for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- A compare-and-swap update prevents a phone and computer from silently overwriting
-- each other. This function is SECURITY INVOKER, so the RLS policy still applies.
create or replace function public.save_daily_map_bundle(
  p_bundle text,
  p_expected_revision bigint
)
returns table(revision bigint, updated_at timestamptz)
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
begin
  return query
    update public.daily_map_sync as d
       set encrypted_bundle = p_bundle,
           revision = d.revision + 1,
           updated_at = now()
     where d.user_id = (select auth.uid())
       and d.revision = p_expected_revision
    returning d.revision, d.updated_at;
end;
$$;

revoke all on function public.save_daily_map_bundle(text, bigint) from public, anon;
grant execute on function public.save_daily_map_bundle(text, bigint) to authenticated;

-- The legacy personal sync phrase is a 256-bit bearer secret. Keep it separate from
-- user accounts, and expose only narrow RPCs that require the exact secret-derived ID.
create table if not exists public.daily_map_legacy_sync (
  sync_id text primary key check (sync_id ~ '^[a-f0-9]{64}$'),
  encrypted_bundle text not null,
  revision bigint not null default 1 check (revision > 0),
  updated_at timestamptz not null default now()
);

alter table public.daily_map_legacy_sync enable row level security;
alter table public.daily_map_legacy_sync force row level security;
revoke all on public.daily_map_legacy_sync from anon, authenticated;

create or replace function public.get_daily_map_legacy_sync(p_sync_id text)
returns table(encrypted_bundle text, revision bigint, updated_at timestamptz)
language sql
security definer
set search_path = public, pg_temp
as $$
  select d.encrypted_bundle, d.revision, d.updated_at
    from public.daily_map_legacy_sync as d
   where p_sync_id ~ '^[a-f0-9]{64}$'
     and d.sync_id = p_sync_id;
$$;

create or replace function public.save_daily_map_legacy_sync(
  p_sync_id text,
  p_bundle text,
  p_expected_revision bigint
)
returns table(revision bigint, updated_at timestamptz)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if p_sync_id !~ '^[a-f0-9]{64}$' or length(p_bundle) > 1700000 then
    raise exception 'invalid sync payload';
  end if;

  if p_expected_revision = 0 then
    return query
      insert into public.daily_map_legacy_sync as d
        (sync_id, encrypted_bundle, revision, updated_at)
      values (p_sync_id, p_bundle, 1, now())
      on conflict (sync_id) do nothing
      returning d.revision, d.updated_at;
    if found then return; end if;
  end if;

  return query
    update public.daily_map_legacy_sync as d
       set encrypted_bundle = p_bundle,
           revision = d.revision + 1,
           updated_at = now()
     where d.sync_id = p_sync_id
       and d.revision = p_expected_revision
    returning d.revision, d.updated_at;
end;
$$;

revoke all on function public.get_daily_map_legacy_sync(text) from public;
revoke all on function public.save_daily_map_legacy_sync(text, text, bigint) from public;
grant execute on function public.get_daily_map_legacy_sync(text) to anon, authenticated;
grant execute on function public.save_daily_map_legacy_sync(text, text, bigint) to anon, authenticated;
