-- Replace public SECURITY DEFINER legacy sync RPCs with SECURITY INVOKER routines.
-- The Edge Function forwards this capability header only for the two legacy RPCs.
-- RLS requires the header to match the encrypted row's SHA-256 sync identifier.

grant select, insert, update on public.daily_map_legacy_sync to anon, authenticated;

drop policy if exists "legacy sync read with capability" on public.daily_map_legacy_sync;
create policy "legacy sync read with capability"
  on public.daily_map_legacy_sync for select to anon, authenticated
  using (
    sync_id = coalesce(
      (nullif(current_setting('request.headers', true), '')::jsonb ->> 'x-daily-map-sync-id'),
      ''
    )
  );

drop policy if exists "legacy sync insert with capability" on public.daily_map_legacy_sync;
create policy "legacy sync insert with capability"
  on public.daily_map_legacy_sync for insert to anon, authenticated
  with check (
    sync_id = coalesce(
      (nullif(current_setting('request.headers', true), '')::jsonb ->> 'x-daily-map-sync-id'),
      ''
    )
  );

drop policy if exists "legacy sync update with capability" on public.daily_map_legacy_sync;
create policy "legacy sync update with capability"
  on public.daily_map_legacy_sync for update to anon, authenticated
  using (
    sync_id = coalesce(
      (nullif(current_setting('request.headers', true), '')::jsonb ->> 'x-daily-map-sync-id'),
      ''
    )
  )
  with check (
    sync_id = coalesce(
      (nullif(current_setting('request.headers', true), '')::jsonb ->> 'x-daily-map-sync-id'),
      ''
    )
  );

create or replace function public.get_daily_map_legacy_sync(p_sync_id text)
returns table(encrypted_bundle text, revision bigint, updated_at timestamptz)
language sql
security invoker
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
security invoker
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
