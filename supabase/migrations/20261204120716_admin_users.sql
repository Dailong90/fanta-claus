-- Narrow administrator capabilities. No service-role key and no assignment reads.
-- Applying this migration does not change existing accounts, memberships or games.
begin;
create function fc_private.require_user_admin() returns uuid
language plpgsql stable security definer set search_path='' as $$
declare uid uuid:=fc_private.verified_user(); begin
  if not fc_private.is_edition_admin(2026) then raise exception 'Administrator required' using errcode='42501'; end if;
  return uid;
end $$;

create function fc_private.user_deletion_block(p_user uuid) returns text
language sql stable security definer set search_path='' as $$
  select case
    when p_user=auth.uid() then 'self'
    when exists(select 1 from fc_private.edition_admins where user_id=p_user) then 'admin'
    when exists(select 1 from fc_private.game_config c where c.enrollment_locked and
      (exists(select 1 from fc_private.participations p where p.game_id=c.game_id and p.user_id=p_user)
       or exists(select 1 from fc_private.simulation_accounts a where a.game_id=c.game_id and a.user_id=p_user))) then 'drawn'
    when exists(select 1 from fc_private.simulations where created_by=p_user)
      or exists(select 1 from fc_private.secret_commands where actor_id=p_user)
      or exists(select 1 from fc_private.editions where activated_by=p_user) then 'history'
    else null end;
$$;

create function fc_api.admin_users(p_search text default '',p_page integer default 1) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare result jsonb; begin
  perform fc_private.require_user_admin();
  if p_search is null or length(p_search)>200 or p_page is null or p_page<1 or p_page>100000 then
    raise exception 'Invalid search' using errcode='22023'; end if;
  with filtered as (
    select u.id,u.email,u.email_confirmed_at,u.created_at,u.last_sign_in_at,p.first_name,p.last_name,p.avatar_id
    from auth.users u left join fc_private.profiles p on p.user_id=u.id
    where u.email is not null and (p_search='' or strpos(lower(u.email||' '||coalesce(p.first_name,'')||' '||coalesce(p.last_name,'')),lower(btrim(p_search)))>0)
  ), paged as (select * from filtered order by lower(coalesce(last_name,'')),lower(coalesce(first_name,'')),id limit 25 offset (p_page-1)*25)
  select jsonb_build_object('total',(select count(*) from filtered),'page',p_page,'pageSize',25,
    'users',coalesce((select jsonb_agg(jsonb_build_object('id',u.id,'email',u.email,'emailConfirmed',u.email_confirmed_at is not null,
      'createdAt',u.created_at,'lastSignInAt',u.last_sign_in_at,
      'profile',case when u.first_name is null then null else jsonb_build_object('firstName',u.first_name,'lastName',u.last_name,'avatarId',u.avatar_id) end,
      'isAdmin',exists(select 1 from fc_private.edition_admins a where a.user_id=u.id and a.edition_id=2026),
      'deletionBlock',fc_private.user_deletion_block(u.id),
      'gameIds',coalesce((select jsonb_agg(game_id order by game_id) from (
        select game_id from fc_private.participations where user_id=u.id and edition_id=2026
        union select game_id from fc_private.simulation_accounts where user_id=u.id and edition_id=2026) memberships),'[]'::jsonb))
      order by lower(coalesce(u.last_name,'')),lower(coalesce(u.first_name,'')),u.id) from paged u),'[]'::jsonb),
    'games',coalesce((select jsonb_agg(jsonb_build_object('id',g.id,'kind',g.kind,'name',case when g.kind='official' then 'Partita ufficiale 2026' else s.name end,
      'locked',c.enrollment_locked) order by g.kind,s.created_at desc,g.id)
      from fc_private.games g join fc_private.game_config c on c.game_id=g.id left join fc_private.simulations s on s.game_id=g.id
      where g.edition_id=2026),'[]'::jsonb)) into result;
  return result;
end $$;

-- Same lock order as draw/join/configuration, including concurrent scheduled draws.
create function fc_private.lock_user_games() returns void
language plpgsql security definer set search_path='' as $$
declare g uuid; begin
  for g in select id from fc_private.games where edition_id=2026 order by id loop
    perform fc_private.lock_secret_game(g);
  end loop;
end $$;

create function fc_api.admin_set_user_games(p_user_id uuid,p_game_ids uuid[],p_expected_game_ids uuid[]) returns jsonb
language plpgsql security definer set search_path='' as $$
declare current_ids uuid[]; desired uuid[]; expected uuid[]; g record; member boolean; wanted boolean; begin
  perform fc_private.require_user_admin();
  if p_user_id is null or p_game_ids is null or p_expected_game_ids is null
    or array_position(p_game_ids,null) is not null or array_position(p_expected_game_ids,null) is not null then
    raise exception 'Invalid games' using errcode='22023'; end if;
  perform 1 from auth.users where id=p_user_id for update;
  if not found then raise exception 'User missing' using errcode='PT404'; end if;
  perform fc_private.lock_user_games();
  select coalesce(array_agg(id order by id),'{}'::uuid[]) into desired from (select distinct unnest(p_game_ids) id) x;
  select coalesce(array_agg(id order by id),'{}'::uuid[]) into expected from (select distinct unnest(p_expected_game_ids) id) x;
  if cardinality(desired)<>cardinality(p_game_ids) or cardinality(expected)<>cardinality(p_expected_game_ids)
    or exists(select 1 from unnest(desired) x(id) where not exists(select 1 from fc_private.games where id=x.id and edition_id=2026)) then
    raise exception 'Invalid games' using errcode='22023'; end if;
  select coalesce(array_agg(game_id order by game_id),'{}'::uuid[]) into current_ids from (
    select game_id from fc_private.participations where user_id=p_user_id and edition_id=2026
    union select game_id from fc_private.simulation_accounts where user_id=p_user_id and edition_id=2026) x;
  if current_ids<>expected then raise exception 'Membership changed' using errcode='PT409'; end if;
  for g in select games.id,games.kind,c.enrollment_locked from fc_private.games games join fc_private.game_config c on c.game_id=games.id where games.edition_id=2026 order by games.id loop
    member:=g.id=any(current_ids); wanted:=g.id=any(desired);
    if member=wanted then continue; end if;
    if g.enrollment_locked then raise exception 'Drawn game protected' using errcode='PUM01'; end if;
    if wanted then
      if not exists(select 1 from auth.users u join fc_private.profiles p on p.user_id=u.id where u.id=p_user_id and u.email_confirmed_at is not null) then
        raise exception 'Verified completed profile required' using errcode='PUM02'; end if;
      if g.kind='official' then
        insert into fc_private.participations(game_id,edition_id,user_id) values(g.id,2026,p_user_id);
      else
        insert into fc_private.simulation_accounts(game_id,edition_id,user_id) values(g.id,2026,p_user_id);
      end if;
    else
      if g.kind='official' then delete from fc_private.participations where game_id=g.id and user_id=p_user_id;
      else delete from fc_private.simulation_accounts where game_id=g.id and user_id=p_user_id; end if;
    end if;
    if g.kind='simulation' then update fc_private.simulations set revision=revision+1 where game_id=g.id; end if;
  end loop;
  return jsonb_build_object('ok',true);
end $$;

create function fc_api.admin_delete_user(p_user_id uuid,p_confirmation text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare target_email text; g uuid; begin
  perform fc_private.require_user_admin();
  if p_user_id is null or p_confirmation is null or length(p_confirmation)>254 then raise exception 'Invalid confirmation' using errcode='22023'; end if;
  if p_user_id=auth.uid() then raise exception 'Protected account' using errcode='PUM03'; end if;
  select email into target_email from auth.users where id=p_user_id for update;
  if not found then return jsonb_build_object('ok',true); end if;
  if p_confirmation<>target_email then raise exception 'Invalid confirmation' using errcode='22023'; end if;
  perform fc_private.lock_user_games();
  if fc_private.user_deletion_block(p_user_id) is not null then raise exception 'Protected account' using errcode='PUM03'; end if;
  -- Preserve every game, draw, command receipt and legacy row. Foreign keys make
  -- unexpected references fail the whole transaction, never a partial deletion.
  for g in select game_id from fc_private.simulation_accounts where user_id=p_user_id loop
    update fc_private.simulations set revision=revision+1 where game_id=g;
  end loop;
  delete from fc_private.participations where user_id=p_user_id;
  delete from fc_private.simulation_accounts where user_id=p_user_id;
  delete from fc_private.profiles where user_id=p_user_id;
  delete from auth.users where id=p_user_id;
  return jsonb_build_object('ok',true);
end $$;

-- bcrypt is the Supabase Auth password format. This capability never returns an
-- Auth row/hash/token and avoids introducing a broadly privileged service key.
create function fc_api.admin_set_user_password(p_user_id uuid,p_password text) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
  perform fc_private.require_user_admin();
  if p_user_id is null or p_password is null or length(p_password)<8 or octet_length(p_password)>72 then
    raise exception 'Invalid password' using errcode='22023'; end if;
  perform 1 from auth.users where id=p_user_id for update;
  if not found then raise exception 'User missing' using errcode='PT404'; end if;
  update auth.users set encrypted_password=extensions.crypt(p_password,extensions.gen_salt('bf',10)),
    recovery_token='',recovery_sent_at=null,reauthentication_token='',reauthentication_sent_at=null,updated_at=clock_timestamp()
    where id=p_user_id;
  delete from auth.one_time_tokens where user_id=p_user_id and token_type::text in ('recovery_token','reauthentication_token');
  delete from auth.refresh_tokens where user_id=p_user_id::text;
  delete from auth.sessions where user_id=p_user_id;
  return jsonb_build_object('ok',true);
end $$;

revoke all on function fc_private.require_user_admin(),fc_private.user_deletion_block(uuid),fc_private.lock_user_games(),
  fc_api.admin_users(text,integer),fc_api.admin_set_user_games(uuid,uuid[],uuid[]),fc_api.admin_delete_user(uuid,text),fc_api.admin_set_user_password(uuid,text)
  from public,anon,authenticated,service_role;
grant execute on function fc_api.admin_users(text,integer),fc_api.admin_set_user_games(uuid,uuid[],uuid[]),fc_api.admin_delete_user(uuid,text),fc_api.admin_set_user_password(uuid,text) to authenticated;
notify pgrst,'reload schema';
commit;
