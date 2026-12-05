-- Single authoritative world row. Clients have no table privileges.
create table if not exists public.plaza_world_v1 (
  id integer primary key check (id = 1),
  revision bigint not null default 0,
  state jsonb not null check (jsonb_typeof(state) = 'object'),
  updated_at timestamptz not null default now()
);
alter table public.plaza_world_v1 enable row level security;
revoke all on public.plaza_world_v1 from public, anon, authenticated;
grant select, insert, update on public.plaza_world_v1 to service_role;
-- Edge function initializes the row on first authorized call. No reset or delete migration.
