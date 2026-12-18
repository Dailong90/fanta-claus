begin;

-- No rounding: integer base values and a single captain multiplier yield halves.
alter table fc_private.fanta_official_rules add constraint fanta_official_rule_integer_points
  check (points is null or points=trunc(points));

-- Internal factual gift score. Team effects, votes and publication are separate.
create function fc_private.fanta_official_gift_points(p_game uuid, p_giver uuid) returns numeric
language plpgsql stable security invoker set search_path = '' as $$
declare
  v_gift fc_private.fanta_official_gifts%rowtype;
  v_points numeric := 0;
  v_value numeric;
  v_active boolean;
  v_count bigint;
begin
  select * into v_gift from fc_private.fanta_official_gifts
    where source_game_id=p_game and giver_id=p_giver;
  if not found then raise exception 'Gift registration required' using errcode='PT423'; end if;

  if v_gift.delivery='not_delivered' then
    select points,active into v_value,v_active from fc_private.fanta_official_rules
      where source_game_id=p_game and rule_key='grinch' and kind='special';
    if not found or (v_active and v_value is null) then
      raise exception 'Missing special rule' using errcode='PT423';
    end if;
    return case when v_active then v_value else 0 end;
  end if;

  select points into v_points from fc_private.fanta_official_rules
    where source_game_id=p_game and rule_key=v_gift.category_key and kind='category' and active;
  if not found or v_points is null then raise exception 'Invalid category' using errcode='PT423'; end if;

  select count(r.rule_key),coalesce(sum(r.points),0) into v_count,v_value
    from unnest(v_gift.malus_keys) k
    join fc_private.fanta_official_rules r on r.source_game_id=p_game and r.rule_key=k
      and r.kind='malus' and r.active and r.points is not null;
  if v_count<>cardinality(v_gift.malus_keys) then raise exception 'Invalid malus' using errcode='PT423'; end if;
  v_points:=v_points+v_value;

  if exists(select 1 from unnest(v_gift.manual_special_keys) k where k not in ('greeting-card','broken-gift')) then
    raise exception 'Invalid special selection' using errcode='PT423';
  end if;
  if 'greeting-card'=any(v_gift.manual_special_keys) then
    select points into v_value from fc_private.fanta_official_rules
      where source_game_id=p_game and rule_key='greeting-card' and kind='special' and active;
    if not found or v_value is null then raise exception 'Invalid special rule' using errcode='PT423'; end if;
    v_points:=v_points+v_value;
  end if;
  return v_points;
end $$;

revoke all on function fc_private.fanta_official_gift_points(uuid,uuid) from public, anon, authenticated, service_role;

-- Internal team calculation: vote totals must be supplied by a future trusted
-- official voting flow. There is deliberately no public scoring RPC here.
create function fc_private.fanta_official_team_score(p_fanta uuid, p_owner uuid, p_vote_points jsonb) returns jsonb
language plpgsql stable security invoker set search_path = '' as $$
declare
  v_config fc_private.fanta_official_config%rowtype;
  v_team fc_private.fanta_official_teams%rowtype;
  v_row record;
  v_members jsonb := '[]'::jsonb;
  v_gift numeric;
  v_vote numeric;
  v_clone numeric;
  v_contribution numeric;
  v_total numeric := 0;
  v_max numeric := 0;
  v_zero_index integer := null;
  v_bonus numeric := 0;
  v_key_count bigint;
  v_complete bigint;
  v_distinct_categories bigint;
  v_reciprocals bigint;
  v_clones_active boolean;
  v_clones_value numeric;
  v_clones_threshold integer;
  v_reciprocal_active boolean;
  v_reciprocal_value numeric;
  v_tombola_active boolean;
  v_tombola_value numeric;
  v_broken_active boolean;
  v_broken boolean;
begin
  select * into v_config from fc_private.fanta_official_config where id=p_fanta and edition_id=2026;
  if not found or v_config.team_closes_at is null or v_config.team_closes_at>statement_timestamp() then
    raise exception 'Teams not closed' using errcode='PT423';
  end if;
  select * into v_team from fc_private.fanta_official_teams where fanta_id=p_fanta and owner_id=p_owner;
  if not found or cardinality(v_team.members)<>7 or v_team.captain_id is null then
    raise exception 'Complete team required' using errcode='PT423';
  end if;
  if not exists(select 1 from fc_private.secret_roster where game_id=v_config.source_game_id)
    or exists(select 1 from fc_private.secret_roster r where r.game_id=v_config.source_game_id
      and not exists(select 1 from fc_private.secret_assignments a
        join fc_private.fanta_official_gifts g on g.source_game_id=a.game_id and g.giver_id=a.giver_id
        where a.game_id=r.game_id and a.receiver_id=r.participant_id)) then
    raise exception 'Gift registry incomplete' using errcode='PT423';
  end if;
  if p_vote_points is null or jsonb_typeof(p_vote_points)<>'object' then
    raise exception 'Official vote totals required' using errcode='PT423';
  end if;
  select count(*) into v_key_count from jsonb_object_keys(p_vote_points);
  if v_key_count<>7 or exists(select 1 from unnest(v_team.members) m(id)
    where jsonb_typeof(p_vote_points->m.id::text) is distinct from 'number'
      or (p_vote_points->>m.id::text)::numeric<>trunc((p_vote_points->>m.id::text)::numeric)) then
    raise exception 'Official vote totals required' using errcode='PT423';
  end if;

  select active,points,threshold into v_clones_active,v_clones_value,v_clones_threshold from fc_private.fanta_official_rules
    where source_game_id=v_config.source_game_id and rule_key='clones' and kind='special';
  if not found or (v_clones_active and (v_clones_value is null or v_clones_threshold is null)) then raise exception 'Invalid clones rule' using errcode='PT423'; end if;
  select active,points into v_reciprocal_active,v_reciprocal_value from fc_private.fanta_official_rules
    where source_game_id=v_config.source_game_id and rule_key='reciprocal-love' and kind='special';
  if not found or (v_reciprocal_active and v_reciprocal_value is null) then raise exception 'Invalid reciprocal rule' using errcode='PT423'; end if;
  select active,points into v_tombola_active,v_tombola_value from fc_private.fanta_official_rules
    where source_game_id=v_config.source_game_id and rule_key='tombola' and kind='special';
  if not found or (v_tombola_active and v_tombola_value is null) then raise exception 'Invalid tombola rule' using errcode='PT423'; end if;
  select active into v_broken_active from fc_private.fanta_official_rules
    where source_game_id=v_config.source_game_id and rule_key='broken-gift' and kind='special';
  if not found then raise exception 'Invalid broken gift rule' using errcode='PT423'; end if;

  select count(*) filter(where g.delivery='delivered'),count(distinct g.category_key) filter(where g.delivery='delivered'),
    coalesce(bool_or(g.delivery='delivered' and 'broken-gift'=any(g.manual_special_keys)),false)
    into v_complete,v_distinct_categories,v_broken
    from fc_private.fanta_official_gifts g where g.source_game_id=v_config.source_game_id and g.giver_id=any(v_team.members);
  v_broken:=v_broken_active and v_broken;
  if v_tombola_active and v_complete=7 and v_distinct_categories=7 then v_bonus:=v_bonus+v_tombola_value; end if;
  if v_reciprocal_active then
    select count(*) into v_reciprocals from fc_private.secret_assignments a
      join fc_private.secret_assignments b on b.game_id=a.game_id and b.giver_id=a.receiver_id and b.receiver_id=a.giver_id
      join fc_private.fanta_official_gifts ga on ga.source_game_id=a.game_id and ga.giver_id=a.giver_id and ga.delivery='delivered'
      join fc_private.fanta_official_gifts gb on gb.source_game_id=b.game_id and gb.giver_id=b.giver_id and gb.delivery='delivered'
      where a.game_id=v_config.source_game_id and a.giver_id=any(v_team.members) and a.receiver_id=any(v_team.members)
        and a.giver_id<b.giver_id;
    v_bonus:=v_bonus+v_reciprocals*v_reciprocal_value;
  end if;

  -- Ordering here is the tie-break for Patatrac when contributions match.
  for v_row in select m.id,p.first_name,p.last_name,g.delivery,g.category_key
    from unnest(v_team.members) m(id)
    join fc_private.profiles p on p.user_id=m.id
    join fc_private.fanta_official_gifts g on g.source_game_id=v_config.source_game_id and g.giver_id=m.id
    order by lower(p.last_name),lower(p.first_name),m.id
  loop
    v_gift:=fc_private.fanta_official_gift_points(v_config.source_game_id,v_row.id);
    v_vote:=(p_vote_points->>v_row.id::text)::numeric;
    v_clone:=0;
    if v_clones_active and v_row.delivery='delivered' and (
      select count(*) from fc_private.fanta_official_gifts g
      where g.source_game_id=v_config.source_game_id and g.giver_id=any(v_team.members)
        and g.delivery='delivered' and g.category_key=v_row.category_key
    )>=v_clones_threshold then v_clone:=v_clones_value; end if;
    v_contribution:=(v_gift+v_vote+v_clone)*case when v_row.id=v_team.captain_id then 1.5 else 1 end;
    if v_broken and v_contribution>v_max then v_max:=v_contribution; v_zero_index:=jsonb_array_length(v_members); end if;
    v_members:=v_members||jsonb_build_array(jsonb_build_object('id',v_row.id,'giftPoints',v_gift,'votePoints',v_vote,
      'clonePoints',v_clone,'contribution',v_contribution));
    v_total:=v_total+v_contribution;
  end loop;
  if jsonb_array_length(v_members)<>7 then raise exception 'Incomplete team data' using errcode='PT423'; end if;
  if v_zero_index is not null then
    v_members:=jsonb_set(v_members,array[v_zero_index::text,'contribution'],'0'::jsonb);
    v_total:=v_total-v_max;
  end if;
  return jsonb_build_object('members',v_members,'teamBonus',v_bonus,'total',v_total+v_bonus);
end $$;

revoke all on function fc_private.fanta_official_team_score(uuid,uuid,jsonb) from public, anon, authenticated, service_role;

-- The private snapshot contains the entire result but public/admin status never returns it.
create table fc_private.fanta_official_score_snapshots (
  fanta_id uuid primary key references fc_private.fanta_official_config(id),
  calculated_at timestamptz not null default clock_timestamp(),
  source_fingerprint text not null,
  results jsonb not null
);
alter table fc_private.fanta_official_score_snapshots enable row level security;
alter table fc_private.fanta_official_score_snapshots force row level security;
revoke all on fc_private.fanta_official_score_snapshots from public,anon,authenticated,service_role;

create function fc_private.fanta_official_score_fingerprint(p_fanta uuid) returns text
language sql stable security invoker set search_path='' as $$
  select md5(jsonb_build_object(
    'config',to_jsonb(c),
    'voting',(select to_jsonb(v) from fc_private.fanta_official_voting v where v.fanta_id=c.id),
    'teams',(select coalesce(jsonb_agg(to_jsonb(t) order by t.owner_id),'[]'::jsonb) from fc_private.fanta_official_teams t where t.fanta_id=c.id),
    'roster',(select coalesce(jsonb_agg(to_jsonb(r) order by r.participant_id),'[]'::jsonb) from fc_private.secret_roster r where r.game_id=c.source_game_id),
    'names',(select coalesce(jsonb_agg(jsonb_build_object('id',p.user_id,'firstName',p.first_name,'lastName',p.last_name) order by p.user_id),'[]'::jsonb)
      from fc_private.profiles p join fc_private.secret_roster r on r.participant_id=p.user_id where r.game_id=c.source_game_id),
    'assignments',(select coalesce(jsonb_agg(to_jsonb(a) order by a.giver_id),'[]'::jsonb) from fc_private.secret_assignments a where a.game_id=c.source_game_id),
    'gifts',(select coalesce(jsonb_agg(to_jsonb(g) order by g.giver_id),'[]'::jsonb) from fc_private.fanta_official_gifts g where g.source_game_id=c.source_game_id),
    'rules',(select coalesce(jsonb_agg(to_jsonb(r) order by r.rule_key),'[]'::jsonb) from fc_private.fanta_official_rules r where r.source_game_id=c.source_game_id),
    'votes',(select coalesce(jsonb_agg(to_jsonb(v) order by v.voter_id,v.code),'[]'::jsonb) from fc_private.fanta_official_votes v where v.fanta_id=c.id)
  )::text) from fc_private.fanta_official_config c where c.id=p_fanta;
$$;

create function fc_api.fanta_official_score_status() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare c fc_private.fanta_official_config; s fc_private.fanta_official_score_snapshots;
begin
  if not fc_private.is_edition_admin(2026) then raise exception 'Admin required' using errcode='42501'; end if;
  select * into c from fc_private.fanta_official_config where edition_id=2026;
  select * into s from fc_private.fanta_official_score_snapshots where fanta_id=c.id;
  return jsonb_build_object('calculated',s.fanta_id is not null,
    'current',s.fanta_id is not null and s.source_fingerprint=fc_private.fanta_official_score_fingerprint(c.id));
end $$;

create function fc_api.fanta_official_score_calculate() returns jsonb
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
    from fc_private.secret_roster r left join winners w on w.target_id=r.participant_id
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
revoke all on function fc_private.fanta_official_score_fingerprint(uuid) from public,anon,authenticated,service_role;
revoke all on function fc_api.fanta_official_score_status(),fc_api.fanta_official_score_calculate() from public,anon,authenticated,service_role;
grant execute on function fc_api.fanta_official_score_status(),fc_api.fanta_official_score_calculate() to authenticated;
notify pgrst,'reload schema';
commit;
