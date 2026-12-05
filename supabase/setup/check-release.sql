-- Run in SQL Editor, one SELECT at a time. Read-only; no credentials or player data.
-- Expected: world table RLS true and anon/authenticated cannot read or write it.
select c.relname, c.relrowsecurity as rls_enabled,
       has_table_privilege('anon', c.oid, 'SELECT') as anon_read,
       has_table_privilege('authenticated', c.oid, 'SELECT') as user_read,
       has_table_privilege('authenticated', c.oid, 'INSERT') as user_insert,
       has_table_privilege('authenticated', c.oid, 'UPDATE') as user_update,
       has_table_privilege('authenticated', c.oid, 'DELETE') as user_delete
from pg_class c join pg_namespace n on n.oid=c.relnamespace
where n.nspname='public' and c.relname in ('plaza_world_v1','plaza_signal_v1');
-- Expected: only plaza_signal_v1 (not the private world row).
select tablename from pg_publication_tables
where pubname='supabase_realtime' and schemaname='public'
  and tablename in ('plaza_world_v1','plaza_signal_v1');
-- Check revision and last write; never select the state column for screenshots.
select revision, updated_at from public.plaza_world_v1 where id=1;
-- Check installed extensions. Run the following Cron queries only if installed.
select extname from pg_extension where extname in ('pg_cron','pg_net');
select jobid, jobname, schedule, active from cron.job where jobname='plaza-world-minute';
select r.status,r.start_time,r.end_time from cron.job_run_details r
join cron.job j on j.jobid=r.jobid where j.jobname='plaza-world-minute'
order by r.start_time desc limit 10;
-- Job success confirms SQL ran, not HTTP success; check Edge Function invocations separately.
