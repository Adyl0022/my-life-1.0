-- Run AFTER push/setup.sql and AFTER the push-send function is deployed with its secrets (see push-send/index.ts).
-- Calls push-send once every minute. Needs the pg_cron, pg_net and Vault features (Database > Extensions in the dashboard).
--
-- 1) Store the shared secret once (use the same value as the PUSH_SECRET secret of the function; replace <the-secret>):
--      select vault.create_secret('<the-secret>', 'push_secret');
-- 2) Then run this:
select cron.schedule(
  'push-send-every-minute',
  '* * * * *',
  $$ select net.http_post(
       url     := 'https://azaomuekgxquxbvsvtvx.supabase.co/functions/v1/push-send',
       headers := jsonb_build_object('Content-Type', 'application/json', 'x-push-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'push_secret')),
       body    := '{}'::jsonb
     ); $$
);
-- To stop it later:  select cron.unschedule('push-send-every-minute');
