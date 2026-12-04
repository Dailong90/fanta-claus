-- Function-only recovery: preserves all game/Auth rows, grants and RLS.
-- Apply only as an explicitly authorized production recovery, never automatically.
begin;
create or replace function fc_api.edition_status() returns jsonb
language sql volatile security definer set search_path = '' as $$
  select jsonb_build_object('editionId',e.id,'active',e.activated_at is not null,'registrationsOpen',fc_private.registration_allowed())
    || case when fc_private.local_rehearsal_enabled() then '{"localRehearsal":true}'::jsonb else '{}'::jsonb end
    from fc_private.editions e where e.id=2026;
$$;
commit;
