-- Additive, creator-private Fanta trials. No official/legacy row is updated.
begin;
create table fc_private.fanta_config (
  -- Trial containers are deliberately outside games: legacy user administration
  -- locks/enumerates every games row and must never encounter an incomplete game.
  game_id uuid primary key default gen_random_uuid(),
  created_by uuid not null references fc_private.profiles(user_id) on delete cascade,
  name text not null check(name=btrim(name) and length(name) between 1 and 100 and name !~ '[[:cntrl:]]'),
  created_at timestamptz not null default clock_timestamp(),
  revision integer not null default 0 check(revision>=0),
  frozen_at timestamptz not null check(isfinite(frozen_at)),
  team_opens_at timestamptz not null check(isfinite(team_opens_at)),
  team_closes_at timestamptz not null check(isfinite(team_closes_at)),
  voting_closes_at timestamptz not null check(isfinite(voting_closes_at)),
  published boolean not null default false,
  check(team_opens_at<team_closes_at and team_closes_at<voting_closes_at)
);
create index fanta_config_owner on fc_private.fanta_config(created_by,created_at desc);
-- Snapshot identities have no Auth membership and cannot log in as the copied person.
create table fc_private.fanta_participants (
  game_id uuid not null references fc_private.fanta_config(game_id) on delete cascade,
  id uuid not null default gen_random_uuid(), first_name text not null,last_name text not null,avatar_id text not null,
  primary key(game_id,id)
);
create table fc_private.fanta_categories (
  game_id uuid not null references fc_private.fanta_config(game_id) on delete cascade,
  id uuid not null default gen_random_uuid(),label text not null check(label=btrim(label) and length(label) between 1 and 100 and label !~ '[[:cntrl:]]'),
  points integer not null check(abs(points::bigint)<=100000),primary key(game_id,id)
);
create table fc_private.fanta_awards (
  game_id uuid not null references fc_private.fanta_config(game_id) on delete cascade,
  code text not null check(code in ('best_wrapping','worst_wrapping','most_fitting')),
  label text not null check(label=btrim(label) and length(label) between 1 and 100 and label !~ '[[:cntrl:]]'),
  points integer not null check(abs(points::bigint)<=100000),primary key(game_id,code)
);
create table fc_private.fanta_teams (
  game_id uuid not null,owner_id uuid not null,members uuid[] not null,
  captain_id uuid,primary key(game_id,owner_id),
  foreign key(game_id,owner_id) references fc_private.fanta_participants(game_id,id) on delete cascade,
  foreign key(game_id,captain_id) references fc_private.fanta_participants(game_id,id) deferrable initially deferred,
  check(cardinality(members) between 1 and 7),check(not owner_id=any(members)),check(captain_id is null or captain_id=any(members))
);
create table fc_private.fanta_gifts (
  game_id uuid not null,giver_id uuid not null,bonus integer not null default 0 check(abs(bonus::bigint)<=100000),
  primary key(game_id,giver_id),foreign key(game_id,giver_id) references fc_private.fanta_participants(game_id,id) on delete cascade
);
create table fc_private.fanta_gift_categories (
  game_id uuid not null,giver_id uuid not null,category_id uuid not null,primary key(game_id,giver_id,category_id),
  foreign key(game_id,giver_id) references fc_private.fanta_gifts(game_id,giver_id) on delete cascade,
  foreign key(game_id,category_id) references fc_private.fanta_categories(game_id,id) deferrable initially deferred
);
create index fanta_gift_categories_category on fc_private.fanta_gift_categories(game_id,category_id);
create table fc_private.fanta_votes (
  game_id uuid not null,voter_id uuid not null,code text not null,target_id uuid not null,
  primary key(game_id,voter_id,code),check(voter_id<>target_id),
  foreign key(game_id,voter_id) references fc_private.fanta_participants(game_id,id) on delete cascade,
  foreign key(game_id,target_id) references fc_private.fanta_participants(game_id,id) deferrable initially deferred,
  foreign key(game_id,code) references fc_private.fanta_awards(game_id,code) deferrable initially deferred
);
create index fanta_votes_target on fc_private.fanta_votes(game_id,target_id);
do $$ declare t text;begin
  foreach t in array array['fanta_config','fanta_participants','fanta_categories','fanta_awards','fanta_teams','fanta_gifts','fanta_gift_categories','fanta_votes'] loop
    execute format('alter table fc_private.%I enable row level security',t);
    execute format('alter table fc_private.%I force row level security',t);
    execute format('revoke all on fc_private.%I from public,anon,authenticated,service_role',t);
  end loop;
end $$;

create function fc_private.fanta_require(p_game uuid,p_revision integer default null) returns void
language plpgsql security definer set search_path='' as $$
declare u uuid:=fc_private.verified_user();v integer;begin
  if not fc_private.is_edition_admin(2026) then raise exception 'Admin required' using errcode='42501';end if;
  -- One lock order for reads and mutations gives a coherent projection and cross-instance CAS.
  select c.revision into v from fc_private.fanta_config c
    where c.game_id=p_game and c.created_by=u for update of c;
  if not found then raise exception 'Private trial required' using errcode='42501';end if;
  if p_revision is not null and p_revision<>v then raise exception 'Stale trial' using errcode='PT409';end if;
end $$;
create function fc_private.fanta_phase(p_game uuid) returns text
language sql stable security definer set search_path='' as $$
  select case when published then 'published' when frozen_at<team_opens_at then 'setup'
    when frozen_at<team_closes_at then 'teams' when frozen_at<voting_closes_at then 'votes' else 'closed' end
  from fc_private.fanta_config where game_id=p_game;
$$;
create function fc_private.fanta_team(p_game uuid,p_owner uuid,p_members uuid[],p_captain uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
  if fc_private.fanta_phase(p_game) is distinct from 'teams' then raise exception 'Teams closed' using errcode='PT423';end if;
  if p_members is null or cardinality(p_members)>7 or array_position(p_members,null) is not null
    or (select count(distinct x) from unnest(p_members) x)<>cardinality(p_members)
    or p_owner=any(p_members) or (p_captain is not null and not p_captain=any(p_members))
    or not exists(select 1 from fc_private.fanta_participants where game_id=p_game and id=p_owner)
    or exists(select 1 from unnest(p_members) m where not exists(select 1 from fc_private.fanta_participants p where p.game_id=p_game and p.id=m)) then
    raise exception 'Invalid team' using errcode='22023';end if;
  if cardinality(p_members)=0 then delete from fc_private.fanta_teams where game_id=p_game and owner_id=p_owner;
  else insert into fc_private.fanta_teams values(p_game,p_owner,p_members,p_captain)
    on conflict(game_id,owner_id) do update set members=excluded.members,captain_id=excluded.captain_id;end if;
end $$;
create function fc_private.fanta_gift(p_game uuid,p_giver uuid,p_categories uuid[],p_bonus integer) returns void
language plpgsql security definer set search_path='' as $$
begin
  if p_categories is null or cardinality(p_categories)<1 or cardinality(p_categories)>100
    or array_position(p_categories,null) is not null or (select count(distinct x) from unnest(p_categories)x)<>cardinality(p_categories)
    or exists(select 1 from unnest(p_categories) x where not exists(select 1 from fc_private.fanta_categories c where c.game_id=p_game and c.id=x)) then
    raise exception 'Invalid categories' using errcode='22023';end if;
  insert into fc_private.fanta_gifts values(p_game,p_giver,p_bonus) on conflict(game_id,giver_id) do update set bonus=excluded.bonus;
  delete from fc_private.fanta_gift_categories where game_id=p_game and giver_id=p_giver;
  insert into fc_private.fanta_gift_categories select p_game,p_giver,x from unnest(p_categories)x;
end $$;
create function fc_private.fanta_vote(p_game uuid,p_voter uuid,p_code text,p_target uuid) returns void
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

-- One shared calculation for the trial UI and future official entry points.
-- Gifts belong to their giver; category MAX is numeric (including all-negative selections).
create function fc_private.fanta_scores(p_game uuid) returns jsonb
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
create function fc_api.fanta_detail(p_game_id uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare result jsonb;begin
  perform fc_private.fanta_require(p_game_id);
  select jsonb_build_object('id',c.game_id,'name',c.name,'createdAt',c.created_at,'revision',c.revision,'now',c.frozen_at,
    'teamOpensAt',c.team_opens_at,'teamClosesAt',c.team_closes_at,'votingClosesAt',c.voting_closes_at,'phase',fc_private.fanta_phase(p_game_id),
    'participants',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'firstName',p.first_name,'lastName',p.last_name,'avatarId',p.avatar_id) order by p.last_name,p.first_name,p.id) from fc_private.fanta_participants p where p.game_id=c.game_id),'[]'::jsonb),
    'categories',coalesce((select jsonb_agg(jsonb_build_object('id',x.id,'label',x.label,'points',x.points) order by x.points desc,x.label,x.id) from fc_private.fanta_categories x where x.game_id=c.game_id),'[]'::jsonb),
    'awards',(select jsonb_agg(jsonb_build_object('code',x.code,'label',x.label,'points',x.points) order by x.code) from fc_private.fanta_awards x where x.game_id=c.game_id),
    'teams',coalesce((select jsonb_agg(jsonb_build_object('ownerId',t.owner_id,'members',t.members,'captainId',t.captain_id) order by t.owner_id) from fc_private.fanta_teams t where t.game_id=c.game_id),'[]'::jsonb),
    'gifts',coalesce((select jsonb_agg(jsonb_build_object('giverId',g.giver_id,'bonus',g.bonus,'categoryIds',
      (select jsonb_agg(x.category_id order by x.category_id) from fc_private.fanta_gift_categories x where x.game_id=g.game_id and x.giver_id=g.giver_id)) order by g.giver_id) from fc_private.fanta_gifts g where g.game_id=c.game_id),'[]'::jsonb),
    'votes',coalesce((select jsonb_agg(jsonb_build_object('voterId',v.voter_id,'code',v.code,'targetId',v.target_id) order by v.voter_id,v.code) from fc_private.fanta_votes v where v.game_id=c.game_id),'[]'::jsonb),
    'scores',fc_private.fanta_scores(p_game_id)) into result from fc_private.fanta_config c where c.game_id=p_game_id;
  return result;
end $$;
create function fc_api.fanta_list() returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=fc_private.verified_user();begin
  if not fc_private.is_edition_admin(2026) then raise exception 'Admin required' using errcode='42501';end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('id',game_id,'name',name,'createdAt',created_at) order by created_at desc,game_id),'[]'::jsonb) from fc_private.fanta_config where created_by=u);
end $$;
create function fc_api.fanta_create(p_name text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=fc_private.verified_user();g uuid;official uuid;t timestamptz:=clock_timestamp();begin
  if not fc_private.is_edition_admin(2026) then raise exception 'Admin required' using errcode='42501';end if;
  select id into strict official from fc_private.games where edition_id=2026 and kind='official';
  if not exists(select 1 from fc_private.secret_state where game_id=official and drawn_at is not null) then raise exception 'Draw required' using errcode='PT423';end if;
  g:=gen_random_uuid();
  insert into fc_private.fanta_config(game_id,created_by,name,frozen_at,team_opens_at,team_closes_at,voting_closes_at)
    values(g,u,p_name,t,t,t+interval '1 day',t+interval '2 days');
  insert into fc_private.fanta_participants(game_id,first_name,last_name,avatar_id)
    select g,first_name,last_name,avatar_id from fc_private.game_roster(official);
  if (select count(*) from fc_private.fanta_participants where game_id=g)<2 then raise exception 'Participants required' using errcode='PT422';end if;
  insert into fc_private.fanta_categories(game_id,label,points) select g,label,points from public.gift_categories;
  insert into fc_private.fanta_awards values(g,'best_wrapping','Pacco migliore',5),(g,'worst_wrapping','Pacco peggiore',-5),(g,'most_fitting','Regalo più azzeccato',10);
  return fc_api.fanta_detail(g);
end $$;

create function fc_api.fanta_command(p_game_id uuid,p_revision integer,p_action text,p_payload jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare c fc_private.fanta_config;allowed text[];ids uuid[];v_label text;pts integer;n integer;i integer;j integer;roster uuid[];categories uuid[];code text;
begin
  if p_revision is null then raise exception 'Version required' using errcode='22023';end if;
  perform fc_private.fanta_require(p_game_id,p_revision);
  select * into strict c from fc_private.fanta_config where game_id=p_game_id;
  if jsonb_typeof(p_payload) is distinct from 'object' then raise exception 'Object required' using errcode='22023';end if;
  if c.published then raise exception 'Results frozen' using errcode='PT423';end if;
  allowed:=case p_action when 'team' then array['ownerId','members','captainId'] when 'gift' then array['giverId','categoryIds','bonus']
    when 'category' then array['id','label','points'] when 'delete_category' then array['id'] when 'award' then array['code','label','points']
    when 'vote' then array['voterId','code','targetId'] when 'clock' then array['now'] when 'schedule' then array['teamOpensAt','teamClosesAt','votingClosesAt']
    when 'publish' then array[]::text[] when 'generate_teams' then array[]::text[] when 'generate_gifts' then array[]::text[] when 'generate_votes' then array[]::text[] else null end;
  if allowed is null or exists(select 1 from jsonb_object_keys(p_payload) k where not k=any(allowed)) then raise exception 'Invalid command' using errcode='22023';end if;
  if p_action='team' then
    if jsonb_typeof(p_payload->'members') is distinct from 'array' or jsonb_typeof(p_payload->'ownerId') is distinct from 'string'
      or jsonb_typeof(p_payload->'captainId') not in ('string','null') or not p_payload?'captainId'
      or exists(select 1 from jsonb_array_elements(p_payload->'members')x where jsonb_typeof(x)<>'string') then raise exception 'Invalid team' using errcode='22023';end if;
    select coalesce(array_agg(x::uuid),array[]::uuid[]) into ids from jsonb_array_elements_text(p_payload->'members')x;
    perform fc_private.fanta_team(p_game_id,(p_payload->>'ownerId')::uuid,ids,(p_payload->>'captainId')::uuid);
  elsif p_action='gift' then
    if jsonb_typeof(p_payload->'categoryIds') is distinct from 'array' or jsonb_typeof(p_payload->'bonus') is distinct from 'number'
      or exists(select 1 from jsonb_array_elements(p_payload->'categoryIds')x where jsonb_typeof(x)<>'string') then raise exception 'Invalid gift' using errcode='22023';end if;
    select array_agg(x::uuid) into ids from jsonb_array_elements_text(p_payload->'categoryIds')x;
    perform fc_private.fanta_gift(p_game_id,(p_payload->>'giverId')::uuid,ids,(p_payload->>'bonus')::integer);
  elsif p_action in ('category','award') then
    if jsonb_typeof(p_payload->'label') is distinct from 'string' or jsonb_typeof(p_payload->'points') is distinct from 'number' then raise exception 'Invalid award' using errcode='22023';end if;
    v_label:=p_payload->>'label';pts:=(p_payload->>'points')::integer;
    if p_action='category' then
      if p_payload->>'id' is null then insert into fc_private.fanta_categories(game_id,label,points) values(p_game_id,v_label,pts);
      else update fc_private.fanta_categories set label= p_payload->>'label',points=pts where game_id=p_game_id and id=(p_payload->>'id')::uuid;
        if not found then raise exception 'Category missing' using errcode='22023';end if;end if;
    else update fc_private.fanta_awards set label=p_payload->>'label',points=pts where game_id=p_game_id and fanta_awards.code=p_payload->>'code';
      if not found then raise exception 'Award missing' using errcode='22023';end if;
    end if;
  elsif p_action='delete_category' then
    if exists(select 1 from fc_private.fanta_gift_categories where game_id=p_game_id and category_id=(p_payload->>'id')::uuid) then raise exception 'Category in use' using errcode='PT422';end if;
    delete from fc_private.fanta_categories where game_id=p_game_id and id=(p_payload->>'id')::uuid;
    if not found then raise exception 'Category missing' using errcode='22023';end if;
  elsif p_action='vote' then
    perform fc_private.fanta_vote(p_game_id,(p_payload->>'voterId')::uuid,p_payload->>'code',(p_payload->>'targetId')::uuid);
  elsif p_action='clock' then
    if not p_payload?'now' or (p_payload->>'now')::timestamptz<c.frozen_at then raise exception 'Forward clock required' using errcode='22023';end if;
    update fc_private.fanta_config set frozen_at=(p_payload->>'now')::timestamptz where game_id=p_game_id;
  elsif p_action='schedule' then
    if exists(select 1 from fc_private.fanta_teams where game_id=p_game_id) or exists(select 1 from fc_private.fanta_votes where game_id=p_game_id) then raise exception 'Trial already started' using errcode='PT423';end if;
    update fc_private.fanta_config set team_opens_at=(p_payload->>'teamOpensAt')::timestamptz,team_closes_at=(p_payload->>'teamClosesAt')::timestamptz,voting_closes_at=(p_payload->>'votingClosesAt')::timestamptz where game_id=p_game_id;
  elsif p_action='publish' then
    if fc_private.fanta_phase(p_game_id)<>'closed' then raise exception 'Voting still open' using errcode='PT423';end if;
    update fc_private.fanta_config set published=true where game_id=p_game_id;
  elsif p_action like 'generate_%' then
    select array_agg(id order by last_name,first_name,id) into roster from fc_private.fanta_participants where game_id=p_game_id;n:=cardinality(roster);
    if p_action='generate_teams' then
      if exists(select 1 from fc_private.fanta_teams where game_id=p_game_id) then raise exception 'Existing teams' using errcode='PT409';end if;
      for i in 1..n loop ids:=array[]::uuid[];for j in 1..least(7,n-1) loop ids:=array_append(ids,roster[1+((i+j-1)%n)]);end loop;
        perform fc_private.fanta_team(p_game_id,roster[i],ids,ids[1]);end loop;
    elsif p_action='generate_gifts' then
      if exists(select 1 from fc_private.fanta_gifts where game_id=p_game_id) then raise exception 'Existing gifts' using errcode='PT409';end if;
      select array_agg(id order by points,label,id) into categories from fc_private.fanta_categories where game_id=p_game_id;
      if coalesce(cardinality(categories),0)=0 then raise exception 'Categories required' using errcode='22023';end if;
      for i in 1..n loop perform fc_private.fanta_gift(p_game_id,roster[i],array[categories[1+((i-1)%cardinality(categories))]],(i%3)-1);end loop;
    else
      if exists(select 1 from fc_private.fanta_votes where game_id=p_game_id) then raise exception 'Existing votes' using errcode='PT409';end if;
      j:=0;for code in select a.code from fc_private.fanta_awards a where a.game_id=p_game_id order by a.code loop
        j:=j+1;for i in 1..n loop perform fc_private.fanta_vote(p_game_id,roster[i],code,roster[case when i=1+((j-1)%n) then 1+(j%n) else 1+((j-1)%n) end]);end loop;
      end loop;
    end if;
  end if;
  update fc_private.fanta_config set revision=revision+1 where game_id=p_game_id;
  return fc_api.fanta_detail(p_game_id);
exception
  when sqlstate '42501' or sqlstate 'PT409' or sqlstate 'PT423' or sqlstate 'PT422' then raise;
  when foreign_key_violation then raise exception 'Reference missing or in use' using errcode='PT422';
  when check_violation or not_null_violation or invalid_text_representation or numeric_value_out_of_range or invalid_datetime_format or datetime_field_overflow or sqlstate '22023' then
    raise exception 'Invalid Fanta data' using errcode='22023';
end $$;
create function fc_api.fanta_delete(p_game_id uuid,p_revision integer,p_confirmation text) returns void
language plpgsql security definer set search_path='' as $$
begin
  if p_revision is null then raise exception 'Version required' using errcode='22023';end if;
  perform fc_private.fanta_require(p_game_id,p_revision);
  if p_confirmation is distinct from (select name from fc_private.fanta_config where game_id=p_game_id) then raise exception 'Confirmation required' using errcode='22023';end if;
  -- Remove cross-participant references before cascading the immutable roster.
  delete from fc_private.fanta_votes where game_id=p_game_id;
  delete from fc_private.fanta_teams where game_id=p_game_id;
  delete from fc_private.fanta_gifts where game_id=p_game_id;
  delete from fc_private.fanta_config where game_id=p_game_id;
end $$;
revoke all on function fc_private.fanta_require(uuid,integer),fc_private.fanta_phase(uuid),fc_private.fanta_team(uuid,uuid,uuid[],uuid),fc_private.fanta_gift(uuid,uuid,uuid[],integer),fc_private.fanta_vote(uuid,uuid,text,uuid),fc_private.fanta_scores(uuid) from public,anon,authenticated,service_role;
revoke all on function fc_api.fanta_list(),fc_api.fanta_create(text),fc_api.fanta_detail(uuid),fc_api.fanta_command(uuid,integer,text,jsonb),fc_api.fanta_delete(uuid,integer,text) from public,anon,authenticated,service_role;
grant execute on function fc_api.fanta_list(),fc_api.fanta_create(text),fc_api.fanta_detail(uuid),fc_api.fanta_command(uuid,integer,text,jsonb),fc_api.fanta_delete(uuid,integer,text) to authenticated;
notify pgrst,'reload schema';
commit;
