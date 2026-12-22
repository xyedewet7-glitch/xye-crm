-- Calls the website's jobs with the token kept in Vault. Times are UTC: the
-- morning job runs at 7:30 and 8:30, and the website only sends it when it is
-- 8am in Dublin, so it stays at 8:30 all year.
create extension if not exists pg_net;
create extension if not exists pg_cron;

create or replace function private.call_website_job(p_path text) returns void
language sql security definer set search_path = '' as $$
  select net.http_post(
    url := 'https://www.northdesk.space/api/jobs/' || p_path,
    headers := jsonb_build_object('Content-Type','application/json','Authorization','Bearer ' ||
      (select decrypted_secret from vault.decrypted_secrets where name = 'northdesk_job_token')),
    body := '{}'::jsonb, timeout_milliseconds := 30000)
$$;
revoke all on function private.call_website_job(text) from public, anon, authenticated;

select cron.schedule('northdesk-morning-email', '30 7,8 * * 1-5', $$select private.call_website_job('morning')$$);
select cron.schedule('northdesk-booking-reminders', '*/10 * * * *', $$select private.call_website_job('reminders')$$);
select cron.schedule('northdesk-tidy', '15 3 * * 0', $$delete from cron.job_run_details where end_time < now() - interval '14 days'$$);
