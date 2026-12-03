-- One real creator may take part in each new simulation, separately from the official game.
begin;
create table fc_private.simulation_accounts (
  game_id uuid primary key,
  edition_id integer not null,
  user_id uuid not null references fc_private.profiles(user_id),
  participant_id uuid not null default gen_random_uuid(),
  unique(game_id,edition_id,participant_id),
  foreign key(game_id,edition_id) references fc_private.simulations(game_id,edition_id) on delete cascade
);
alter table fc_private.simulation_accounts enable row level security;
alter table fc_private.simulation_accounts force row level security;
revoke all on fc_private.simulation_accounts from public,anon,authenticated,service_role;

create or replace function fc_private.game_roster(p_game_id uuid)
returns table(id uuid,first_name text,last_name text,avatar_id text)
language sql stable security definer set search_path='' as $$
  select p.user_id,p.first_name,p.last_name,p.avatar_id
    from fc_private.participations x join fc_private.profiles p on p.user_id=x.user_id
    join fc_private.games g on g.id=x.game_id where g.id=p_game_id and g.kind='official'
  union all
  select p.id,p.first_name,p.last_name,p.avatar_id from fc_private.simulation_participants p where p.game_id=p_game_id
  union all
  select a.participant_id,p.first_name,p.last_name,p.avatar_id
    from fc_private.simulation_accounts a join fc_private.profiles p on p.user_id=a.user_id where a.game_id=p_game_id;
$$;

create or replace function fc_api.simulation_detail(p_game_id uuid) returns jsonb
language plpgsql volatile security definer set search_path='' as $$
declare v_result jsonb; begin
  perform fc_private.require_simulation(p_game_id);
  select jsonb_build_object('id',s.game_id,'name',s.name,'revision',s.revision,'createdAt',s.created_at,
    'frozenAt',s.frozen_at,'now',fc_private.game_now(s.game_id),
    'registrationsOpen',c.registrations_open,'closesAt',c.registration_closes_at,'locked',c.enrollment_locked,
    'phase',case when c.enrollment_locked then 'locked' when fc_private.game_registration_open(s.game_id) then 'registration_open'
      when c.registration_closes_at is null then 'setup' else 'registration_closed' end,
    'participants',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'firstName',p.first_name,'lastName',p.last_name,'avatarId',p.avatar_id) order by p.last_name,p.first_name,p.id) from fc_private.simulation_participants p where p.game_id=s.game_id),'[]'::jsonb),
    'personalParticipant',(select jsonb_build_object('id',a.participant_id,'firstName',p.first_name,'lastName',p.last_name,'avatarId',p.avatar_id) from fc_private.simulation_accounts a join fc_private.profiles p on p.user_id=a.user_id where a.game_id=s.game_id),
    'participating',exists(select 1 from fc_private.simulation_accounts a where a.game_id=s.game_id and a.user_id=auth.uid()))
    into v_result from fc_private.simulations s join fc_private.game_config c on c.game_id=s.game_id where s.game_id=p_game_id;
  return v_result;
end $$;

create function fc_api.create_personal_simulation(p_name text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare uid uuid:=fc_private.verified_user(); created jsonb; g uuid; begin
  -- The existing constructor verifies the edition admin and creates all game rows atomically.
  created:=fc_api.create_simulation(p_name); g:=(created->>'id')::uuid;
  insert into fc_private.simulation_accounts(game_id,edition_id,user_id) values(g,2026,uid);
  return fc_api.simulation_detail(g);
end $$;

create or replace function fc_api.generate_simulation_participants(p_game_id uuid,p_revision integer) returns jsonb
language plpgsql security definer set search_path='' as $$
declare firsts text[]:=array['Alessia','Andrea','Beatrice','Bruno','Camilla','Carlo','Chiara','Davide','Elena','Enrico','Federica','Filippo','Francesca','Gabriele','Giulia','Giorgio','Ilaria','Lorenzo','Lucia','Marco','Martina','Matteo','Michela','Nicola','Paola','Pietro','Sara','Simone','Sofia','Valerio'];
  n integer;
begin
  perform fc_private.simulation_revision(p_game_id,p_revision);
  perform fc_private.lock_secret_game(p_game_id);
  if not fc_private.game_registration_open(p_game_id) or exists(select 1 from fc_private.simulation_participants where game_id=p_game_id) then
    raise exception 'Open empty simulation required' using errcode='PT409';
  end if;
  select 30-count(*) into n from fc_private.simulation_accounts where game_id=p_game_id;
  insert into fc_private.simulation_participants(game_id,edition_id,first_name,last_name,avatar_id)
    select p_game_id,2026,firsts[k],'Natale '||lpad(k::text,2,'0'),(array['santa','reindeer','elf','snowman'])[1+((k-1)%4)] from generate_series(1,n) k;
  update fc_private.simulations set revision=revision+1 where game_id=p_game_id;
  return fc_api.simulation_detail(p_game_id);
end $$;

create function fc_api.my_simulations() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare uid uuid:=fc_private.verified_user(); begin
  return (select coalesce(jsonb_agg(jsonb_build_object('id',s.game_id,'name',s.name,'createdAt',s.created_at) order by s.created_at desc,s.game_id),'[]'::jsonb)
    from fc_private.simulation_accounts a join fc_private.simulations s on s.game_id=a.game_id where a.user_id=uid and a.edition_id=2026);
end $$;

create function fc_api.my_simulation_secret(p_game_id uuid,p_reveal boolean default false) returns jsonb
language plpgsql volatile security definer set search_path='' as $$
declare uid uuid:=fc_private.verified_user(); participant uuid; begin
  if p_reveal is null then raise exception 'Invalid reveal request' using errcode='22023'; end if;
  select participant_id into participant from fc_private.simulation_accounts where game_id=p_game_id and user_id=uid and edition_id=2026;
  if participant is null then raise exception 'Simulation participation required' using errcode='42501'; end if;
  return fc_private.personal_secret(p_game_id,participant,p_reveal);
end $$;

revoke all on function fc_api.create_personal_simulation(text),fc_api.my_simulations(),fc_api.my_simulation_secret(uuid,boolean) from public,anon,authenticated,service_role;
grant execute on function fc_api.create_personal_simulation(text),fc_api.my_simulations(),fc_api.my_simulation_secret(uuid,boolean) to authenticated;
notify pgrst,'reload schema';
commit;
