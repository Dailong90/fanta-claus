-- Allow participants to read only their official game's delivery countdown.
-- Simulation reads and all writes retain the existing personal admin gate.
begin;
create or replace function fc_api.gift_delivery_status(p_game_id uuid default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare uid uuid:=fc_private.verified_user(); g uuid;
begin
  if p_game_id is not null then
    return fc_private.delivery_status(fc_private.delivery_game(p_game_id));
  end if;
  select games.id into g from fc_private.games games
    join fc_private.participations p on p.game_id=games.id and p.edition_id=games.edition_id
    where games.kind='official' and games.edition_id=2026 and p.user_id=uid;
  if g is null then
    -- Preserve the existing admin configuration screen before enrollment.
    g:=fc_private.delivery_game(null);
  end if;
  return fc_private.delivery_status(g);
end $$;
revoke all on function fc_api.gift_delivery_status(uuid) from public,anon,authenticated,service_role;
grant execute on function fc_api.gift_delivery_status(uuid) to authenticated;
notify pgrst,'reload schema';
commit;
