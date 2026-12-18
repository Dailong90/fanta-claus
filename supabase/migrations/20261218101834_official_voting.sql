-- Official ballots; no changes to the draw, teams, gifts or private trials.
begin;

create table fc_private.fanta_official_voting (
  fanta_id uuid primary key references fc_private.fanta_official_config(id),
  revision integer not null default 1 check (revision > 0),
  closes_at timestamptz not null check (isfinite(closes_at)),
  opened_at timestamptz check (opened_at is null or isfinite(opened_at)),
  best_label text not null check (length(btrim(best_label)) between 1 and 160),
  worst_label text not null check (length(btrim(worst_label)) between 1 and 160),
  fitting_label text not null check (length(btrim(fitting_label)) between 1 and 160),
  best_points integer not null, worst_points integer not null, fitting_points integer not null
);
create table fc_private.fanta_official_ballots (
  fanta_id uuid not null references fc_private.fanta_official_config(id),
  voter_id uuid not null,
  confirmed_at timestamptz not null default clock_timestamp(),
  primary key (fanta_id,voter_id),
  foreign key (fanta_id,voter_id) references fc_private.fanta_official_teams(fanta_id,owner_id)
);
create table fc_private.fanta_official_votes (
  fanta_id uuid not null, voter_id uuid not null,
  code text not null check (code in ('best_wrapping','worst_wrapping','most_fitting')),
  target_id uuid not null,
  primary key (fanta_id,voter_id,code),
  foreign key (fanta_id,voter_id) references fc_private.fanta_official_ballots(fanta_id,voter_id),
  check (voter_id <> target_id)
);
alter table fc_private.fanta_official_voting enable row level security;
alter table fc_private.fanta_official_voting force row level security;
alter table fc_private.fanta_official_ballots enable row level security;
alter table fc_private.fanta_official_ballots force row level security;
alter table fc_private.fanta_official_votes enable row level security;
alter table fc_private.fanta_official_votes force row level security;
revoke all on fc_private.fanta_official_voting,fc_private.fanta_official_ballots,fc_private.fanta_official_votes from public,anon,authenticated,service_role;

create function fc_private.fanta_official_voting_admin_view() returns jsonb
language sql stable security invoker set search_path='' as $$
  select jsonb_build_object('revision',coalesce(v.revision,0),'closesAt',v.closes_at,'openedAt',v.opened_at,
    'awards',jsonb_build_array(
      jsonb_build_object('code','best_wrapping','label',coalesce(v.best_label,'Pacco migliore'),'points',coalesce(v.best_points,5)),
      jsonb_build_object('code','worst_wrapping','label',coalesce(v.worst_label,'Pacco peggiore'),'points',coalesce(v.worst_points,-5)),
      jsonb_build_object('code','most_fitting','label',coalesce(v.fitting_label,'Regalo più azzeccato'),'points',coalesce(v.fitting_points,10))))
  from fc_private.fanta_official_config c left join fc_private.fanta_official_voting v on v.fanta_id=c.id where c.edition_id=2026;
$$;

create function fc_api.fanta_official_voting_admin() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if not fc_private.is_edition_admin(2026) then raise exception 'Admin required' using errcode='42501'; end if;
  return fc_private.fanta_official_voting_admin_view();
end $$;

create function fc_api.fanta_official_voting_configure(p_revision integer,p_closes timestamptz,p_awards jsonb,p_open boolean) returns jsonb
language plpgsql volatile security definer set search_path='' as $$
declare c fc_private.fanta_official_config; v fc_private.fanta_official_voting; a jsonb; best jsonb; worst jsonb; fitting jsonb;
begin
  if not fc_private.is_edition_admin(2026) then raise exception 'Admin required' using errcode='42501'; end if;
  select * into c from fc_private.fanta_official_config where edition_id=2026 for update;
  if c.id is null or c.team_closes_at is null then raise exception 'Game required' using errcode='PT423'; end if;
  select * into v from fc_private.fanta_official_voting where fanta_id=c.id for update;
  if p_revision is null or p_revision<>coalesce(v.revision,0) then raise exception 'Stale revision' using errcode='PT409'; end if;
  if p_open is null or p_closes is null or not isfinite(p_closes)
    or jsonb_typeof(p_awards) is distinct from 'array' or jsonb_array_length(p_awards)<>3 then raise exception 'Invalid configuration' using errcode='22023'; end if;
  if (v.opened_at is null or v.closes_at>clock_timestamp()) and p_closes<=clock_timestamp() then raise exception 'Invalid deadline' using errcode='22023'; end if;
  if v.opened_at is not null and v.closes_at<=clock_timestamp() and p_closes>clock_timestamp() then raise exception 'Voting closed' using errcode='PT423'; end if;
  if p_open and c.team_closes_at>clock_timestamp() then raise exception 'Teams still open' using errcode='PT423'; end if;
  for a in select value from jsonb_array_elements(p_awards) loop
    if jsonb_typeof(a) is distinct from 'object' or (select count(*) from jsonb_object_keys(a))<>3
      or jsonb_typeof(a->'code') is distinct from 'string' or jsonb_typeof(a->'label') is distinct from 'string'
      or length(btrim(a->>'label')) not between 1 and 160 or jsonb_typeof(a->'points') is distinct from 'number'
      or (a->>'points')::numeric<>trunc((a->>'points')::numeric) or abs((a->>'points')::numeric)>100000 then
      raise exception 'Invalid award' using errcode='22023'; end if;
  end loop;
  select value into best from jsonb_array_elements(p_awards) where value->>'code'='best_wrapping';
  select value into worst from jsonb_array_elements(p_awards) where value->>'code'='worst_wrapping';
  select value into fitting from jsonb_array_elements(p_awards) where value->>'code'='most_fitting';
  if best is null or worst is null or fitting is null then raise exception 'Invalid awards' using errcode='22023'; end if;
  insert into fc_private.fanta_official_voting(fanta_id,revision,closes_at,opened_at,best_label,worst_label,fitting_label,best_points,worst_points,fitting_points)
  values(c.id,coalesce(v.revision,0)+1,p_closes,coalesce(v.opened_at,case when p_open then clock_timestamp() end),btrim(best->>'label'),btrim(worst->>'label'),btrim(fitting->>'label'),(best->>'points')::integer,(worst->>'points')::integer,(fitting->>'points')::integer)
  on conflict(fanta_id) do update set revision=excluded.revision,closes_at=excluded.closes_at,opened_at=excluded.opened_at,best_label=excluded.best_label,worst_label=excluded.worst_label,fitting_label=excluded.fitting_label,best_points=excluded.best_points,worst_points=excluded.worst_points,fitting_points=excluded.fitting_points;
  return fc_private.fanta_official_voting_admin_view();
end $$;

create function fc_private.fanta_official_voting_view(p_user uuid) returns jsonb
language sql stable security invoker set search_path='' as $$
  select jsonb_build_object('revision',v.revision,'closesAt',v.closes_at,'open',v.opened_at is not null and v.closes_at>clock_timestamp(),
    'confirmed',exists(select 1 from fc_private.fanta_official_ballots b where b.fanta_id=c.id and b.voter_id=p_user),
    'awards',jsonb_build_array(jsonb_build_object('code','best_wrapping','label',v.best_label),jsonb_build_object('code','worst_wrapping','label',v.worst_label),jsonb_build_object('code','most_fitting','label',v.fitting_label)),
    'votes',coalesce((select jsonb_agg(jsonb_build_object('code',x.code,'targetId',x.target_id) order by x.code) from fc_private.fanta_official_votes x where x.fanta_id=c.id and x.voter_id=p_user),'[]'::jsonb))
  from fc_private.fanta_official_config c join fc_private.fanta_official_voting v on v.fanta_id=c.id
  join fc_private.fanta_official_teams t on t.fanta_id=c.id and t.owner_id=p_user and cardinality(t.members)=7 and t.captain_id is not null
  where c.edition_id=2026 and v.opened_at is not null;
$$;
create function fc_api.fanta_official_voting_me() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare u uuid:=fc_private.verified_user(); begin return fc_private.fanta_official_voting_view(u); end $$;

create function fc_api.fanta_official_ballot_submit(p_revision integer,p_votes jsonb) returns jsonb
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
    if target=u or not exists(select 1 from fc_private.secret_roster r where r.game_id=c.source_game_id and r.participant_id=target) then raise exception 'Invalid target' using errcode='22023'; end if;
    insert into fc_private.fanta_official_votes values(c.id,u,item->>'code',target);
  end loop;
  return fc_private.fanta_official_voting_view(u);
end $$;
revoke all on function fc_private.fanta_official_voting_admin_view(),fc_private.fanta_official_voting_view(uuid) from public,anon,authenticated,service_role;
revoke all on function fc_api.fanta_official_voting_admin(),fc_api.fanta_official_voting_configure(integer,timestamptz,jsonb,boolean),fc_api.fanta_official_voting_me(),fc_api.fanta_official_ballot_submit(integer,jsonb) from public,anon,authenticated,service_role;
grant execute on function fc_api.fanta_official_voting_admin(),fc_api.fanta_official_voting_configure(integer,timestamptz,jsonb,boolean),fc_api.fanta_official_voting_me(),fc_api.fanta_official_ballot_submit(integer,jsonb) to authenticated;
notify pgrst,'reload schema';
commit;
