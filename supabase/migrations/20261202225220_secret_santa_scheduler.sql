-- A database-local job works independently from Vercel/browser uptime, without HTTP secrets.
-- Requires Supabase PostgreSQL with pg_cron available (also verified on the isolated stack).
begin;
create extension if not exists pg_cron with schema pg_catalog;
select cron.schedule('fanta-claus-secret-santa','* * * * *','select fc_private.run_due_secret_draws();');
commit;
