begin;
-- Empty in every normal installation. Only the guarded local fixture command populates this.
-- This changes the registration gate, never authentication or authorization.
create table fc_private.local_rehearsal (
  singleton boolean primary key default true check (singleton),
  expires_at timestamptz not null check (isfinite(expires_at))
);
alter table fc_private.local_rehearsal enable row level security;
alter table fc_private.local_rehearsal force row level security;
revoke all on fc_private.local_rehearsal from public, anon, authenticated, service_role;
create function fc_private.local_rehearsal_enabled() returns boolean
language sql volatile security definer set search_path = '' as $$
  select exists(select 1 from fc_private.local_rehearsal where expires_at > clock_timestamp());
$$;

alter table fc_private.games add unique (id, edition_id, kind);
create table fc_private.simulations (
  game_id uuid primary key,
  edition_id integer not null,
  kind text not null default 'simulation' check (kind = 'simulation'),
  name text not null check (name = btrim(name) and length(name) between 1 and 100 and name !~ '[[:cntrl:]]'),
  created_by uuid not null references fc_private.profiles(user_id),
  created_at timestamptz not null default clock_timestamp(),
  frozen_at timestamptz check (isfinite(frozen_at)),
  revision integer not null default 0 check (revision >= 0),
  unique(game_id, edition_id),
  foreign key (game_id, edition_id, kind) references fc_private.games(id, edition_id, kind) on delete cascade
);
-- These identities have no Auth foreign key, no email and no session privileges.
create table fc_private.simulation_participants (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null,
  edition_id integer not null,
  first_name text not null check (first_name = btrim(first_name) and length(first_name) between 1 and 80 and first_name !~ '[[:cntrl:]]'),
  last_name text not null check (last_name = btrim(last_name) and length(last_name) between 1 and 80 and last_name !~ '[[:cntrl:]]'),
  avatar_id text not null check (avatar_id in ('santa','reindeer','elf','snowman')),
  unique(game_id, edition_id, id),
  foreign key(game_id, edition_id) references fc_private.simulations(game_id, edition_id) on delete cascade
);
do $$ declare t text; begin
  foreach t in array array['simulations','simulation_participants'] loop
    execute format('alter table fc_private.%I enable row level security',t);
    execute format('alter table fc_private.%I force row level security',t);
    execute format('revoke all on fc_private.%I from public, anon, authenticated, service_role',t);
  end loop;
end $$;

-- Shared domain context: official always uses database time; only a simulation can freeze it.
create function fc_private.game_now(p_game_id uuid) returns timestamptz
language sql volatile security definer set search_path = '' as $$
  select coalesce(s.frozen_at, clock_timestamp()) from fc_private.games g
    left join fc_private.simulations s on s.game_id=g.id where g.id=p_game_id;
$$;
create function fc_private.game_registration_open(p_game_id uuid) returns boolean
language sql volatile security definer set search_path = '' as $$
  select coalesce((select c.registrations_open and not c.enrollment_locked
      and c.registration_closes_at > fc_private.game_now(g.id)
      and (g.kind='simulation' or e.activated_at is not null or fc_private.local_rehearsal_enabled())
    from fc_private.game_config c join fc_private.games g on g.id=c.game_id
    join fc_private.editions e on e.id=g.edition_id where g.id=p_game_id),false);
$$;
-- Internal roster adapter for future domain services, with the same game scope and no Auth fiction.
create function fc_private.game_roster(p_game_id uuid)
returns table(id uuid, first_name text, last_name text, avatar_id text)
language sql stable security definer set search_path = '' as $$
  select p.user_id, p.first_name, p.last_name, p.avatar_id
    from fc_private.participations x join fc_private.profiles p on p.user_id=x.user_id
    join fc_private.games g on g.id=x.game_id where g.id=p_game_id and g.kind='official'
  union all
  select p.id,p.first_name,p.last_name,p.avatar_id from fc_private.simulation_participants p where p.game_id=p_game_id;
$$;
create or replace function fc_private.registration_allowed() returns boolean
language sql volatile security definer set search_path = '' as $$
  select coalesce((select fc_private.game_registration_open(id) from fc_private.games where edition_id=2026 and kind='official'),false);
$$;
create or replace function fc_api.edition_status() returns jsonb
language sql volatile security definer set search_path = '' as $$
  select jsonb_build_object('editionId',e.id,'active',e.activated_at is not null,'registrationsOpen',fc_private.registration_allowed())
    || case when fc_private.local_rehearsal_enabled() then '{"localRehearsal":true}'::jsonb else '{}'::jsonb end
    from fc_private.editions e where e.id=2026;
$$;
create or replace function fc_api.configure_registration(p_open boolean,p_closes_at timestamptz) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform fc_private.verified_user();
  if not fc_private.is_edition_admin(2026) then raise exception 'Edition admin required' using errcode='42501'; end if;
  if p_open is null or (p_closes_at is not null and not isfinite(p_closes_at)) or (p_open and (p_closes_at is null or p_closes_at<=clock_timestamp())) then raise exception 'Invalid deadline' using errcode='22023'; end if;
  if p_open and not exists(select 1 from fc_private.editions where id=2026 and activated_at is not null) and not fc_private.local_rehearsal_enabled() then raise exception 'Edition inactive' using errcode='42501'; end if;
  update fc_private.game_config c set registrations_open=p_open,registration_closes_at=p_closes_at
    from fc_private.games g where g.id=c.game_id and g.edition_id=2026 and g.kind='official' and (not c.enrollment_locked or not p_open);
  if not found then raise exception 'Enrollment permanently locked' using errcode='42501'; end if;
  return fc_api.admin_registration();
end $$;

create function fc_private.require_simulation(p_game_id uuid, p_lock boolean default false) returns void
language plpgsql security definer set search_path = '' as $$
declare v_edition integer; begin
  perform fc_private.verified_user();
  if p_lock then select edition_id into v_edition from fc_private.simulations where game_id=p_game_id for update;
  else select edition_id into v_edition from fc_private.simulations where game_id=p_game_id; end if;
  if v_edition is distinct from 2026 or not fc_private.is_edition_admin(v_edition) then raise exception 'Simulation not accessible' using errcode='42501'; end if;
end $$;
create function fc_private.simulation_revision(p_game_id uuid,p_revision integer) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform fc_private.require_simulation(p_game_id,true);
  if p_revision is null or not exists(select 1 from fc_private.simulations where game_id=p_game_id and revision=p_revision) then raise exception 'Stale simulation' using errcode='PT409'; end if;
end $$;
create function fc_api.simulation_detail(p_game_id uuid) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare v_result jsonb; begin
  perform fc_private.require_simulation(p_game_id);
  select jsonb_build_object('id',s.game_id,'name',s.name,'revision',s.revision,'createdAt',s.created_at,
      'frozenAt',s.frozen_at,'now',fc_private.game_now(s.game_id),
      'registrationsOpen',c.registrations_open,'closesAt',c.registration_closes_at,'locked',c.enrollment_locked,
      'phase',case when c.enrollment_locked then 'locked' when fc_private.game_registration_open(s.game_id) then 'registration_open'
        when c.registration_closes_at is null then 'setup' else 'registration_closed' end,
      'participants',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'firstName',p.first_name,'lastName',p.last_name,'avatarId',p.avatar_id) order by p.last_name,p.first_name,p.id) from fc_private.simulation_participants p where p.game_id=s.game_id),'[]'::jsonb))
    into v_result from fc_private.simulations s join fc_private.game_config c on c.game_id=s.game_id where s.game_id=p_game_id;
  return v_result;
end $$;
create function fc_api.list_simulations() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform fc_private.verified_user();
  if not fc_private.is_edition_admin(2026) then raise exception 'Edition admin required' using errcode='42501'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('id',s.game_id,'name',s.name,'createdAt',s.created_at) order by s.created_at desc,s.game_id),'[]'::jsonb) from fc_private.simulations s where edition_id=2026);
end $$;
create function fc_api.create_simulation(p_name text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid:=fc_private.verified_user(); v_game uuid; begin
  if not fc_private.is_edition_admin(2026) then raise exception 'Edition admin required' using errcode='42501'; end if;
  insert into fc_private.games(edition_id,kind) values(2026,'simulation') returning id into v_game;
  insert into fc_private.simulations(game_id,edition_id,name,created_by) values(v_game,2026,p_name,v_uid);
  insert into fc_private.game_config(game_id,edition_id) values(v_game,2026);
  return fc_api.simulation_detail(v_game);
end $$;
create function fc_api.configure_simulation(p_game_id uuid,p_revision integer,p_name text,p_open boolean,p_closes_at timestamptz,p_frozen_at timestamptz) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_now timestamptz; begin
  perform fc_private.simulation_revision(p_game_id,p_revision);
  if p_open is null or (p_frozen_at is not null and not isfinite(p_frozen_at)) or (p_closes_at is not null and not isfinite(p_closes_at)) then raise exception 'Invalid configuration' using errcode='22023'; end if;
  v_now:=coalesce(p_frozen_at,clock_timestamp());
  -- Advancing the clock beyond an existing deadline closes the phase; reopening requires a future deadline.
  if p_open and (p_closes_at is null or (p_closes_at<=v_now and not exists(select 1 from fc_private.game_config where game_id=p_game_id and registrations_open and registration_closes_at=p_closes_at))) then raise exception 'Invalid deadline' using errcode='22023'; end if;
  update fc_private.game_config set registrations_open=p_open,registration_closes_at=p_closes_at where game_id=p_game_id and (not enrollment_locked or not p_open);
  if not found then raise exception 'Enrollment locked' using errcode='42501'; end if;
  update fc_private.simulations set name=p_name,frozen_at=p_frozen_at,revision=revision+1 where game_id=p_game_id;
  return fc_api.simulation_detail(p_game_id);
end $$;
create function fc_api.simulation_participant(p_game_id uuid,p_revision integer,p_action text,p_participant_id uuid,p_first_name text,p_last_name text,p_avatar_id text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform fc_private.simulation_revision(p_game_id,p_revision);
  if p_action='create' and p_participant_id is null then
    if not fc_private.game_registration_open(p_game_id) then raise exception 'Enrollment closed' using errcode='42501'; end if;
    insert into fc_private.simulation_participants(game_id,edition_id,first_name,last_name,avatar_id) values(p_game_id,2026,p_first_name,p_last_name,p_avatar_id);
  elsif p_action='update' and p_participant_id is not null then
    update fc_private.simulation_participants set first_name=p_first_name,last_name=p_last_name,avatar_id=p_avatar_id where game_id=p_game_id and id=p_participant_id;
    if not found then raise exception 'Participant not accessible' using errcode='42501'; end if;
  elsif p_action='delete' and p_participant_id is not null then
    if exists(select 1 from fc_private.game_config where game_id=p_game_id and enrollment_locked) then raise exception 'Enrollment locked' using errcode='42501'; end if;
    delete from fc_private.simulation_participants where game_id=p_game_id and id=p_participant_id;
    if not found then raise exception 'Participant not accessible' using errcode='42501'; end if;
  else raise exception 'Invalid participant action' using errcode='22023'; end if;
  update fc_private.simulations set revision=revision+1 where game_id=p_game_id;
  return fc_api.simulation_detail(p_game_id);
end $$;
create function fc_api.delete_simulation(p_game_id uuid,p_revision integer,p_confirmation text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform fc_private.simulation_revision(p_game_id,p_revision);
  if p_confirmation is null or not exists(select 1 from fc_private.simulations where game_id=p_game_id and name=p_confirmation) then raise exception 'Explicit confirmation required' using errcode='22023'; end if;
  -- Scoped transaction. Future domain FK dependencies must be handled explicitly in B07-B09.
  delete from fc_private.game_config where game_id=p_game_id;
  delete from fc_private.games where id=p_game_id and kind='simulation' and edition_id=2026;
  return jsonb_build_object('deletedId',p_game_id);
end $$;
revoke all on function fc_private.local_rehearsal_enabled(),fc_private.game_now(uuid),fc_private.game_registration_open(uuid),fc_private.game_roster(uuid),fc_private.require_simulation(uuid,boolean),fc_private.simulation_revision(uuid,integer) from public,anon,authenticated,service_role;
revoke all on function fc_api.simulation_detail(uuid),fc_api.list_simulations(),fc_api.create_simulation(text),fc_api.configure_simulation(uuid,integer,text,boolean,timestamptz,timestamptz),fc_api.simulation_participant(uuid,integer,text,uuid,text,text,text),fc_api.delete_simulation(uuid,integer,text) from public,anon,authenticated,service_role;
grant execute on function fc_api.simulation_detail(uuid),fc_api.list_simulations(),fc_api.create_simulation(text),fc_api.configure_simulation(uuid,integer,text,boolean,timestamptz,timestamptz),fc_api.simulation_participant(uuid,integer,text,uuid,text,text,text),fc_api.delete_simulation(uuid,integer,text) to authenticated;
notify pgrst,'reload schema';
commit;
