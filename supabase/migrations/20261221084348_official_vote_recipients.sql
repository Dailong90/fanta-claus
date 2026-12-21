begin;
-- Serialize the cutover with ballot submission; never reinterpret an existing ballot.
-- Recovery: stop submissions and preserve ballots. Restoring the previous functions
-- is safe only while no recipient ballots exist; otherwise agree a separate recovery.
do $$ declare c fc_private.fanta_official_config; begin
  select * into c from fc_private.fanta_official_config where edition_id=2026 for update;
  if c.id is null then raise exception 'Official game missing'; end if;
  perform 1 from fc_private.fanta_official_voting where fanta_id=c.id for update;
  if exists(select 1 from fc_private.fanta_official_ballots where fanta_id=c.id) then raise exception 'Existing ballots require a separate decision'; end if;
end $$;
alter table fc_private.fanta_official_votes drop constraint fanta_official_votes_check;
revoke execute on function fc_api.fanta_official_ballot_submit(integer,jsonb) from authenticated;
create function fc_api.fanta_official_recipient_ballot_submit(p_revision integer,p_votes jsonb) returns jsonb
language plpgsql volatile security definer set search_path='' as $$
declare u uuid:=fc_private.verified_user(); c fc_private.fanta_official_config; v fc_private.fanta_official_voting; item jsonb; target uuid;
begin
  select * into c from fc_private.fanta_official_config where edition_id=2026 for update;
  select * into v from fc_private.fanta_official_voting where fanta_id=c.id for update;
  if v.opened_at is null or v.closes_at<=clock_timestamp() or c.team_closes_at>clock_timestamp() then raise exception 'Voting closed' using errcode='PT423'; end if;
  if p_revision is null or p_revision<>v.revision then raise exception 'Stale revision' using errcode='PT409'; end if;
  if not exists(select 1 from fc_private.fanta_official_teams where fanta_id=c.id and owner_id=u and cardinality(members)=7 and captain_id is not null) then raise exception 'Valid team required' using errcode='42501'; end if;
  if exists(select 1 from fc_private.fanta_official_ballots where fanta_id=c.id and voter_id=u) then raise exception 'Ballot confirmed' using errcode='PT409'; end if;
  if jsonb_typeof(p_votes) is distinct from 'array' or jsonb_array_length(p_votes)<>3 or (select count(distinct value->>'code') from jsonb_array_elements(p_votes))<>3 then raise exception 'Invalid ballot' using errcode='22023'; end if;
  insert into fc_private.fanta_official_ballots(fanta_id,voter_id) values(c.id,u);
  for item in select value from jsonb_array_elements(p_votes) loop
    if jsonb_typeof(item) is distinct from 'object' or (select count(*) from jsonb_object_keys(item))<>2 or jsonb_typeof(item->'code') is distinct from 'string' or jsonb_typeof(item->'targetId') is distinct from 'string' or item->>'code' not in ('best_wrapping','worst_wrapping','most_fitting') then raise exception 'Invalid vote' using errcode='22023'; end if;
    target:=(item->>'targetId')::uuid;
    if not exists(select 1 from fc_private.secret_roster r where r.game_id=c.source_game_id and r.participant_id=target) then raise exception 'Invalid target' using errcode='22023'; end if;
    insert into fc_private.fanta_official_votes values(c.id,u,item->>'code',target);
  end loop;
  return fc_private.fanta_official_voting_view(u);
end $$;
create or replace function fc_api.fanta_official_score_calculate() returns jsonb
language plpgsql volatile security definer set search_path='' as $$
declare c fc_private.fanta_official_config; v fc_private.fanta_official_voting; t record;
  v_votes jsonb; team_votes jsonb; teams jsonb:='[]'::jsonb; people jsonb; fingerprint text;
begin
  if not fc_private.is_edition_admin(2026) then raise exception 'Admin required' using errcode='42501'; end if;
  -- The same locks serialize teams, ballots, rule changes and gift corrections.
  select * into c from fc_private.fanta_official_config where edition_id=2026 for update;
  if c.id is null or c.team_closes_at is null or c.team_closes_at>clock_timestamp() then raise exception 'Teams not closed' using errcode='PT423'; end if;
  perform 1 from fc_private.fanta_official_registry where source_game_id=c.source_game_id for update;
  if not found then raise exception 'Registry not available' using errcode='PT423'; end if;
  select * into v from fc_private.fanta_official_voting where fanta_id=c.id for update;
  if v.opened_at is null or v.closes_at>clock_timestamp() then raise exception 'Voting not closed' using errcode='PT423'; end if;
  if not exists(select 1 from fc_private.secret_roster where game_id=c.source_game_id)
    or exists(select 1 from fc_private.secret_roster r where r.game_id=c.source_game_id
      and not exists(select 1 from fc_private.secret_assignments a join fc_private.fanta_official_gifts g
        on g.source_game_id=a.game_id and g.giver_id=a.giver_id where a.game_id=r.game_id and a.receiver_id=r.participant_id))
    then raise exception 'Gift registry incomplete' using errcode='PT423'; end if;
  if not exists(select 1 from fc_private.fanta_official_teams where fanta_id=c.id and cardinality(members)=7 and captain_id is not null)
    then raise exception 'No complete teams' using errcode='PT423'; end if;
  with counts as (
    select code,target_id,count(*) n from fc_private.fanta_official_votes where fanta_id=c.id group by code,target_id
  ), winners as (
    select x.code,x.target_id from counts x where x.n=(select max(y.n) from counts y where y.code=x.code)
  ), values_by_person as (
    select r.participant_id,coalesce(sum(case w.code when 'best_wrapping' then v.best_points when 'worst_wrapping' then v.worst_points when 'most_fitting' then v.fitting_points end),0) points
    from fc_private.secret_roster r left join fc_private.secret_assignments a on a.game_id=r.game_id and a.giver_id=r.participant_id left join winners w on w.target_id=a.receiver_id
    where r.game_id=c.source_game_id group by r.participant_id
  ) select jsonb_object_agg(participant_id::text,points) into v_votes from values_by_person;
  select jsonb_agg(jsonb_build_object('id',r.participant_id,'giftPoints',fc_private.fanta_official_gift_points(c.source_game_id,r.participant_id),
    'votePoints',(v_votes->>r.participant_id::text)::numeric) order by r.participant_id) into people
    from fc_private.secret_roster r where r.game_id=c.source_game_id;
  for t in select owner_id,members from fc_private.fanta_official_teams
    where fanta_id=c.id and cardinality(members)=7 and captain_id is not null order by owner_id loop
    select jsonb_object_agg(id::text,(v_votes->>id::text)::numeric) into team_votes from unnest(t.members) m(id);
    teams:=teams||jsonb_build_array(jsonb_build_object('ownerId',t.owner_id,'score',fc_private.fanta_official_team_score(c.id,t.owner_id,team_votes)));
  end loop;
  fingerprint:=fc_private.fanta_official_score_fingerprint(c.id);
  insert into fc_private.fanta_official_score_snapshots(fanta_id,source_fingerprint,results)
    values(c.id,fingerprint,jsonb_build_object('participants',people,'teams',teams))
  on conflict(fanta_id) do update set source_fingerprint=excluded.source_fingerprint,results=excluded.results,calculated_at=clock_timestamp();
  return jsonb_build_object('calculated',true,'current',true);
end $$;
create or replace function fc_api.fanta_official_results_preview() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  c fc_private.fanta_official_config; s fc_private.fanta_official_score_snapshots;
  v fc_private.fanta_official_voting; g fc_private.fanta_official_gifts;
  person jsonb; team jsonb; member jsonb; entry record; rule record; award record;
  participants jsonb:='[]'::jsonb; teams jsonb:='[]'::jsonb; members jsonb; details jsonb; bonuses jsonb;
  v_id uuid; v_owner_id uuid; captain_id uuid; team_ids uuid[]; v_sum numeric;
  pre numeric; clone numeric; contribution numeric; adjustment numeric; v_tombola numeric; v_reciprocal numeric;
  v_complete bigint; v_categories bigint; v_pairs bigint; expected jsonb; team_votes jsonb;
begin
  if auth.uid() is distinct from 'c673253e-8eff-47da-a031-f24dfc976202'::uuid
    or not coalesce(fc_private.is_edition_admin(2026),false) then raise exception 'Admin required' using errcode='42501';end if;
  select * into c from fc_private.fanta_official_config where edition_id=2026;
  select * into s from fc_private.fanta_official_score_snapshots where fanta_id=c.id;
  if s.fanta_id is null or not (s.results ? 'mvp') or s.source_fingerprint is distinct from fc_private.fanta_official_score_fingerprint(c.id)
    then raise exception 'Calculation unavailable or stale' using errcode='PT423';end if;
  if jsonb_typeof(s.results->'participants') is distinct from 'array' or jsonb_typeof(s.results->'teams') is distinct from 'array'
    or s.results->'mvp' is distinct from fc_private.fanta_official_mvp(s.results->'participants')
    then raise exception 'Invalid calculation' using errcode='PT423';end if;
  select * into v from fc_private.fanta_official_voting where fanta_id=c.id;

  for person in select value from jsonb_array_elements(s.results->'participants') loop
    v_id:=(person->>'id')::uuid; details:='[]'::jsonb;v_sum:=0;
    select * into g from fc_private.fanta_official_gifts where source_game_id=c.source_game_id and giver_id=v_id;
    if not found then raise exception 'Missing gift' using errcode='PT423';end if;
    if g.delivery='not_delivered' then
      select * into rule from fc_private.fanta_official_rules where source_game_id=c.source_game_id and rule_key='grinch' and active;
      if found then details:=details||jsonb_build_array(jsonb_build_object('label',rule.label,'points',rule.points));v_sum:=v_sum+rule.points;end if;
    else
      for rule in select r.label,r.points from fc_private.fanta_official_rules r where r.source_game_id=c.source_game_id and r.active and
        (r.rule_key=g.category_key or r.rule_key=any(g.malus_keys) or (r.rule_key='greeting-card' and r.rule_key=any(g.manual_special_keys)))
        order by case r.kind when 'category' then 0 when 'malus' then 1 else 2 end,r.sort_order,r.rule_key loop
        details:=details||jsonb_build_array(jsonb_build_object('label',rule.label,'points',rule.points));v_sum:=v_sum+rule.points;
      end loop;
    end if;
    if v_sum is distinct from (person->>'giftPoints')::numeric then raise exception 'Gift details mismatch' using errcode='PT423';end if;
    for award in select * from (values ('best_wrapping',v.best_label,v.best_points),('worst_wrapping',v.worst_label,v.worst_points),('most_fitting',v.fitting_label,v.fitting_points)) a(code,label,points) loop
      if exists(with counts as (select target_id,count(*) n from fc_private.fanta_official_votes where fanta_id=c.id and code=award.code group by target_id)
        select 1 from counts x join fc_private.secret_assignments a on a.game_id=c.source_game_id and a.receiver_id=x.target_id where a.giver_id=v_id and x.n=(select max(n) from counts)) then
        details:=details||jsonb_build_array(jsonb_build_object('label',award.label,'points',award.points));v_sum:=v_sum+award.points;
      end if;
    end loop;
    if v_sum is distinct from (person->>'giftPoints')::numeric+(person->>'votePoints')::numeric then raise exception 'Vote details mismatch' using errcode='PT423';end if;
    select jsonb_build_object('id',p.user_id,'firstName',p.first_name,'lastName',p.last_name,'avatarId',p.avatar_id,
      'points',v_sum,'details',details,'mvp',(s.results->'mvp'->'winners') ? v_id::text) into expected
      from fc_private.profiles p where p.user_id=v_id;
    if expected is null then raise exception 'Missing participant' using errcode='PT423';end if;
    participants:=participants||jsonb_build_array(expected);
  end loop;

  for team in select value from jsonb_array_elements(s.results->'teams') loop
    v_owner_id:=(team->>'ownerId')::uuid;
    select t.captain_id,t.members into captain_id,team_ids from fc_private.fanta_official_teams t where t.fanta_id=c.id and t.owner_id=v_owner_id;
    if not found then raise exception 'Missing team' using errcode='PT423';end if;
    select jsonb_object_agg(id::text,(select (p->>'votePoints')::numeric from jsonb_array_elements(s.results->'participants') p where p->>'id'=id::text))
      into team_votes from unnest(team_ids) x(id);
    if team->'score' is distinct from fc_private.fanta_official_team_score(c.id,v_owner_id,team_votes) then raise exception 'Team score mismatch' using errcode='PT423';end if;
    members:='[]'::jsonb;
    for member in select value from jsonb_array_elements(team->'score'->'members') loop
      v_id:=(member->>'id')::uuid;clone:=(member->>'clonePoints')::numeric;contribution:=(member->>'contribution')::numeric;
      pre:=((member->>'giftPoints')::numeric+(member->>'votePoints')::numeric+clone)*case when v_id=captain_id then 1.5 else 1 end;
      adjustment:=case when pre>0 and contribution=0 then -pre else 0 end;
      if contribution is distinct from pre+adjustment then raise exception 'Member score mismatch' using errcode='PT423';end if;
      select jsonb_build_object('id',p.user_id,'firstName',p.first_name,'lastName',p.last_name,'avatarId',p.avatar_id,
        'individualPoints',(member->>'giftPoints')::numeric+(member->>'votePoints')::numeric,'clonePoints',clone,
        'captain',v_id=captain_id,'patatrac',adjustment,'contribution',contribution) into expected from fc_private.profiles p where p.user_id=v_id;
      if expected is null then raise exception 'Missing team member' using errcode='PT423';end if;
      members:=members||jsonb_build_array(expected);
    end loop;
    bonuses:='[]'::jsonb;v_sum:=0;
    select count(*) filter(where delivery='delivered'),count(distinct category_key) filter(where delivery='delivered') into v_complete,v_categories
      from fc_private.fanta_official_gifts where source_game_id=c.source_game_id and giver_id=any(team_ids);
    select points into v_tombola from fc_private.fanta_official_rules where source_game_id=c.source_game_id and rule_key='tombola' and active;
    if found and v_complete=7 and v_categories=7 then
      select label into entry from fc_private.fanta_official_rules where source_game_id=c.source_game_id and rule_key='tombola';
      bonuses:=bonuses||jsonb_build_array(jsonb_build_object('label',entry.label,'points',v_tombola));v_sum:=v_sum+v_tombola;
    end if;
    select points into v_reciprocal from fc_private.fanta_official_rules where source_game_id=c.source_game_id and rule_key='reciprocal-love' and active;
    if found then
      select count(*) into v_pairs from fc_private.secret_assignments a
        join fc_private.secret_assignments b on b.game_id=a.game_id and b.giver_id=a.receiver_id and b.receiver_id=a.giver_id
        join fc_private.fanta_official_gifts ga on ga.source_game_id=a.game_id and ga.giver_id=a.giver_id and ga.delivery='delivered'
        join fc_private.fanta_official_gifts gb on gb.source_game_id=b.game_id and gb.giver_id=b.giver_id and gb.delivery='delivered'
        where a.game_id=c.source_game_id and a.giver_id=any(team_ids) and a.receiver_id=any(team_ids) and a.giver_id<b.giver_id;
      if v_pairs>0 then
        select label into entry from fc_private.fanta_official_rules where source_game_id=c.source_game_id and rule_key='reciprocal-love';
        bonuses:=bonuses||jsonb_build_array(jsonb_build_object('label',entry.label,'points',v_pairs*v_reciprocal));v_sum:=v_sum+v_pairs*v_reciprocal;
      end if;
    end if;
    if v_sum is distinct from (team->'score'->>'teamBonus')::numeric then raise exception 'Team bonus mismatch' using errcode='PT423';end if;
    select jsonb_build_object('ownerId',p.user_id,'firstName',p.first_name,'lastName',p.last_name,'avatarId',p.avatar_id,
      'points',(team->'score'->>'total')::numeric,'members',members,'bonuses',bonuses) into expected from fc_private.profiles p where p.user_id=v_owner_id;
    if expected is null then raise exception 'Missing owner' using errcode='PT423';end if;
    teams:=teams||jsonb_build_array(expected);
  end loop;
  return jsonb_build_object('participants',participants,'teams',teams,
    'cloneLabel',(select label from fc_private.fanta_official_rules where source_game_id=c.source_game_id and rule_key='clones'),
    'patatracLabel',(select label from fc_private.fanta_official_rules where source_game_id=c.source_game_id and rule_key='broken-gift'));
end $$;
revoke all on function fc_api.fanta_official_recipient_ballot_submit(integer,jsonb) from public,anon,authenticated,service_role;
grant execute on function fc_api.fanta_official_recipient_ballot_submit(integer,jsonb) to authenticated;
notify pgrst,'reload schema';
commit;
