-- Diagnostics only. Run each SELECT separately in SQL Editor.
-- No credentials, no account details, no mutation.
select revision, updated_at from public.plaza_world_v1 where id=1;

-- If the signal table does not exist, install AKBAR migration 0002 first.
select revision from public.plaza_signal_v1 where id=1;
select schemaname, tablename from pg_publication_tables
where pubname='supabase_realtime' and schemaname='public'
  and tablename in ('plaza_signal_v1','plaza_world_v1');
-- Expect signal only, never world.

-- Run these only after pg_cron has been enabled.
select jobid, jobname, schedule, active from cron.job where jobname='plaza-world-minute';
select r.status, r.start_time, r.end_time from cron.job_run_details r
join cron.job j on j.jobid=r.jobid where j.jobname='plaza-world-minute'
order by r.start_time desc limit 10;
-- A successful job run does not prove HTTP success; inspect Edge Function logs too.
