alter table public.economy_settings
  add column base_exchange_rate integer not null default 1500
  check (base_exchange_rate > 0);

comment on column public.economy_settings.base_exchange_rate is
  'Local currency units per 1 Global before the district index and exchange fee.';

-- The v1 seed expands the row type explicitly, so older callers need the default in their payload.
create or replace function public.plaza_seed_settings_v1(initial_game jsonb, initial_economy jsonb, initial_districts jsonb)
returns void
language sql
set search_path = ''
as $$
  insert into public.game_settings
  select * from jsonb_populate_record(null::public.game_settings, initial_game || '{"id":1}'::jsonb)
  on conflict (id) do nothing;

  insert into public.economy_settings
  select * from jsonb_populate_record(
    null::public.economy_settings,
    jsonb_build_object('base_exchange_rate', 1500) || initial_economy
      || jsonb_build_object('id', 1, 'updated_at', clock_timestamp())
  )
  on conflict (id) do nothing;

  insert into public.district_settings
  select * from jsonb_populate_recordset(null::public.district_settings, initial_districts)
  on conflict (district_id) do nothing;
$$;
