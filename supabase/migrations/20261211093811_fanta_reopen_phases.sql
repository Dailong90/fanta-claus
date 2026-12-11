begin;
-- Preserve the existing command unchanged, including the behaviour of other admins.
alter function fc_api.fanta_command(uuid,integer,text,jsonb) set schema fc_private;
alter function fc_private.fanta_command(uuid,integer,text,jsonb) rename to fanta_command_phase_base;
revoke all on function fc_private.fanta_command_phase_base(uuid,integer,text,jsonb) from public,anon,authenticated,service_role;

create function fc_api.fanta_command(p_game_id uuid,p_revision integer,p_action text,p_payload jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare c fc_private.fanta_config;target text;phase_time timestamptz;begin
  if p_action is distinct from 'phase' then
    return fc_private.fanta_command_phase_base(p_game_id,p_revision,p_action,p_payload);
  end if;
  if p_revision is null then raise exception 'Version required' using errcode='22023';end if;
  -- Identity, current admin role, ownership and revision are verified under one row lock.
  perform fc_private.fanta_require(p_game_id,p_revision);
  if not fc_private.fanta_preview_enabled(p_game_id) then raise exception 'Private preview required' using errcode='42501';end if;
  if jsonb_typeof(p_payload) is distinct from 'object' then raise exception 'Object required' using errcode='22023';end if;
  if (select count(*) from jsonb_object_keys(p_payload))<>1 or jsonb_typeof(p_payload->'phase') is distinct from 'string' then
    raise exception 'Phase required' using errcode='22023';end if;
  target:=p_payload->>'phase';
  if target not in ('setup','teams','waiting_votes','votes','closed') then raise exception 'Invalid phase' using errcode='22023';end if;
  if fc_private.fanta_phase(p_game_id)=target then return fc_api.fanta_detail(p_game_id);end if;
  select * into strict c from fc_private.fanta_config where game_id=p_game_id;
  -- Restart the chosen window at its existing start; never rewrite the calendar.
  phase_time:=case target when 'setup' then c.team_opens_at-interval '1 second'
    when 'teams' then c.team_opens_at when 'closed' then c.voting_closes_at else c.team_closes_at end;
  if target='votes' then
    -- Explicitly requested rehearsal reset: teams, gifts and configuration are retained.
    delete from fc_private.fanta_ballots where game_id=p_game_id;
    delete from fc_private.fanta_votes where game_id=p_game_id;
  end if;
  update fc_private.fanta_config set frozen_at=phase_time,published=false,published_scores=null,
    voting_unlocked_at=case when target='votes' then phase_time when target='closed' then c.voting_unlocked_at else null end,
    revision=revision+1 where game_id=p_game_id;
  return fc_api.fanta_detail(p_game_id);
exception
  when check_violation or not_null_violation or datetime_field_overflow or numeric_value_out_of_range then
    raise exception 'Invalid phase data' using errcode='22023';
end $$;
revoke all on function fc_api.fanta_command(uuid,integer,text,jsonb) from public,anon,authenticated,service_role;
grant execute on function fc_api.fanta_command(uuid,integer,text,jsonb) to authenticated;
notify pgrst,'reload schema';
commit;
