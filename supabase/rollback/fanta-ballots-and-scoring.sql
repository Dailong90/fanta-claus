-- Before rollback, export private ballot confirmations: old trials permit vote edits.
begin;
drop function fc_api.fanta_command(uuid,integer,text,jsonb);
alter function fc_private.fanta_command_base(uuid,integer,text,jsonb) rename to fanta_command;
alter function fc_private.fanta_command(uuid,integer,text,jsonb) set schema fc_api;
drop function fc_api.fanta_detail(uuid);
alter function fc_private.fanta_detail_base(uuid) rename to fanta_detail;
alter function fc_private.fanta_detail(uuid) set schema fc_api;
create or replace function fc_private.fanta_phase(p_game uuid) returns text
language sql stable security definer set search_path='' as $$
  select case when published then 'published' when frozen_at<team_opens_at then 'setup'
    when frozen_at<team_closes_at then 'teams' when frozen_at<voting_closes_at then 'votes' else 'closed' end
  from fc_private.fanta_config where game_id=p_game;
$$;
create or replace function fc_private.fanta_vote(p_game uuid,p_voter uuid,p_code text,p_target uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
  if fc_private.fanta_phase(p_game) is distinct from 'votes' then raise exception 'Votes closed' using errcode='PT423';end if;
  if p_voter is null or p_target is null or p_voter=p_target
    or not exists(select 1 from fc_private.fanta_participants where game_id=p_game and id=p_voter)
    or not exists(select 1 from fc_private.fanta_participants where game_id=p_game and id=p_target)
    or not exists(select 1 from fc_private.fanta_awards where game_id=p_game and code=p_code) then
    raise exception 'Invalid vote' using errcode='22023';end if;
  insert into fc_private.fanta_votes values(p_game,p_voter,p_code,p_target)
    on conflict(game_id,voter_id,code) do update set target_id=excluded.target_id;
end $$;
create or replace function fc_private.fanta_scores(p_game uuid) returns jsonb
language sql stable security definer set search_path='' as $$
  with gift as (
    select g.giver_id,max(c.points)+g.bonus points from fc_private.fanta_gifts g
    join fc_private.fanta_gift_categories x using(game_id,giver_id)
    join fc_private.fanta_categories c on c.game_id=x.game_id and c.id=x.category_id
    where g.game_id=p_game group by g.giver_id,g.bonus
  ), counts as (
    select code,target_id,count(*) votes from fc_private.fanta_votes where game_id=p_game group by code,target_id
  ), winners as (
    select c.*,a.points,a.label from counts c join fc_private.fanta_awards a on a.game_id=p_game and a.code=c.code
    where c.votes=(select max(d.votes) from counts d where d.code=c.code)
  ), person as (
    select p.id,coalesce(g.points,0)+coalesce((select sum(w.points) from winners w where w.target_id=p.id),0) points
    from fc_private.fanta_participants p left join gift g on g.giver_id=p.id where p.game_id=p_game
  ), member as (
    select t.owner_id,m.id, p.points * case when t.captain_id=m.id then 1.5 else 1 end points,t.captain_id=m.id captain
    from fc_private.fanta_teams t cross join lateral unnest(t.members) m(id) join person p on p.id=m.id where t.game_id=p_game
  ), totals as (select owner_id,sum(points) points from member group by owner_id)
  select jsonb_build_object(
    'teams',coalesce((select jsonb_agg(jsonb_build_object('ownerId',t.owner_id,'points',t.points,'members',
      (select jsonb_agg(jsonb_build_object('id',m.id,'points',m.points,'captain',coalesce(m.captain,false)) order by m.id) from member m where m.owner_id=t.owner_id)) order by t.points desc,t.owner_id) from totals t),'[]'::jsonb),
    'winners',coalesce((select jsonb_agg(jsonb_build_object('code',w.code,'participantId',w.target_id,'votes',w.votes,'points',w.points) order by w.code,w.target_id) from winners w),'[]'::jsonb));
$$;
drop function fc_private.fanta_preview_enabled(uuid);
drop table fc_private.fanta_ballots;
alter table fc_private.fanta_config drop column voting_unlocked_at,drop column published_scores;
grant execute on function fc_api.fanta_detail(uuid),fc_api.fanta_command(uuid,integer,text,jsonb) to authenticated;
notify pgrst,'reload schema';
commit;
