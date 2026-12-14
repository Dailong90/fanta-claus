-- Official Fanta Claus team window. Secret Santa and private trials are untouched.
begin;

create table fc_private.fanta_official_config (
  id uuid primary key default gen_random_uuid(),
  edition_id integer not null unique references fc_private.editions(id),
  source_game_id uuid not null unique references fc_private.games(id),
  revision integer not null default 0 check (revision >= 0),
  team_closes_at timestamptz check (team_closes_at is null or isfinite(team_closes_at)),
  unique (id, source_game_id)
);

create function fc_private.fanta_unique_members(p_ids uuid[]) returns boolean
language sql immutable set search_path = '' as $$
  select array_position(p_ids, null) is null
    and cardinality(p_ids) = (select count(distinct id) from unnest(p_ids) as x(id));
$$;

create table fc_private.fanta_official_teams (
  fanta_id uuid not null,
  source_game_id uuid not null,
  owner_id uuid not null,
  members uuid[] not null,
  captain_id uuid,
  revision integer not null check (revision > 0),
  primary key (fanta_id, owner_id),
  foreign key (fanta_id, source_game_id) references fc_private.fanta_official_config(id, source_game_id),
  foreign key (source_game_id, owner_id) references fc_private.secret_roster(game_id, participant_id),
  check (cardinality(members) between 0 and 7),
  check (fc_private.fanta_unique_members(members)),
  check (not owner_id = any(members)),
  check (captain_id is null or captain_id = any(members))
);

alter table fc_private.fanta_official_config enable row level security;
alter table fc_private.fanta_official_config force row level security;
alter table fc_private.fanta_official_teams enable row level security;
alter table fc_private.fanta_official_teams force row level security;
revoke all on fc_private.fanta_official_config, fc_private.fanta_official_teams from public, anon, authenticated, service_role;
revoke all on function fc_private.fanta_unique_members(uuid[]) from public, anon, authenticated, service_role;

create function fc_private.fanta_official_public_view(p_user uuid) returns jsonb
language sql volatile security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', c.id,
    'ownerId', p_user,
    'revision', coalesce(t.revision, 0),
    'now', clock_timestamp(),
    'teamClosesAt', c.team_closes_at,
    'phase', case when c.team_closes_at > clock_timestamp() then 'teams' else 'closed' end,
    'participants', (
      select coalesce(jsonb_agg(jsonb_build_object('id', r.participant_id,
        'firstName', p.first_name, 'lastName', p.last_name, 'avatarId', p.avatar_id)
        order by p.last_name, p.first_name, r.participant_id), '[]'::jsonb)
      from fc_private.secret_roster r
      join fc_private.profiles p on p.user_id = r.participant_id
      where r.game_id = c.source_game_id
    ),
    'team', case when t.owner_id is null or cardinality(t.members) = 0 then null else jsonb_build_object(
      'members', t.members, 'captainId', t.captain_id) end
  )
  from fc_private.fanta_official_config c
  join fc_private.secret_roster self on self.game_id = c.source_game_id and self.participant_id = p_user
  left join fc_private.fanta_official_teams t on t.fanta_id = c.id and t.owner_id = p_user
  where c.edition_id = 2026 and c.team_closes_at is not null;
$$;

create function fc_api.fanta_official_me() returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare v_user uuid := fc_private.verified_user();
begin
  return fc_private.fanta_official_public_view(v_user);
end $$;

create function fc_api.fanta_official_save_team(p_revision integer, p_members uuid[], p_captain_id uuid) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_user uuid := fc_private.verified_user();
  v_config fc_private.fanta_official_config%rowtype;
  v_revision integer;
begin
  select * into v_config from fc_private.fanta_official_config where edition_id = 2026 for update;
  if v_config.id is null or v_config.team_closes_at is null or v_config.team_closes_at <= clock_timestamp() then
    raise exception 'Team window closed' using errcode = 'PT423';
  end if;
  if not exists(select 1 from fc_private.secret_roster where game_id = v_config.source_game_id and participant_id = v_user) then
    raise exception 'Participant required' using errcode = '42501';
  end if;
  if p_revision is null or p_revision < 0 or p_members is null or cardinality(p_members) > 7
    or not fc_private.fanta_unique_members(p_members) or v_user = any(p_members)
    or (p_captain_id is not null and not p_captain_id = any(p_members))
    or exists(select 1 from unnest(p_members) as m(id) where not exists(
      select 1 from fc_private.secret_roster r where r.game_id = v_config.source_game_id and r.participant_id = m.id)) then
    raise exception 'Invalid team' using errcode = '22023';
  end if;
  select coalesce(revision, 0) into v_revision from fc_private.fanta_official_teams
    where fanta_id = v_config.id and owner_id = v_user for update;
  v_revision := coalesce(v_revision, 0);
  if v_revision <> p_revision then raise exception 'Stale team' using errcode = 'PT409'; end if;
  if cardinality(p_members) = 0 and v_revision > 0 then
    update fc_private.fanta_official_teams set members = '{}', captain_id = null,
      revision = revision + 1 where fanta_id = v_config.id and owner_id = v_user;
  elsif v_revision = 0 then
    insert into fc_private.fanta_official_teams(fanta_id, source_game_id, owner_id, members, captain_id, revision)
      values (v_config.id, v_config.source_game_id, v_user, p_members, p_captain_id, 1);
  else
    update fc_private.fanta_official_teams set members = p_members, captain_id = p_captain_id,
      revision = revision + 1 where fanta_id = v_config.id and owner_id = v_user;
  end if;
  return fc_private.fanta_official_public_view(v_user);
end $$;

create function fc_api.fanta_official_admin() returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare v_user uuid := fc_private.verified_user(); v_result jsonb;
begin
  if not fc_private.is_edition_admin(2026) then raise exception 'Admin required' using errcode = '42501'; end if;
  select jsonb_build_object(
    'revision', coalesce(c.revision, 0),
    'teamClosesAt', c.team_closes_at,
    'now', clock_timestamp(),
    'participants', (
      select coalesce(jsonb_agg(jsonb_build_object('id', r.participant_id,
        'firstName', p.first_name, 'lastName', p.last_name, 'avatarId', p.avatar_id)
        order by p.last_name, p.first_name, r.participant_id), '[]'::jsonb)
      from fc_private.secret_roster r
      join fc_private.profiles p on p.user_id = r.participant_id
      where r.game_id = g.id
    ),
    'teams', (
      select coalesce(jsonb_agg(jsonb_build_object('ownerId', t.owner_id,
        'members', t.members, 'captainId', t.captain_id, 'revision', t.revision)
        order by t.owner_id), '[]'::jsonb)
      from fc_private.fanta_official_teams t where t.fanta_id = c.id and cardinality(t.members) > 0
    )
  ) into v_result
  from fc_private.games g
  left join fc_private.fanta_official_config c on c.source_game_id = g.id
  where g.edition_id = 2026 and g.kind = 'official';
  return v_result;
end $$;

create function fc_api.fanta_official_set_deadline(p_revision integer, p_deadline timestamptz) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_user uuid := fc_private.verified_user();
  v_game uuid;
  v_config fc_private.fanta_official_config%rowtype;
begin
  if not fc_private.is_edition_admin(2026) then raise exception 'Admin required' using errcode = '42501'; end if;
  if p_deadline is null or not isfinite(p_deadline) or p_revision is null or p_revision < 0 then
    raise exception 'Invalid deadline' using errcode = '22023';
  end if;
  select g.id into v_game from fc_private.games g
    join fc_private.editions e on e.id = g.edition_id
    join fc_private.secret_state s on s.game_id = g.id
    where g.edition_id = 2026 and g.kind = 'official'
      and e.activated_at is not null and s.drawn_at is not null;
  if v_game is null then raise exception 'Draw required' using errcode = 'PT423'; end if;
  insert into fc_private.fanta_official_config(edition_id, source_game_id)
    values (2026, v_game) on conflict (edition_id) do nothing;
  select * into v_config from fc_private.fanta_official_config where edition_id = 2026 for update;
  if v_config.source_game_id <> v_game or v_config.revision <> p_revision then
    raise exception 'Stale configuration' using errcode = 'PT409';
  end if;
  update fc_private.fanta_official_config set team_closes_at = p_deadline,
    revision = revision + 1 where id = v_config.id;
  return fc_api.fanta_official_admin();
end $$;

revoke all on function fc_private.fanta_official_public_view(uuid) from public, anon, authenticated, service_role;
revoke all on function fc_api.fanta_official_me(), fc_api.fanta_official_save_team(integer,uuid[],uuid),
  fc_api.fanta_official_admin(), fc_api.fanta_official_set_deadline(integer,timestamptz)
  from public, anon, service_role;
grant execute on function fc_api.fanta_official_me(), fc_api.fanta_official_save_team(integer,uuid[],uuid),
  fc_api.fanta_official_admin(), fc_api.fanta_official_set_deadline(integer,timestamptz) to authenticated;

commit;
