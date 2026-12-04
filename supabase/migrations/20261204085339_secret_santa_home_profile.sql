-- Home metadata only: no recipient, assignment map or reveal mutation.
begin;
create or replace function fc_api.my_shared_game(p_game_id uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare uid uuid:=fc_private.verified_user(); result jsonb; begin
  select jsonb_build_object('id',s.game_id,'name',s.name,
    'phase',case when t.unlocked_at is not null then 'ready' when t.drawn_at is not null then 'waiting_unlock' else 'waiting_draw' end,
    'revealed',t.unlocked_at is not null and exists(select 1 from fc_private.secret_reveals r where r.game_id=s.game_id and r.giver_id=a.participant_id))
    into result from fc_private.simulations s join fc_private.simulation_accounts a on a.game_id=s.game_id
    join fc_private.simulation_invitations i on i.game_id=s.game_id
    left join fc_private.secret_state t on t.game_id=s.game_id
    where s.game_id=p_game_id and s.edition_id=2026 and a.user_id=uid;
  if result is null then raise exception 'Game membership required' using errcode='42501'; end if;
  return result;
end $$;

create function fc_api.my_secret_home() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare uid uuid:=fc_private.verified_user(); result jsonb; begin
  select jsonb_build_object('id',g.id,'name','Secret Santa',
    'phase',case when t.unlocked_at is not null then 'ready' when t.drawn_at is not null then 'waiting_unlock' else 'waiting_draw' end,
    'revealed',t.unlocked_at is not null and exists(select 1 from fc_private.secret_reveals r where r.game_id=g.id and r.giver_id=uid))
    into result from fc_private.games g join fc_private.participations p on p.game_id=g.id and p.edition_id=g.edition_id
    left join fc_private.secret_state t on t.game_id=g.id
    where g.edition_id=2026 and g.kind='official' and p.user_id=uid;
  if result is null then raise exception 'Game membership required' using errcode='42501'; end if;
  return result;
end $$;
revoke all on function fc_api.my_shared_game(uuid),fc_api.my_secret_home() from public,anon,authenticated,service_role;
grant execute on function fc_api.my_shared_game(uuid),fc_api.my_secret_home() to authenticated;
commit;
