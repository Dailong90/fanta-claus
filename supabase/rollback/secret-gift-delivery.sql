-- Recovery only: first restore the previous application deployment.
-- Export fc_private.gift_delivery before this rollback if dates have been saved.
-- Never run automatically; it removes the new settings, not Secret Santa data.
begin;
drop function fc_api.set_gift_delivery(uuid,integer,uuid,timestamptz);
drop function fc_api.gift_delivery_status(uuid);
drop function fc_private.delivery_status(uuid);
drop function fc_private.delivery_game(uuid);
drop table fc_private.gift_delivery;
notify pgrst,'reload schema';
commit;
