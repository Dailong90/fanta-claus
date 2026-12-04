-- Shared, persistent trial games. No official registrations or historical rows change.
begin;
alter table fc_private.simulation_accounts drop constraint simulation_accounts_pkey;
alter table fc_private.simulation_accounts add primary key(game_id,user_id);
create index simulation_accounts_user_games on fc_private.simulation_accounts(user_id,edition_id,game_id);

create table fc_private.simulation_invitations (
  game_id uuid primary key references fc_private.simulations(game_id) on delete cascade,
  token text not null unique default encode(extensions.gen_random_bytes(32),'hex') check(token ~ '^[0-9a-f]{64}$')
);
-- Survives confirmation in a different browser. Never grants membership by itself.
create table fc_private.simulation_signup_intents (
  user_id uuid primary key references auth.users(id) on delete cascade deferrable initially deferred,
  game_id uuid not null references fc_private.simulations(game_id) on delete cascade
);
alter table fc_private.simulation_invitations enable row level security;
alter table fc_private.simulation_invitations force row level security;
alter table fc_private.simulation_signup_intents enable row level security;
alter table fc_private.simulation_signup_intents force row level security;
revoke all on fc_private.simulation_invitations,fc_private.simulation_signup_intents from public,anon,authenticated,service_role;

create or replace function fc_api.simulation_detail(p_game_id uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare result jsonb; begin
  perform fc_private.require_simulation(p_game_id);
  select jsonb_build_object('id',s.game_id,'name',s.name,'revision',s.revision,'createdAt',s.created_at,
    'frozenAt',s.frozen_at,'now',fc_private.game_now(s.game_id),
    'registrationsOpen',c.registrations_open,'closesAt',c.registration_closes_at,'locked',c.enrollment_locked,
    'phase',case when c.enrollment_locked then 'locked' when fc_private.game_registration_open(s.game_id) then 'registration_open'
      when c.registration_closes_at is null then 'setup' else 'registration_closed' end,
    'participants',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'firstName',p.first_name,'lastName',p.last_name,'avatarId',p.avatar_id) order by p.last_name,p.first_name,p.id) from fc_private.simulation_participants p where p.game_id=s.game_id),'[]'::jsonb),
    'personalParticipant',(select jsonb_build_object('id',a.participant_id,'firstName',p.first_name,'lastName',p.last_name,'avatarId',p.avatar_id) from fc_private.simulation_accounts a join fc_private.profiles p on p.user_id=a.user_id where a.game_id=s.game_id and a.user_id=auth.uid()),
    'realParticipants',coalesce((select jsonb_agg(jsonb_build_object('id',a.participant_id,'firstName',p.first_name,'lastName',p.last_name,'avatarId',p.avatar_id) order by p.last_name,p.first_name,a.participant_id) from fc_private.simulation_accounts a join fc_private.profiles p on p.user_id=a.user_id where a.game_id=s.game_id),'[]'::jsonb),
    'invitationToken',(select token from fc_private.simulation_invitations where game_id=s.game_id),
    'participating',exists(select 1 from fc_private.simulation_accounts a where a.game_id=s.game_id and a.user_id=auth.uid()))
    into result from fc_private.simulations s join fc_private.game_config c on c.game_id=s.game_id where s.game_id=p_game_id;
  return result;
end $$;

create function fc_api.create_simulation_invitation(p_game_id uuid,p_revision integer) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
  perform fc_private.simulation_revision(p_game_id,p_revision);
  if not exists(select 1 from fc_private.simulation_invitations where game_id=p_game_id) then
    if not fc_private.game_registration_open(p_game_id) then raise exception 'Open registrations required' using errcode='PT423'; end if;
    insert into fc_private.simulation_invitations(game_id) values(p_game_id);
    update fc_private.simulations set revision=revision+1 where game_id=p_game_id;
  end if;
  return fc_api.simulation_detail(p_game_id);
end $$;

create function fc_api.simulation_invitation(p_token text) returns jsonb
language sql stable security definer set search_path='' as $$
  select jsonb_build_object('id',s.game_id,'name',s.name,'registrationsOpen',fc_private.game_registration_open(s.game_id),
    'participating',exists(select 1 from fc_private.simulation_accounts a where a.game_id=s.game_id and a.user_id=auth.uid()))
  from fc_private.simulation_invitations i join fc_private.simulations s on s.game_id=i.game_id
  where i.token=p_token and s.edition_id=2026;
$$;

create function fc_api.my_shared_game(p_game_id uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare uid uuid:=fc_private.verified_user(); result jsonb; begin
  select jsonb_build_object('id',s.game_id,'name',s.name,'phase',case when t.unlocked_at is not null then 'ready' when t.drawn_at is not null then 'waiting_unlock' else 'waiting_draw' end)
    into result from fc_private.simulations s join fc_private.simulation_accounts a on a.game_id=s.game_id
    join fc_private.simulation_invitations i on i.game_id=s.game_id
    left join fc_private.secret_state t on t.game_id=s.game_id
    where s.game_id=p_game_id and s.edition_id=2026 and a.user_id=uid;
  if result is null then raise exception 'Game membership required' using errcode='42501'; end if;
  return result;
end $$;

create function fc_api.join_simulation_invitation(p_token text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare uid uuid:=fc_private.verified_user(); g uuid; begin
  select s.game_id into g from fc_private.simulation_invitations i join fc_private.simulations s on s.game_id=i.game_id
    where i.token=p_token and s.edition_id=2026 for update of s;
  if g is null then raise exception 'Invitation not available' using errcode='42501'; end if;
  if not exists(select 1 from fc_private.simulation_accounts where game_id=g and user_id=uid) then
    perform fc_private.lock_secret_game(g);
    if not fc_private.game_registration_open(g) then raise exception 'Registrations closed' using errcode='PT423'; end if;
    insert into fc_private.simulation_accounts(game_id,edition_id,user_id) values(g,2026,uid);
    update fc_private.simulations set revision=revision+1 where game_id=g;
  end if;
  delete from fc_private.simulation_signup_intents where user_id=uid;
  return fc_api.my_shared_game(g);
end $$;

create function fc_api.my_pending_simulation_invitation() returns text
language plpgsql stable security definer set search_path='' as $$
declare uid uuid:=fc_private.verified_user(); begin
  return (select i.token from fc_private.simulation_signup_intents p join fc_private.simulation_invitations i on i.game_id=p.game_id where p.user_id=uid);
end $$;

create or replace function fc_private.guard_new_auth_user() returns trigger
language plpgsql security definer set search_path='' as $$
declare invitation text:=new.raw_user_meta_data->>'fc_simulation_invite'; g uuid; begin
  if new.email is null then raise exception 'Email required' using errcode='42501'; end if;
  -- The untrusted input is only a bearer invitation, validated against private state.
  -- It never supplies identity, roles or membership, and is removed before JWT creation.
  new.raw_user_meta_data:=coalesce(new.raw_user_meta_data,'{}'::jsonb)-'fc_simulation_invite';
  delete from fc_private.auth_bootstrap where email=lower(new.email) and expires_at>clock_timestamp();
  if found then return new; end if;
  if invitation ~ '^[0-9a-f]{64}$' then
    select s.game_id into g from fc_private.simulation_invitations i join fc_private.simulations s on s.game_id=i.game_id
      where i.token=invitation and s.edition_id=2026 for share of s;
    if g is not null then
      perform 1 from fc_private.game_config where game_id=g for share;
      if fc_private.game_registration_open(g) then
        insert into fc_private.simulation_signup_intents(user_id,game_id) values(new.id,g);
        return new;
      end if;
    end if;
  end if;
  perform 1 from fc_private.game_config c join fc_private.games g on g.id=c.game_id
    where g.edition_id=2026 and g.kind='official' for share of c;
  if not fc_private.registration_allowed() then raise exception 'New registrations closed' using errcode='42501'; end if;
  return new;
end $$;

create or replace function fc_api.my_simulations() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare uid uuid:=fc_private.verified_user(); begin
  return (select coalesce(jsonb_agg(jsonb_build_object('id',s.game_id,'name',s.name,'createdAt',s.created_at,
    'shared',exists(select 1 from fc_private.simulation_invitations i where i.game_id=s.game_id)) order by s.created_at desc,s.game_id),'[]'::jsonb)
    from fc_private.simulation_accounts a join fc_private.simulations s on s.game_id=a.game_id where a.user_id=uid and a.edition_id=2026);
end $$;

revoke all on function fc_api.create_simulation_invitation(uuid,integer),fc_api.simulation_invitation(text),fc_api.my_shared_game(uuid),fc_api.join_simulation_invitation(text),fc_api.my_pending_simulation_invitation(),fc_private.guard_new_auth_user() from public,anon,authenticated,service_role;
grant execute on function fc_api.simulation_invitation(text) to anon,authenticated;
grant execute on function fc_api.create_simulation_invitation(uuid,integer),fc_api.my_shared_game(uuid),fc_api.join_simulation_invitation(text),fc_api.my_pending_simulation_invitation() to authenticated;
notify pgrst,'reload schema';
commit;
