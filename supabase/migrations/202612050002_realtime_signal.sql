-- Optional, additive migration for 06 AKBAR. No world state or balances are published.
begin;
create table if not exists public.plaza_signal_v1 (
 id integer primary key check (id = 1),
 revision bigint not null default 0 check (revision >= 0)
);
insert into public.plaza_signal_v1(id,revision) values(1,0) on conflict (id) do nothing;
alter table public.plaza_signal_v1 enable row level security;
revoke all on public.plaza_signal_v1 from public, anon, authenticated;
grant select on public.plaza_signal_v1 to authenticated;
grant select, update on public.plaza_signal_v1 to service_role;
drop policy if exists plaza_signal_read on public.plaza_signal_v1;
create policy plaza_signal_read on public.plaza_signal_v1 for select to authenticated using (true);
do $$ begin
 if exists (select 1 from pg_publication where pubname='supabase_realtime')
 and not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='plaza_signal_v1') then
  alter publication supabase_realtime add table public.plaza_signal_v1;
 end if;
end $$;
commit;
