create table public.game_settings (
  id integer primary key default 1 check (id = 1),
  chat_enabled boolean not null,
  chat_mode text not null check (chat_mode in ('review', 'direct')),
  mobility_enabled boolean not null,
  npc_density numeric not null check (npc_density between 0 and 2),
  mobility_history_days integer not null check (mobility_history_days between 1 and 7),
  supply_enabled boolean not null,
  live_sales_enabled boolean not null,
  customer_experience_enabled boolean not null
);

create table public.economy_settings (
  id integer primary key default 1 check (id = 1),
  purchasing_power numeric not null check (purchasing_power between 0.5 and 3),
  construction_cost numeric not null check (construction_cost between 0.5 and 2),
  operating_cost numeric not null check (operating_cost between 0.5 and 2),
  service_capacity numeric not null check (service_capacity between 0.5 and 2),
  population_growth numeric not null check (population_growth between 0.01 and 0.5),
  tax_rate numeric not null check (tax_rate between 0 and 0.3),
  updated_at timestamptz not null default clock_timestamp()
);

create table public.district_settings (
  district_id integer primary key check (district_id between 0 and 4),
  district_name text not null,
  registration_open boolean not null
);

comment on table public.game_settings is 'Global game configuration. Edit the row with id 1.';
comment on table public.economy_settings is 'Global economic configuration. Edit the row with id 1. Multipliers use 1 for 100%.';
comment on column public.economy_settings.population_growth is 'Rate as a fraction, for example 0.14 for 14%.';
comment on column public.economy_settings.tax_rate is 'Rate as a fraction, for example 0.10 for 10%.';
comment on column public.economy_settings.updated_at is 'Set by the database when economy settings change.';
comment on column public.district_settings.registration_open is 'Allows new registrations while there is an available plot.';

alter table public.game_settings enable row level security;
alter table public.economy_settings enable row level security;
alter table public.district_settings enable row level security;
revoke all on public.game_settings, public.economy_settings, public.district_settings from public, anon, authenticated, service_role;
grant select, insert on public.game_settings, public.economy_settings, public.district_settings to service_role;

create function public.plaza_timestamp_economy_settings_v1()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (to_jsonb(new) - 'updated_at') is distinct from (to_jsonb(old) - 'updated_at') then
    new.updated_at := clock_timestamp();
  else
    new.updated_at := old.updated_at;
  end if;
  return new;
end;
$$;

revoke all on function public.plaza_timestamp_economy_settings_v1() from public, anon, authenticated;

create trigger plaza_timestamp_economy_settings
before update on public.economy_settings
for each row execute function public.plaza_timestamp_economy_settings_v1();

-- Read the settings and world revision from the same database snapshot.
create function public.plaza_read_world_settings_v1()
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'world', (select jsonb_build_object('revision', revision, 'state', state) from public.plaza_world_v1 where id = 1),
    'game', (select to_jsonb(g) from public.game_settings g where id = 1),
    'economy', (select to_jsonb(e) from public.economy_settings e where id = 1),
    'districts', coalesce((select jsonb_agg(d order by d.district_id) from public.district_settings d), '[]'::jsonb)
  );
$$;

-- Populate all tables together. Concurrent initialization preserves the first committed settings.
create function public.plaza_seed_settings_v1(initial_game jsonb, initial_economy jsonb, initial_districts jsonb)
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
    initial_economy || jsonb_build_object('id', 1, 'updated_at', clock_timestamp())
  )
  on conflict (id) do nothing;

  insert into public.district_settings
  select * from jsonb_populate_recordset(null::public.district_settings, initial_districts)
  on conflict (district_id) do nothing;
$$;

revoke all on function public.plaza_read_world_settings_v1(), public.plaza_seed_settings_v1(jsonb, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.plaza_read_world_settings_v1(), public.plaza_seed_settings_v1(jsonb, jsonb, jsonb) to service_role;
