-- Restore the admin-only read. Deadline values and write permissions are preserved.
begin;
create or replace function fc_api.gift_delivery_status(p_game_id uuid default null) returns jsonb
language plpgsql security definer set search_path='' as $$
begin return fc_private.delivery_status(fc_private.delivery_game(p_game_id)); end $$;
revoke all on function fc_api.gift_delivery_status(uuid) from public,anon,authenticated,service_role;
grant execute on function fc_api.gift_delivery_status(uuid) to authenticated;
notify pgrst,'reload schema';
commit;
