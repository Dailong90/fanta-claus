-- B07: a single transactional domain for official and simulated Secret Santa.
-- No legacy rows, roles, active flags, emails or production configuration are changed.
begin;
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

create table fc_private.secret_state (
  game_id uuid primary key references fc_private.games(id) on delete cascade,
  revision integer not null default 0 check (revision >= 0),
  generation integer not null default 0 check (generation >= 0),
  scheduled_at timestamptz check (isfinite(scheduled_at)),
  drawn_at timestamptz,
  unlocked_at timestamptz,
  attempted_at timestamptz,
  schedule_error text check (schedule_error in ('insufficient_participants','registrations_open','inactive','failed')),
  check (unlocked_at is null or drawn_at is not null)
);
-- Immutable membership snapshot of the completed draw. Identity comes from game_roster,
-- never client input. Names/avatars remain in their authoritative profile tables.
create table fc_private.secret_roster (
  game_id uuid not null,
  edition_id integer not null,
  participant_id uuid not null,
  primary key (game_id, participant_id),
  unique(game_id,edition_id,participant_id),
  foreign key(game_id,edition_id) references fc_private.games(id,edition_id) on delete cascade
);
create function fc_private.validate_secret_member() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if not exists(select 1 from fc_private.game_roster(new.game_id) where id=new.participant_id) then
    raise exception 'Participant outside game' using errcode='23503';
  end if;
  return new;
end $$;
create trigger validate_secret_member before insert or update on fc_private.secret_roster
for each row execute function fc_private.validate_secret_member();
-- Preserve any infrastructure-seeded assignments; the B03 table had no application writer.
insert into fc_private.secret_roster(game_id,edition_id,participant_id)
select game_id,edition_id,giver_id from fc_private.secret_assignments
union select game_id,edition_id,receiver_id from fc_private.secret_assignments;
alter table fc_private.secret_assignments drop constraint secret_assignments_game_id_edition_id_giver_id_fkey;
alter table fc_private.secret_assignments drop constraint secret_assignments_game_id_edition_id_receiver_id_fkey;
alter table fc_private.secret_assignments add foreign key(game_id,edition_id,giver_id)
  references fc_private.secret_roster(game_id,edition_id,participant_id) on delete cascade;
alter table fc_private.secret_assignments add foreign key(game_id,edition_id,receiver_id)
  references fc_private.secret_roster(game_id,edition_id,participant_id) on delete cascade;
create table fc_private.secret_reveals (
  game_id uuid not null,
  giver_id uuid not null,
  revealed_at timestamptz not null default clock_timestamp(),
  primary key(game_id,giver_id),
  foreign key(game_id,giver_id) references fc_private.secret_assignments(game_id,giver_id) on delete cascade
);
-- Request receipts contain command metadata only; never assignments or recipient names.
create table fc_private.secret_commands (
  game_id uuid not null references fc_private.games(id) on delete cascade,
  request_id uuid not null,
  actor_id uuid not null references fc_private.profiles(user_id),
  command jsonb not null,
  applied_at timestamptz not null default clock_timestamp(),
  primary key(game_id,request_id)
);
do $$ declare t text; begin
  foreach t in array array['secret_state','secret_roster','secret_reveals','secret_commands'] loop
    execute format('alter table fc_private.%I enable row level security',t);
    execute format('alter table fc_private.%I force row level security',t);
    execute format('revoke all on fc_private.%I from public,anon,authenticated,service_role',t);
  end loop;
end $$;
create function fc_private.init_secret_state() returns trigger
language plpgsql security definer set search_path='' as $$
begin insert into fc_private.secret_state(game_id) values(new.id); return new; end $$;
create trigger init_secret_state after insert on fc_private.games for each row execute function fc_private.init_secret_state();
insert into fc_private.secret_state(game_id) select id from fc_private.games;

-- Consistent order with B06: simulation -> game_config -> secret_state.
create function fc_private.lock_secret_game(p_game uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
  perform 1 from fc_private.simulations where game_id=p_game for update;
  perform 1 from fc_private.game_config where game_id=p_game for update;
  if not found then raise exception 'Game not accessible' using errcode='42501'; end if;
  perform 1 from fc_private.secret_state where game_id=p_game for update;
end $$;
create function fc_private.secret_game(p_game uuid) returns uuid
language plpgsql stable security definer set search_path='' as $$
declare v_game uuid; begin
  perform fc_private.verified_user();
  if not fc_private.is_edition_admin(2026) then raise exception 'Edition admin required' using errcode='42501'; end if;
  select id into v_game from fc_private.games where edition_id=2026
    and ((p_game is null and kind='official') or (id=p_game and kind='simulation'));
  if v_game is null then raise exception 'Game not accessible' using errcode='42501'; end if;
  return v_game;
end $$;
-- An unbiased integer in [0,bound). Rejection avoids modulo bias, including small rosters.
create function fc_private.secret_random(p_bound integer) returns integer
language plpgsql volatile security definer set search_path='' as $$
declare b bytea; n bigint; lim bigint; begin
  if p_bound<1 then raise exception 'Invalid bound' using errcode='22023'; end if;
  lim:=4294967296-(4294967296 % p_bound);
  loop
    b:=extensions.gen_random_bytes(4);
    n:=get_byte(b,0)::bigint*16777216+get_byte(b,1)::bigint*65536+get_byte(b,2)::bigint*256+get_byte(b,3);
    if n<lim then return (n % p_bound)::integer; end if;
  end loop;
end $$;
create function fc_private.execute_secret_draw(p_game uuid) returns void
language plpgsql security definer set search_path='' as $$
declare ids uuid[]; receivers uuid[]; n integer; i integer; j integer; tmp uuid; valid boolean; attempt integer;
begin
  perform fc_private.lock_secret_game(p_game);
  if exists(select 1 from fc_private.secret_state where game_id=p_game and drawn_at is not null) then return; end if;
  if exists(select 1 from fc_private.games g join fc_private.editions e on e.id=g.edition_id
    where g.id=p_game and g.kind='official' and e.activated_at is null) and not fc_private.local_rehearsal_enabled() then
    raise exception 'Edition inactive' using errcode='PT423';
  end if;
  if fc_private.game_registration_open(p_game) then raise exception 'Registrations open' using errcode='PT412'; end if;
  select array_agg(id order by id) into ids from fc_private.game_roster(p_game);
  n:=coalesce(cardinality(ids),0);
  if n<2 then raise exception 'At least two participants required' using errcode='PT422'; end if;
  -- Fisher-Yates samples every permutation uniformly; reject fixed points. This permits
  -- reciprocal pairs and multiple cycles, unlike a Sattolo shuffle. Never use random().
  for attempt in 1..256 loop
    receivers:=ids;
    for i in reverse n..2 loop
      j:=fc_private.secret_random(i)+1; tmp:=receivers[i]; receivers[i]:=receivers[j]; receivers[j]:=tmp;
    end loop;
    valid:=true;
    for i in 1..n loop if ids[i]=receivers[i] then valid:=false; exit; end if; end loop;
    exit when valid;
  end loop;
  if not valid then raise exception 'Random source did not produce a valid draw' using errcode='PT503'; end if;
  if exists(select 1 from fc_private.secret_assignments where game_id=p_game) then
    raise exception 'Unexpected existing assignments' using errcode='PT409';
  end if;
  insert into fc_private.secret_roster(game_id,edition_id,participant_id)
    select p_game,g.edition_id,r.id from fc_private.games g cross join unnest(ids) r(id) where g.id=p_game;
  insert into fc_private.secret_assignments(game_id,edition_id,giver_id,receiver_id)
    select p_game,g.edition_id,ids[k],receivers[k] from fc_private.games g cross join generate_series(1,n) k where g.id=p_game;
  -- Configuration closure, permanent membership freeze and all assignments commit together.
  update fc_private.game_config set enrollment_locked=true,registrations_open=false where game_id=p_game;
  update fc_private.secret_state set drawn_at=clock_timestamp(),generation=generation+1,revision=revision+1,
    attempted_at=clock_timestamp(),schedule_error=null where game_id=p_game;
end $$;
create function fc_private.secret_status(p_game uuid) returns jsonb
language sql volatile security definer set search_path='' as $$
  select jsonb_build_object('gameId',s.game_id,'revision',s.revision,'generation',s.generation,
    'scheduledAt',s.scheduled_at,'drawnAt',s.drawn_at,'unlockedAt',s.unlocked_at,
    'registrationOpen',fc_private.game_registration_open(s.game_id),'enrollmentLocked',c.enrollment_locked,
    'closesAt',c.registration_closes_at,'now',fc_private.game_now(s.game_id),
    'participantCount',(select count(*) from fc_private.game_roster(s.game_id)),
    'assignmentCount',(select count(*) from fc_private.secret_assignments a where a.game_id=s.game_id),
    'distinctRecipientCount',(select count(distinct receiver_id) from fc_private.secret_assignments a where a.game_id=s.game_id),
    'selfAssignmentCount',(select count(*) from fc_private.secret_assignments a where a.game_id=s.game_id and a.giver_id=a.receiver_id),
    'scheduleError',s.schedule_error)
  from fc_private.secret_state s join fc_private.game_config c on c.game_id=s.game_id where s.game_id=p_game;
$$;
create function fc_api.secret_admin_status(p_game_id uuid default null) returns jsonb
language plpgsql volatile security definer set search_path='' as $$
begin return fc_private.secret_status(fc_private.secret_game(p_game_id)); end $$;
create function fc_api.manage_secret(p_game_id uuid,p_action text,p_revision integer,p_request_id uuid,p_scheduled_at timestamptz) returns jsonb
language plpgsql security definer set search_path='' as $$
declare g uuid:=fc_private.secret_game(p_game_id); uid uuid:=fc_private.verified_user(); s fc_private.secret_state;
  cmd jsonb:=jsonb_build_object('action',p_action,'revision',p_revision,'scheduledAt',p_scheduled_at); old fc_private.secret_commands;
begin
  perform fc_private.lock_secret_game(g);
  if p_request_id is null or p_revision is null then raise exception 'Command identity required' using errcode='22023'; end if;
  select * into old from fc_private.secret_commands where game_id=g and request_id=p_request_id;
  if found then
    if old.actor_id<>uid or old.command<>cmd then raise exception 'Request identity conflict' using errcode='PT409'; end if;
    return fc_private.secret_status(g);
  end if;
  select * into strict s from fc_private.secret_state where game_id=g;
  if s.revision<>p_revision then raise exception 'Stale game state' using errcode='PT409'; end if;
  if s.unlocked_at is not null then raise exception 'Results already unlocked' using errcode='PT423'; end if;
  if p_action='schedule' then
    if s.drawn_at is not null or (p_scheduled_at is not null and (not isfinite(p_scheduled_at) or p_scheduled_at<=fc_private.game_now(g))) then
      raise exception 'Invalid schedule' using errcode='22023';
    end if;
    if p_scheduled_at is not null and exists(select 1 from fc_private.game_config where game_id=g and registrations_open and registration_closes_at>p_scheduled_at) then
      raise exception 'Draw before registration closure' using errcode='22023';
    end if;
    update fc_private.secret_state set scheduled_at=p_scheduled_at,revision=revision+1,schedule_error=null where game_id=g;
  elsif p_action='draw' and p_scheduled_at is null then
    if s.drawn_at is not null then raise exception 'Draw already completed' using errcode='PT409'; end if;
    perform fc_private.execute_secret_draw(g);
  elsif p_action='cancel' and p_scheduled_at is null then
    if s.drawn_at is null then raise exception 'No completed draw' using errcode='PT409'; end if;
    delete from fc_private.secret_roster where game_id=g;
    update fc_private.secret_state set drawn_at=null,scheduled_at=null,revision=revision+1,attempted_at=null,schedule_error=null where game_id=g;
  elsif p_action='unlock' and p_scheduled_at is null then
    if s.drawn_at is null then raise exception 'No completed draw' using errcode='PT409'; end if;
    update fc_private.secret_state set unlocked_at=clock_timestamp(),revision=revision+1 where game_id=g;
  else raise exception 'Invalid command' using errcode='22023'; end if;
  insert into fc_private.secret_commands(game_id,request_id,actor_id,command) values(g,p_request_id,uid,cmd);
  return fc_private.secret_status(g);
exception
  when sqlstate '42501' or sqlstate '22023' or sqlstate 'PT409' or sqlstate 'PT412' or sqlstate 'PT422' or sqlstate 'PT423' then raise;
  -- Keep unexpected constraint details (including secret UUID pairs) out of Data API errors.
  when others then raise exception 'Secret Santa operation unavailable' using errcode='PT503';
end $$;
-- Private projection. Public wrappers below determine the only permitted participant.
create function fc_private.personal_secret(p_game uuid,p_participant uuid,p_reveal boolean) returns jsonb
language plpgsql volatile security definer set search_path='' as $$
declare v_phase text; v_recipient jsonb; s fc_private.secret_state; receiver uuid;
begin
  -- Serializes reveal with cancel/unlock; takes the same lock order as every writer.
  perform fc_private.lock_secret_game(p_game);
  select * into strict s from fc_private.secret_state where game_id=p_game;
  if not exists(select 1 from fc_private.game_roster(p_game) where id=p_participant) then v_phase:='not_enrolled';
  elsif s.unlocked_at is null then v_phase:='waiting';
  else
    select receiver_id into strict receiver from fc_private.secret_assignments where game_id=p_game and giver_id=p_participant;
    if p_reveal then insert into fc_private.secret_reveals(game_id,giver_id) values(p_game,p_participant) on conflict do nothing; end if;
    if exists(select 1 from fc_private.secret_reveals where game_id=p_game and giver_id=p_participant) then
      v_phase:='revealed';
      select jsonb_build_object('firstName',r.first_name,'lastName',r.last_name,'avatarId',r.avatar_id) into strict v_recipient
        from fc_private.game_roster(p_game) r where r.id=receiver;
    else v_phase:='ready'; end if;
  end if;
  return jsonb_build_object('phase',v_phase,'scheduledAt',s.scheduled_at,'recipient',v_recipient);
end $$;
create function fc_api.my_secret() returns jsonb
language plpgsql volatile security definer set search_path='' as $$
declare uid uuid:=fc_private.verified_user(); g uuid; begin
  select id into strict g from fc_private.games where edition_id=2026 and kind='official';
  return fc_private.personal_secret(g,uid,false);
end $$;
create function fc_api.reveal_my_secret() returns jsonb
language plpgsql security definer set search_path='' as $$
declare uid uuid:=fc_private.verified_user(); g uuid; begin
  select id into strict g from fc_private.games where edition_id=2026 and kind='official';
  return fc_private.personal_secret(g,uid,true);
end $$;
create function fc_api.simulation_secret(p_game_id uuid,p_participant_id uuid,p_reveal boolean default false) returns jsonb
language plpgsql volatile security definer set search_path='' as $$
begin
  perform fc_private.require_simulation(p_game_id);
  if p_reveal is null or not exists(select 1 from fc_private.simulation_participants where game_id=p_game_id and id=p_participant_id) then
    raise exception 'Simulated participant not accessible' using errcode='42501';
  end if;
  return fc_private.personal_secret(p_game_id,p_participant_id,p_reveal);
end $$;
create function fc_api.generate_simulation_participants(p_game_id uuid,p_revision integer) returns jsonb
language plpgsql security definer set search_path='' as $$
declare firsts text[]:=array['Alessia','Andrea','Beatrice','Bruno','Camilla','Carlo','Chiara','Davide','Elena','Enrico','Federica','Filippo','Francesca','Gabriele','Giulia','Giorgio','Ilaria','Lorenzo','Lucia','Marco','Martina','Matteo','Michela','Nicola','Paola','Pietro','Sara','Simone','Sofia','Valerio'];
begin
  perform fc_private.simulation_revision(p_game_id,p_revision);
  perform fc_private.lock_secret_game(p_game_id);
  if not fc_private.game_registration_open(p_game_id) or exists(select 1 from fc_private.simulation_participants where game_id=p_game_id) then
    raise exception 'Open empty simulation required' using errcode='PT409';
  end if;
  insert into fc_private.simulation_participants(game_id,edition_id,first_name,last_name,avatar_id)
    select p_game_id,2026,firsts[k],'Natale '||lpad(k::text,2,'0'),(array['santa','reindeer','elf','snowman'])[1+((k-1)%4)] from generate_series(1,30) k;
  update fc_private.simulations set revision=revision+1 where game_id=p_game_id;
  return fc_api.simulation_detail(p_game_id);
end $$;
-- No HTTP endpoint or bearer secret: only the infrastructure-owned pg_cron job can call this.
-- The overdue predicate recovers missed ticks. A cancelled draw has no remaining schedule.
create function fc_private.run_due_secret_draws() returns integer
language plpgsql security definer set search_path='' as $$
declare g uuid; done integer:=0; code text;
begin
  for g in select s.game_id from fc_private.secret_state s where s.scheduled_at<=fc_private.game_now(s.game_id)
    and s.drawn_at is null and s.unlocked_at is null order by s.game_id loop
    begin
      perform fc_private.lock_secret_game(g);
      -- Recheck after waiting for a competing admin or scheduler transaction.
      if not exists(select 1 from fc_private.secret_state where game_id=g and scheduled_at<=fc_private.game_now(g) and drawn_at is null and unlocked_at is null) then continue; end if;
      perform fc_private.execute_secret_draw(g); done:=done+1;
    exception when others then
      code:=sqlstate;
      update fc_private.secret_state set attempted_at=clock_timestamp(),schedule_error=case code
        when 'PT422' then 'insufficient_participants' when 'PT412' then 'registrations_open' when 'PT423' then 'inactive' else 'failed' end where game_id=g;
    end;
  end loop;
  return done;
end $$;

-- All new helpers remain inaccessible to clients, including application administrators.
revoke all on all functions in schema fc_private from public,anon,authenticated,service_role;
grant execute on function fc_private.is_edition_admin(integer) to authenticated;
revoke all on function fc_api.secret_admin_status(uuid),fc_api.manage_secret(uuid,text,integer,uuid,timestamptz),
  fc_api.my_secret(),fc_api.reveal_my_secret(),fc_api.simulation_secret(uuid,uuid,boolean),fc_api.generate_simulation_participants(uuid,integer)
  from public,anon,authenticated,service_role;
grant execute on function fc_api.secret_admin_status(uuid),fc_api.manage_secret(uuid,text,integer,uuid,timestamptz),
  fc_api.my_secret(),fc_api.reveal_my_secret(),fc_api.simulation_secret(uuid,uuid,boolean),fc_api.generate_simulation_participants(uuid,integer) to authenticated;
notify pgrst,'reload schema';
commit;
