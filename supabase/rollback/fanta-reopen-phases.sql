begin;
-- Restores command behaviour. Phase changes already requested by the admin remain valid.
drop function fc_api.fanta_command(uuid,integer,text,jsonb);
alter function fc_private.fanta_command_phase_base(uuid,integer,text,jsonb) rename to fanta_command;
alter function fc_private.fanta_command(uuid,integer,text,jsonb) set schema fc_api;
revoke all on function fc_api.fanta_command(uuid,integer,text,jsonb) from public,anon,authenticated,service_role;
grant execute on function fc_api.fanta_command(uuid,integer,text,jsonb) to authenticated;
notify pgrst,'reload schema';
commit;
