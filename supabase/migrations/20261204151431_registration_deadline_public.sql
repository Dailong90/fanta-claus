-- Public registration metadata only. No participant, assignment or Auth data.
begin;
create or replace function fc_api.edition_status() returns jsonb
language sql volatile security definer set search_path = '' as $$
  select jsonb_build_object(
    'editionId',e.id,
    'active',e.activated_at is not null,
    'registrationsOpen',fc_private.registration_allowed(),
    'closesAt',c.registration_closes_at)
    || case when fc_private.local_rehearsal_enabled() then '{"localRehearsal":true}'::jsonb else '{}'::jsonb end
  from fc_private.editions e
  join fc_private.games g on g.edition_id=e.id and g.kind='official'
  join fc_private.game_config c on c.game_id=g.id
  where e.id=2026;
$$;
-- CREATE OR REPLACE retains the existing owner and EXECUTE ACL.
commit;
