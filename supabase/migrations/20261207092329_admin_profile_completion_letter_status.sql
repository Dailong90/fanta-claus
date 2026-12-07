-- Capabilities only: applying this migration never changes account or game data.
begin;

create function fc_api.admin_available_avatars() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  perform fc_private.require_user_admin();
  -- Unlike available_avatars(), the administrator's own avatar is occupied too.
  return (select coalesce(jsonb_agg(a.id order by a.ordinal),'[]'::jsonb)
    from fc_private.avatars a where not exists (
      select 1 from fc_private.profiles p where p.avatar_key=a.id));
end $$;

create function fc_api.admin_complete_user_profile(p_user_id uuid,p_first_name text,p_last_name text,p_avatar_id text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare confirmed boolean; begin
  perform fc_private.require_user_admin();
  if p_user_id is null or p_first_name is null or p_last_name is null or p_avatar_id is null
    or p_first_name<>btrim(p_first_name) or p_last_name<>btrim(p_last_name)
    or length(p_first_name) not between 1 and 80 or length(p_last_name) not between 1 and 80
    or (p_first_name||p_last_name) ~ '[[:cntrl:]]' then
    raise exception 'Invalid profile' using errcode='22023'; end if;
  -- Block account deletion, but allow the owner's FK KEY SHARE while they hold
  -- the avatar lock; FOR UPDATE here would invert those two lock dependencies.
  select email_confirmed_at is not null and email is not null into confirmed from auth.users where id=p_user_id for no key update;
  if not found then raise exception 'User missing' using errcode='PT404'; end if;
  if not confirmed then raise exception 'Confirmed email required' using errcode='PUM04'; end if;
  perform pg_advisory_xact_lock(2026,50001);
  -- Includes a profile concurrently completed by its owner. Never update/upsert it.
  if exists(select 1 from fc_private.profiles where user_id=p_user_id) then
    raise exception 'Profile already completed' using errcode='PT409'; end if;
  if not exists(select 1 from fc_private.avatars where id=p_avatar_id) then
    raise exception 'Invalid avatar' using errcode='22023'; end if;
  begin
    insert into fc_private.profiles(user_id,first_name,last_name,avatar_id)
      values(p_user_id,p_first_name,p_last_name,p_avatar_id);
  exception when unique_violation then
    raise exception 'Avatar already assigned' using errcode='PAV01';
  end;
  return jsonb_build_object('ok',true);
end $$;

create or replace function fc_api.admin_users(p_search text default '',p_page integer default 1) returns jsonb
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
      -- Only the giver's own opening flag. No assignment table or recipient is read.
      -- NULL means this account has no letter in the current official draw.
      'officialLetterOpened',(select exists(select 1 from fc_private.secret_reveals r where r.game_id=g.id and r.giver_id=u.id)
        from fc_private.games g join fc_private.secret_state s on s.game_id=g.id
        join fc_private.secret_roster roster on roster.game_id=g.id and roster.participant_id=u.id
        where g.edition_id=2026 and g.kind='official' and s.drawn_at is not null),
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

revoke all on function fc_api.admin_available_avatars(),fc_api.admin_complete_user_profile(uuid,text,text,text)
  from public,anon,authenticated,service_role;
grant execute on function fc_api.admin_available_avatars(),fc_api.admin_complete_user_profile(uuid,text,text,text) to authenticated;
notify pgrst,'reload schema';
commit;
