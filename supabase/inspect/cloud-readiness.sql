-- Run in the Supabase Dashboard SQL Editor. Read-only; no user rows or secrets.
-- This availability check does not replace preflight.sql or a verified backup.
select jsonb_build_object(
  'schemas', coalesce((
    select jsonb_agg(nspname order by nspname)
    from pg_namespace where nspname in ('fc_api', 'fc_private')
  ), '[]'::jsonb),
  'tables_2026', coalesce((
    select jsonb_agg(c.relname order by c.relname)
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'fc_private' and c.relkind in ('r', 'p')
  ), '[]'::jsonb),
  'rpc_2026', coalesce((
    select jsonb_agg(p.proname order by p.proname)
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'fc_api'
  ), '[]'::jsonb),
  'auth_guards', coalesce((
    select jsonb_agg(t.tgname order by t.tgname)
    from pg_trigger t join pg_class c on c.oid = t.tgrelid
    join pg_namespace n on n.oid = c.relnamespace
    join pg_proc p on p.oid = t.tgfoid
    join pg_namespace fn on fn.oid = p.pronamespace
    where n.nspname = 'auth' and c.relname = 'users'
      and fn.nspname = 'fc_private' and not t.tgisinternal
  ), '[]'::jsonb),
  'legacy_tables', coalesce((
    select jsonb_agg(c.relname order by c.relname)
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind in ('r', 'p')
      and c.relname in ('players', 'teams', 'gifts', 'categories', 'votes', 'game_settings', 'gift_assignments')
  ), '[]'::jsonb)
) as readiness;
