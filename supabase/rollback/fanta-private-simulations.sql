-- Soft rollback: revert the app deployment first. Preserve every trial and official row.
begin;
revoke execute on function fc_api.fanta_list(),fc_api.fanta_create(text),fc_api.fanta_detail(uuid),
  fc_api.fanta_command(uuid,integer,text,jsonb),fc_api.fanta_delete(uuid,integer,text) from authenticated;
notify pgrst,'reload schema';
commit;
-- Recovery, after checking the matching application build: grant EXECUTE on these same
-- five signatures to authenticated. Their creator/admin guards remain mandatory.
