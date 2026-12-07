-- Restore previous capabilities without deleting profiles, memberships or reveal records.
begin;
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
drop function fc_api.admin_complete_user_profile(uuid,text,text,text);
drop function fc_api.admin_available_avatars();
notify pgrst,'reload schema';
commit;
