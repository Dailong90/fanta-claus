begin;

-- The private reveal is available only to the explicitly authorized admin,
-- after every drawn recipient has a registered gift or non-delivery.
create function fc_api.fanta_official_secret_santa_admin_reveal() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_game uuid;
  v_roster bigint;
  v_assigned bigint;
  v_registered bigint;
  v_giver_profiles bigint;
  v_recipient_profiles bigint;
  v_result jsonb;
begin
  if auth.uid() is distinct from 'c673253e-8eff-47da-a031-f24dfc976202'::uuid
     or not coalesce(fc_private.is_edition_admin(2026),false) then
    raise exception 'Admin required' using errcode='42501';
  end if;
  select g.id into v_game from fc_private.games g
    join fc_private.editions e on e.id=g.edition_id
    join fc_private.secret_state s on s.game_id=g.id
    where g.edition_id=2026 and g.kind='official' and e.activated_at is not null and s.drawn_at is not null;
  if v_game is null then raise exception 'Draw required' using errcode='PT423'; end if;

  select count(*),count(a.giver_id),count(g.giver_id),count(giver.user_id),count(recipient.user_id)
    into v_roster,v_assigned,v_registered,v_giver_profiles,v_recipient_profiles
    from fc_private.secret_roster r
    left join fc_private.secret_assignments a on a.game_id=r.game_id and a.receiver_id=r.participant_id
    left join fc_private.fanta_official_gifts g on g.source_game_id=a.game_id and g.giver_id=a.giver_id
    left join fc_private.profiles giver on giver.user_id=a.giver_id
    left join fc_private.profiles recipient on recipient.user_id=r.participant_id
    where r.game_id=v_game;
  if v_roster=0 or v_assigned<>v_roster or v_registered<>v_roster
     or v_giver_profiles<>v_roster or v_recipient_profiles<>v_roster then
    raise exception 'Registry incomplete' using errcode='PT423';
  end if;

  select jsonb_agg(jsonb_build_object(
    'giver',jsonb_build_object('firstName',giver.first_name,'lastName',giver.last_name),
    'recipient',jsonb_build_object('firstName',recipient.first_name,'lastName',recipient.last_name)
  ) order by lower(recipient.last_name),lower(recipient.first_name),recipient.user_id)
    into v_result from fc_private.secret_assignments a
    join fc_private.profiles giver on giver.user_id=a.giver_id
    join fc_private.profiles recipient on recipient.user_id=a.receiver_id
    where a.game_id=v_game;
  return v_result;
end $$;

revoke all on function fc_api.fanta_official_secret_santa_admin_reveal() from public, anon, authenticated, service_role;
grant execute on function fc_api.fanta_official_secret_santa_admin_reveal() to authenticated;

commit;
