-- Run AFTER deployment and after storing secrets in Vault (see README).
-- Requires pg_cron, pg_net and Vault. This file contains no credentials.
select cron.schedule('plaza-world-minute', '* * * * *', $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name='plaza_url') || '/functions/v1/plaza-world',
    headers := jsonb_build_object('Content-Type','application/json','x-plaza-cron',(select decrypted_secret from vault.decrypted_secrets where name='plaza_cron_secret')),
    body := '{"action":"tick"}'::jsonb,
    timeout_milliseconds := 15000
  );
$$);
