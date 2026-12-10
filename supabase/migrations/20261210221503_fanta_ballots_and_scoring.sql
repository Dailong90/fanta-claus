-- Creator-private trials only. Official game, Auth and Secret Santa remain untouched.
begin;
alter table fc_private.fanta_config add column voting_unlocked_at timestamptz check(isfinite(voting_unlocked_at));
alter table fc_private.fanta_config add column published_scores jsonb;
create function fc_private.fanta_preview_enabled(p_game uuid) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from fc_private.fanta_config where game_id=p_game and created_by='c673253e-8eff-47da-a031-f24dfc976202'::uuid);
$$;
revoke all on function fc_private.fanta_preview_enabled(uuid) from public,anon,authenticated,service_role;
-- Preserve already-published private results before changing the formula.
update fc_private.fanta_config c set published_scores=fc_private.fanta_scores(c.game_id) where published and fc_private.fanta_preview_enabled(c.game_id);
create table fc_private.fanta_ballots (
  game_id uuid not null,voter_id uuid not null,confirmed_at timestamptz not null check(isfinite(confirmed_at)),
  primary key(game_id,voter_id),
  foreign key(game_id,voter_id) references fc_private.fanta_participants(game_id,id) on delete cascade
);
alter table fc_private.fanta_ballots enable row level security;
alter table fc_private.fanta_ballots force row level security;
revoke all on fc_private.fanta_ballots from public,anon,authenticated,service_role;
create or replace function fc_private.fanta_phase(p_game uuid) returns text
language sql stable security definer set search_path='' as $$
  select case when published then 'published' when frozen_at<team_opens_at then 'setup'
    when frozen_at<team_closes_at then 'teams' when frozen_at>=voting_closes_at then 'closed'
    when not fc_private.fanta_preview_enabled(p_game) then 'votes'
    when voting_unlocked_at is null then 'waiting_votes' else 'votes' end
  from fc_private.fanta_config where game_id=p_game;
$$;
create or replace function fc_private.fanta_vote(p_game uuid,p_voter uuid,p_code text,p_target uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
  if exists(select 1 from fc_private.fanta_ballots where game_id=p_game and voter_id=p_voter) then raise exception 'Ballot confirmed' using errcode='PT423';end if;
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
    select g.giver_id,(case when fc_private.fanta_preview_enabled(p_game) then coalesce(max(c.points) filter(where c.points>0),0)+coalesce(min(c.points) filter(where c.points<0),0) else max(c.points) end)+g.bonus points from fc_private.fanta_gifts g
    join fc_private.fanta_gift_categories x using(game_id,giver_id)
    join fc_private.fanta_categories c on c.game_id=x.game_id and c.id=x.category_id
    where g.game_id=p_game group by g.giver_id,g.bonus
  ), counts as (
    select v.code,v.target_id,count(*) votes from fc_private.fanta_votes v where v.game_id=p_game and (not fc_private.fanta_preview_enabled(p_game) or exists(select 1 from fc_private.fanta_ballots b where b.game_id=v.game_id and b.voter_id=v.voter_id)) group by v.code,v.target_id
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
  select coalesce((select published_scores from fc_private.fanta_config where game_id=p_game and published),jsonb_build_object(
    'teams',coalesce((select jsonb_agg(jsonb_build_object('ownerId',t.owner_id,'points',t.points,'members',
      (select jsonb_agg(jsonb_build_object('id',m.id,'points',m.points,'captain',coalesce(m.captain,false)) order by m.id) from member m where m.owner_id=t.owner_id)) order by t.points desc,t.owner_id) from totals t),'[]'::jsonb),
    'winners',coalesce((select jsonb_agg(jsonb_build_object('code',w.code,'participantId',w.target_id,'votes',w.votes,'points',w.points) order by w.code,w.target_id) from winners w),'[]'::jsonb)));
$$;

alter function fc_api.fanta_detail(uuid) set schema fc_private;
alter function fc_private.fanta_detail(uuid) rename to fanta_detail_base;
revoke all on function fc_private.fanta_detail_base(uuid) from public,anon,authenticated,service_role;
create function fc_api.fanta_detail(p_game_id uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare result jsonb;begin
  result:=fc_private.fanta_detail_base(p_game_id);
  return result||jsonb_build_object('votingUnlocked',exists(select 1 from fc_private.fanta_config where game_id=p_game_id and voting_unlocked_at is not null),
    'ballots',coalesce((select jsonb_agg(jsonb_build_object('voterId',voter_id,'confirmedAt',confirmed_at) order by voter_id) from fc_private.fanta_ballots where game_id=p_game_id),'[]'::jsonb));
end $$;
alter function fc_api.fanta_command(uuid,integer,text,jsonb) set schema fc_private;
alter function fc_private.fanta_command(uuid,integer,text,jsonb) rename to fanta_command_base;
revoke all on function fc_private.fanta_command_base(uuid,integer,text,jsonb) from public,anon,authenticated,service_role;
create function fc_api.fanta_command(p_game_id uuid,p_revision integer,p_action text,p_payload jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare c fc_private.fanta_config;voter uuid;v jsonb;result jsonb;begin
  if p_revision is null then raise exception 'Version required' using errcode='22023';end if;
  perform fc_private.fanta_require(p_game_id,p_revision);
  select * into strict c from fc_private.fanta_config where game_id=p_game_id;
  if jsonb_typeof(p_payload) is distinct from 'object' then raise exception 'Object required' using errcode='22023';end if;
  if c.published then raise exception 'Published trial' using errcode='PT423';end if;
  if not fc_private.fanta_preview_enabled(p_game_id) then
    if p_action in ('open_votes','ballot') then raise exception 'Private preview required' using errcode='42501';end if;
    return fc_private.fanta_command_base(p_game_id,p_revision,p_action,p_payload);
  end if;
  if p_action='open_votes' then
    if p_payload<>'{}'::jsonb then raise exception 'Empty payload required' using errcode='22023';end if;
    if fc_private.fanta_phase(p_game_id)<>'waiting_votes' then raise exception 'Voting cannot open' using errcode='PT423';end if;
    -- Explicit admin unlock is also the agreed confirmation that every gift was delivered.
    update fc_private.fanta_config set voting_unlocked_at=frozen_at,revision=revision+1 where game_id=p_game_id;
  elsif p_action='ballot' then
    if (select count(*) from jsonb_object_keys(p_payload))<>2 or not p_payload?'voterId' or not p_payload?'votes'
      or jsonb_typeof(p_payload->'voterId') is distinct from 'string' or jsonb_typeof(p_payload->'votes') is distinct from 'array' then
      raise exception 'Invalid ballot' using errcode='22023';end if;
    voter:=(p_payload->>'voterId')::uuid;
    if fc_private.fanta_phase(p_game_id)<>'votes' then raise exception 'Votes closed' using errcode='PT423';end if;
    if exists(select 1 from fc_private.fanta_ballots where game_id=p_game_id and voter_id=voter) then raise exception 'Ballot confirmed' using errcode='PT423';end if;
    if jsonb_array_length(p_payload->'votes')<>3 or (select count(distinct x->>'code') from jsonb_array_elements(p_payload->'votes') x)<>3 then raise exception 'Three votes required' using errcode='22023';end if;
    for v in select value from jsonb_array_elements(p_payload->'votes') loop
      if jsonb_typeof(v) is distinct from 'object' then raise exception 'Invalid vote' using errcode='22023';end if;
      if (select count(*) from jsonb_object_keys(v))<>2 or jsonb_typeof(v->'code') is distinct from 'string' or jsonb_typeof(v->'targetId') is distinct from 'string' then raise exception 'Invalid vote' using errcode='22023';end if;
      perform fc_private.fanta_vote(p_game_id,voter,v->>'code',(v->>'targetId')::uuid);
    end loop;
    insert into fc_private.fanta_ballots values(p_game_id,voter,c.frozen_at);
    update fc_private.fanta_config set revision=revision+1 where game_id=p_game_id;
  else
    if p_action='schedule' and c.voting_unlocked_at is not null then raise exception 'Voting already unlocked' using errcode='PT423';end if;
    result:=fc_private.fanta_command_base(p_game_id,p_revision,p_action,p_payload);
    if p_action='generate_votes' then
      insert into fc_private.fanta_ballots select p_game_id,p.id,c.frozen_at from fc_private.fanta_participants p where p.game_id=p_game_id;
      result:=fc_api.fanta_detail(p_game_id);
    elsif p_action='publish' then
      update fc_private.fanta_config set published_scores=result->'scores' where game_id=p_game_id;
    end if;
    return result;
  end if;
  return fc_api.fanta_detail(p_game_id);
exception
  when sqlstate '42501' or sqlstate 'PT409' or sqlstate 'PT423' or sqlstate 'PT422' then raise;
  when foreign_key_violation then raise exception 'Reference missing or in use' using errcode='PT422';
  when invalid_text_representation or invalid_parameter_value or check_violation or not_null_violation then raise exception 'Invalid ballot data' using errcode='22023';
end $$;
revoke all on function fc_api.fanta_detail(uuid),fc_api.fanta_command(uuid,integer,text,jsonb) from public,anon,authenticated,service_role;
grant execute on function fc_api.fanta_detail(uuid),fc_api.fanta_command(uuid,integer,text,jsonb) to authenticated;
notify pgrst,'reload schema';
commit;
