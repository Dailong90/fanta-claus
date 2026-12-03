-- Run only against an explicitly authorized database after the simulation_accounts migration.
-- Every fixture, including the verified user B, is rolled back by the inner subtransaction.
-- No email, password, token or permanent account is created. Existing games are never mutated.
do $$
declare admin_uid uuid; other_uid uuid:=gen_random_uuid(); g uuid; other_game uuid; deleted_game uuid; member uuid;
  v jsonb; first_result jsonb; retry uuid:=gen_random_uuid(); completed boolean:=false;
  test_email text:='release-check-'||gen_random_uuid()::text||'@example.invalid';
begin
  select user_id into admin_uid from fc_private.edition_admins where edition_id=2026 limit 1;
  if admin_uid is null then raise exception 'A verified edition administrator is required'; end if;
  begin
    perform set_config('request.jwt.claim.sub',admin_uid::text,true);
    v:=fc_api.create_personal_simulation('Transactional simulation account verification');
    g:=(v->>'id')::uuid;
    if v->>'participating'<>'true' or v->'personalParticipant'='null'::jsonb then raise exception 'Creator not enrolled'; end if;
    if (select count(*) from fc_private.game_roster(g))<>1 then raise exception 'Initial roster must contain only creator'; end if;
    if not exists(select 1 from jsonb_array_elements(fc_api.my_simulations()) x where x->>'id'=g::text) then raise exception 'Membership missing from profile'; end if;
    select participant_id into member from fc_private.simulation_accounts where game_id=g and user_id=admin_uid;
    if member is null or member=admin_uid then raise exception 'Simulation identity must be scoped separately'; end if;

    v:=fc_api.create_simulation('Transactional separate game verification');other_game:=(v->>'id')::uuid;
    begin perform fc_api.my_simulation_secret(other_game,false); raise exception 'Another game was exposed'; exception when insufficient_privilege then null; end;
    perform fc_api.configure_simulation(g,0,'Transactional simulation account verification',true,clock_timestamp()+interval '1 hour',null);
    v:=fc_api.generate_simulation_participants(g,1);
    if jsonb_array_length(v->'participants')<>29 or (select count(*) from fc_private.game_roster(g))<>30 then raise exception 'Expected real creator plus 29 fictional participants'; end if;
    begin perform fc_api.generate_simulation_participants(g,1);raise exception 'Stale retry accepted';exception when sqlstate 'PT409' then null;end;
    begin perform fc_api.generate_simulation_participants(g,2);raise exception 'Duplicate generation accepted';exception when sqlstate 'PT409' then null;end;
    if (fc_api.my_simulation_secret(g,true)->>'phase')<>'waiting' or exists(select 1 from fc_private.secret_reveals where game_id=g) then raise exception 'Premature reveal'; end if;
    perform fc_api.configure_simulation(g,2,'Transactional simulation account verification',false,null,null);
    v:=fc_api.manage_secret(g,'draw',0,retry,null);
    if (v->>'assignmentCount')::integer<>30 or (v->>'distinctRecipientCount')::integer<>30 or (v->>'selfAssignmentCount')::integer<>0 then raise exception 'Draw invariants violated'; end if;
    if not exists(select 1 from fc_private.secret_assignments where game_id=g and giver_id=member) then raise exception 'Real account excluded from draw'; end if;
    perform fc_api.manage_secret(g,'draw',0,retry,null);
    if (select generation from fc_private.secret_state where game_id=g)<>1 then raise exception 'Retry repeated draw'; end if;
    begin perform fc_api.simulation_secret(g,member,true);raise exception 'Admin preview exposed a real participant';exception when insufficient_privilege then null;end;
    if (fc_api.my_simulation_secret(g,false)->>'phase')<>'waiting' then raise exception 'Recipient visible before unlock'; end if;
    perform fc_api.manage_secret(g,'unlock',1,gen_random_uuid(),null);
    v:=fc_api.my_simulation_secret(g,false);
    if v->>'phase'<>'ready' or v->>'recipient' is not null then raise exception 'Read revealed name before click'; end if;
    first_result:=fc_api.my_simulation_secret(g,true);
    if first_result->>'phase'<>'revealed' or first_result->>'recipient' is null then raise exception 'Own reveal failed'; end if;
    if fc_api.my_simulation_secret(g,false)<>first_result or fc_api.my_simulation_secret(g,true)<>first_result then raise exception 'Recipient changed after retry or reload'; end if;
    if (select count(*) from fc_private.secret_reveals where game_id=g and giver_id=member)<>1 then raise exception 'Duplicate reveal persistence'; end if;
    begin perform fc_api.configure_simulation(g,3,'Transactional simulation account verification',true,clock_timestamp()+interval '1 hour',null);raise exception 'Drawn roster reopened';exception when insufficient_privilege then null;end;
    v:=fc_api.create_personal_simulation('Transactional membership deletion verification');deleted_game:=(v->>'id')::uuid;
    perform fc_api.delete_simulation(deleted_game,0,'Transactional membership deletion verification');
    if exists(select 1 from fc_private.simulation_accounts where game_id=deleted_game) or not exists(select 1 from fc_private.profiles where user_id=admin_uid) then raise exception 'Scoped deletion affected real profile';end if;

    -- Create a verified non-admin solely inside this rollback-only subtransaction.
    insert into fc_private.auth_bootstrap(email,expires_at) values(test_email,clock_timestamp()+interval '1 minute');
    insert into auth.users(id,instance_id,aud,role,email,email_confirmed_at,created_at,updated_at,raw_app_meta_data,raw_user_meta_data)
      values(other_uid,'00000000-0000-0000-0000-000000000000','authenticated','authenticated',test_email,clock_timestamp(),clock_timestamp(),clock_timestamp(),'{}','{}');
    insert into fc_private.profiles(user_id,first_name,last_name,avatar_id) values(other_uid,'Release','Verification','elf');
    perform set_config('request.jwt.claim.sub',other_uid::text,true);
    if fc_api.my_simulations()<>'[]'::jsonb then raise exception 'User B discovered user A simulations'; end if;
    begin perform fc_api.my_simulation_secret(g,false);raise exception 'User B read user A result';exception when insufficient_privilege then null;end;
    begin perform fc_api.my_simulation_secret(g,true);raise exception 'User B revealed user A result';exception when insufficient_privilege then null;end;
    begin perform fc_api.create_personal_simulation('Unauthorized');raise exception 'Non-admin created simulation';exception when insufficient_privilege then null;end;
    perform set_config('request.jwt.claim.sub','',true);
    begin perform fc_api.my_simulations();raise exception 'Anonymous profile access';exception when insufficient_privilege then null;end;
    begin perform fc_api.my_simulation_secret(g,true);raise exception 'Anonymous reveal';exception when insufficient_privilege then null;end;

    if has_function_privilege('anon','fc_api.my_simulation_secret(uuid,boolean)','execute')
      or has_function_privilege('anon','fc_api.create_personal_simulation(text)','execute')
      or has_table_privilege('authenticated','fc_private.simulation_accounts','select') then raise exception 'Unexpected direct grants'; end if;
    completed:=true;
    raise exception using errcode='PZ001',message='Rollback verified fixtures';
  exception when sqlstate 'PZ001' then
    if not completed then raise exception 'Verification incomplete'; end if;
  end;
  if exists(select 1 from fc_private.games where id in (g,other_game)) or exists(select 1 from auth.users where id=other_uid) then raise exception 'Verification fixtures escaped rollback'; end if;
end $$;
