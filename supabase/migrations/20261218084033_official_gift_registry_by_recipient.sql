-- Preserve the existing giver-indexed records while exposing only recipients.
begin;

alter function fc_api.fanta_official_gift_save(uuid,text,text,text,text[],text[],integer) set schema fc_private;
alter function fc_private.fanta_official_gift_save(uuid,text,text,text,text[],text[],integer) rename to fanta_official_gift_save_by_giver;
revoke all on function fc_private.fanta_official_gift_save_by_giver(uuid,text,text,text,text[],text[],integer) from public, anon, authenticated, service_role;

create or replace function fc_api.fanta_official_registry_admin() returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare v_game uuid; v_result jsonb;
begin
  if not fc_private.is_edition_admin(2026) then raise exception 'Admin required' using errcode='42501'; end if;
  select g.id into v_game from fc_private.games g join fc_private.editions e on e.id=g.edition_id
  join fc_private.secret_state s on s.game_id=g.id where g.edition_id=2026 and g.kind='official'
    and e.activated_at is not null and s.drawn_at is not null;
  if v_game is null then raise exception 'Draw required' using errcode='PT423'; end if;
  perform fc_private.fanta_official_ensure_rules(v_game);
  if exists (select 1 from fc_private.fanta_official_gifts x
    where x.source_game_id=v_game and not exists (select 1 from fc_private.secret_assignments a
      where a.game_id=x.source_game_id and a.giver_id=x.giver_id)) then
    raise exception 'Incomplete assignments' using errcode='PT423';
  end if;
  select jsonb_build_object(
    'revision',r.rules_revision,'published',r.rules_published,
    'exchangeStarted',exists(select 1 from fc_private.fanta_official_gifts x where x.source_game_id=v_game),
    'participants',(select coalesce(jsonb_agg(jsonb_build_object('id',sr.participant_id,'firstName',p.first_name,'lastName',p.last_name,'avatarId',p.avatar_id)
       order by lower(p.last_name),lower(p.first_name),sr.participant_id),'[]'::jsonb) from fc_private.secret_roster sr join fc_private.profiles p on p.user_id=sr.participant_id where sr.game_id=v_game),
    'gifts',(select coalesce(jsonb_agg(jsonb_build_object('recipientId',a.receiver_id,'delivery',x.delivery,'categoryKey',x.category_key,'notes',x.notes,
       'malusKeys',to_jsonb(x.malus_keys),'manualSpecialKeys',to_jsonb(x.manual_special_keys),'revision',x.revision)
       order by a.receiver_id),'[]'::jsonb) from fc_private.fanta_official_gifts x join fc_private.secret_assignments a
       on a.game_id=x.source_game_id and a.giver_id=x.giver_id where x.source_game_id=v_game),
    'rules',(select coalesce(jsonb_agg(jsonb_build_object('key',rule_key,'kind',kind,'label',label,'description',description,'points',points,'threshold',threshold,'active',active,'order',sort_order)
       order by kind,sort_order,rule_key),'[]'::jsonb) from fc_private.fanta_official_rules where source_game_id=v_game)
  ) into v_result from fc_private.fanta_official_registry r where r.source_game_id=v_game;
  return v_result;
end $$;

create function fc_api.fanta_official_gift_save(p_recipient uuid,p_delivery text,p_category text,p_notes text,p_malus text[],p_specials text[],p_revision integer default null) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare v_game uuid; v_giver uuid;
begin
  if not fc_private.is_edition_admin(2026) then raise exception 'Admin required' using errcode='42501'; end if;
  select g.id into v_game from fc_private.games g join fc_private.editions e on e.id=g.edition_id
  join fc_private.secret_state s on s.game_id=g.id where g.edition_id=2026 and g.kind='official'
    and e.activated_at is not null and s.drawn_at is not null;
  if v_game is null then raise exception 'Draw required' using errcode='PT423'; end if;
  select a.giver_id into v_giver from fc_private.secret_assignments a where a.game_id=v_game and a.receiver_id=p_recipient;
  if v_giver is null then raise exception 'Invalid recipient' using errcode='22023'; end if;
  return fc_private.fanta_official_gift_save_by_giver(v_giver,p_delivery,p_category,p_notes,p_malus,p_specials,p_revision);
end $$;

revoke all on function fc_api.fanta_official_gift_save(uuid,text,text,text,text[],text[],integer) from public, anon, authenticated, service_role;
grant execute on function fc_api.fanta_official_gift_save(uuid,text,text,text,text[],text[],integer) to authenticated;

commit;
