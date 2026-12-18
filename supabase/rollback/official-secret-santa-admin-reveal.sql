-- Restore the previous application before removing the private reveal RPC.
begin;
drop function if exists fc_api.fanta_official_secret_santa_admin_reveal();
commit;
