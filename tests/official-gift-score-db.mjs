// Run only against the named local Supabase Docker container. Every change rolls back.
import { spawnSync } from 'node:child_process';
import { readFile, readdir } from 'node:fs/promises';
import { resolve } from 'node:path';

const recipientMode=process.argv[2]==='--recipients';
const correctionsMode=process.argv[2]==='--corrections';
const publicationMode=process.argv[2]==='--publication'||correctionsMode;
const previewMode=process.argv[2]==='--preview'||publicationMode||recipientMode;
const mvpMode=process.argv[2]==='--mvp'||previewMode;
const fixtureContainer=mvpMode?undefined:process.argv[2];
if (fixtureContainer && !/^fanta-claus-score-race-[0-9]+$/.test(fixtureContainer)) throw new Error('Temporary concurrency container required');
const migration = async file => (await readFile(new URL(`../supabase/migrations/${file}`, import.meta.url), 'utf8'))
  .replace(/^\s*(begin|commit)\s*;\s*$/gim, '');

const setup = `
begin;
do $$ begin
  if to_regclass('fc_private.fanta_official_gifts') is not null
    or to_regclass('fc_private.fanta_official_config') is not null
    or exists(select 1 from fc_private.secret_roster)
    or exists(select 1 from fc_private.secret_assignments) then
    raise exception 'Unexpected local database state';
  end if;
end $$;
insert into fc_private.auth_bootstrap values
 ('score-test-a@example.test',now()+interval '1 hour'),
 ('score-test-b@example.test',now()+interval '1 hour'),
 ('score-test-c@example.test',now()+interval '1 hour');
insert into auth.users(id,email,email_confirmed_at) values
 ('a1000000-0000-0000-0000-000000009901','score-test-a@example.test',now()),
 ('a1000000-0000-0000-0000-000000009902','score-test-b@example.test',now()),
 ('a1000000-0000-0000-0000-000000009903','score-test-c@example.test',now());
select set_config('request.jwt.claim.sub','a1000000-0000-0000-0000-000000009901',true);
set local role authenticated; select fc_api.create_profile('Test A','Score','${fixtureContainer?'001':'elf'}'); reset role;
select set_config('request.jwt.claim.sub','a1000000-0000-0000-0000-000000009902',true);
set local role authenticated; select fc_api.create_profile('Test B','Score','${fixtureContainer?'002':'santa'}'); reset role;
select set_config('request.jwt.claim.sub','a1000000-0000-0000-0000-000000009903',true);
set local role authenticated; select fc_api.create_profile('Test C','Score','${fixtureContainer?'003':'reindeer'}'); reset role;
call fc_private.set_edition_admin('a1000000-0000-0000-0000-000000009901',2026,true);
update fc_private.editions set activated_at=clock_timestamp() where id=2026;
update fc_private.secret_state set drawn_at=clock_timestamp() where game_id=(select id from fc_private.games where edition_id=2026 and kind='official');
insert into fc_private.participations(game_id,edition_id,user_id)
select g.id,2026,p.id from fc_private.games g cross join (values
 ('a1000000-0000-0000-0000-000000009901'::uuid),('a1000000-0000-0000-0000-000000009902'::uuid),('a1000000-0000-0000-0000-000000009903'::uuid)) p(id)
where g.edition_id=2026 and g.kind='official';
insert into fc_private.secret_roster(game_id,edition_id,participant_id)
select game_id,edition_id,user_id from fc_private.participations where user_id in
 ('a1000000-0000-0000-0000-000000009901','a1000000-0000-0000-0000-000000009902','a1000000-0000-0000-0000-000000009903');
insert into fc_private.secret_assignments(game_id,edition_id,giver_id,receiver_id)
select g.id,2026,p.giver,p.receiver from fc_private.games g cross join (values
 ('a1000000-0000-0000-0000-000000009901'::uuid,'a1000000-0000-0000-0000-000000009902'::uuid),
 ('a1000000-0000-0000-0000-000000009902'::uuid,'a1000000-0000-0000-0000-000000009903'::uuid),
 ('a1000000-0000-0000-0000-000000009903'::uuid,'a1000000-0000-0000-0000-000000009901'::uuid)) p(giver,receiver)
where g.edition_id=2026 and g.kind='official';
`;

const cases = `
select set_config('request.jwt.claim.sub','a1000000-0000-0000-0000-000000009901',true);
set local role authenticated;
select fc_api.fanta_official_gift_save('a1000000-0000-0000-0000-000000009902','delivered','culture','Book',array['price-tag'],array['greeting-card'],null);
select fc_api.fanta_official_gift_save('a1000000-0000-0000-0000-000000009903','not_delivered',null,'',array[]::text[],array[]::text[],null);
reset role;
do $$ declare game uuid; begin
  select id into game from fc_private.games where edition_id=2026 and kind='official';
  if fc_private.fanta_official_gift_points(game,'a1000000-0000-0000-0000-000000009901')<>7 then raise exception 'Gift score must be 9 - 5 + 3 = 7'; end if;
  if fc_private.fanta_official_gift_points(game,'a1000000-0000-0000-0000-000000009902')<>-12 then raise exception 'Non-delivery must score -12'; end if;
  begin
    perform fc_private.fanta_official_gift_points(game,'a1000000-0000-0000-0000-000000009903');
    raise exception 'Missing registration was treated as a score';
  exception when sqlstate 'PT423' then null; end;
  if has_function_privilege('authenticated','fc_private.fanta_official_gift_points(uuid,uuid)','execute')
    or has_function_privilege('anon','fc_private.fanta_official_gift_points(uuid,uuid)','execute')
    then raise exception 'Gift score helper is exposed'; end if;
  begin update fc_private.fanta_official_rules set points=9.25 where source_game_id=game and rule_key='culture'; raise exception 'Fractional base accepted';
  exception when check_violation then null; end;
  update fc_private.fanta_official_gifts set malus_keys=array['price-tag','batteries'] where source_game_id=game and giver_id='a1000000-0000-0000-0000-000000009901';
  if fc_private.fanta_official_gift_points(game,'a1000000-0000-0000-0000-000000009901')<>3 then raise exception 'Cumulative malus must be exact'; end if;
end $$;
select 'Individual gift scoring checks passed';
`;

const extraProfiles = [4,5,6,7,8].map(n => {
  const id=`a1000000-0000-0000-0000-${String(9900+n).padStart(12,'0')}`;
  const email=`score-test-${n}@example.test`;
  return `insert into fc_private.auth_bootstrap values ('${email}',now()+interval '1 hour');
    insert into auth.users(id,email,email_confirmed_at) values ('${id}','${email}',now());
    select set_config('request.jwt.claim.sub','${id}',true);
    set local role authenticated; select fc_api.create_profile('Test ${String.fromCharCode(64+n)}','Score','${fixtureContainer?String(n).padStart(3,'0'):'snowman'}'); reset role;
    insert into fc_private.participations(game_id,edition_id,user_id)
      select id,2026,'${id}' from fc_private.games where edition_id=2026 and kind='official';
    insert into fc_private.secret_roster(game_id,edition_id,participant_id)
      select id,2026,'${id}' from fc_private.games where edition_id=2026 and kind='official';`;
}).join('\n');

const teamCases = `
${extraProfiles}
insert into fc_private.secret_assignments(game_id,edition_id,giver_id,receiver_id)
select g.id,2026,p.giver,p.receiver from fc_private.games g cross join (values
 ('a1000000-0000-0000-0000-000000009904'::uuid,'a1000000-0000-0000-0000-000000009905'::uuid),
 ('a1000000-0000-0000-0000-000000009905'::uuid,'a1000000-0000-0000-0000-000000009904'::uuid),
 ('a1000000-0000-0000-0000-000000009906'::uuid,'a1000000-0000-0000-0000-000000009907'::uuid),
 ('a1000000-0000-0000-0000-000000009907'::uuid,'a1000000-0000-0000-0000-000000009908'::uuid),
 ('a1000000-0000-0000-0000-000000009908'::uuid,'a1000000-0000-0000-0000-000000009906'::uuid)) p(giver,receiver)
where g.edition_id=2026 and g.kind='official';
insert into fc_private.fanta_official_config(edition_id,source_game_id,team_closes_at)
  select 2026,id,clock_timestamp()-interval '1 minute' from fc_private.games where edition_id=2026 and kind='official';
insert into fc_private.fanta_official_teams(fanta_id,source_game_id,owner_id,members,captain_id,revision)
select id,source_game_id,'a1000000-0000-0000-0000-000000009908',array[
 'a1000000-0000-0000-0000-000000009901'::uuid,'a1000000-0000-0000-0000-000000009902'::uuid,
 'a1000000-0000-0000-0000-000000009903'::uuid,'a1000000-0000-0000-0000-000000009904'::uuid,
 'a1000000-0000-0000-0000-000000009905'::uuid,'a1000000-0000-0000-0000-000000009906'::uuid,
 'a1000000-0000-0000-0000-000000009907'::uuid], 'a1000000-0000-0000-0000-000000009901',1
from fc_private.fanta_official_config where edition_id=2026;
insert into fc_private.fanta_official_gifts(source_game_id,giver_id,delivery,category_key)
select g.id,r.participant_id,'delivered','culture' from fc_private.games g join fc_private.secret_roster r on r.game_id=g.id
where g.edition_id=2026 and g.kind='official' and r.participant_id not in
 ('a1000000-0000-0000-0000-000000009901','a1000000-0000-0000-0000-000000009902');

do $$ declare fid uuid; v_owner uuid:='a1000000-0000-0000-0000-000000009908';
  votes jsonb; result jsonb; member jsonb;
begin
  select id into fid from fc_private.fanta_official_config where edition_id=2026;
  select jsonb_object_agg(member_id::text,case when member_id='a1000000-0000-0000-0000-000000009903' then 5 else 0 end)
    into votes from unnest((select t.members from fc_private.fanta_official_teams t where t.fanta_id=fid and t.owner_id=v_owner)) member_id;
  begin perform fc_private.fanta_official_team_score(fid,v_owner,null); raise exception 'Missing vote totals accepted';
  exception when sqlstate 'PT423' then null; end;
  begin perform fc_private.fanta_official_team_score(fid,v_owner,jsonb_set(votes,'{a1000000-0000-0000-0000-000000009901}','0.5'::jsonb)); raise exception 'Fractional vote total accepted';
  exception when sqlstate 'PT423' then null; end;
  result:=fc_private.fanta_official_team_score(fid,v_owner,votes);
  if (result->>'total')::numeric<>35.5 then raise exception 'Wrong score with clones, captain and reciprocal bonus: %',result->>'total'; end if;
  select x into member from jsonb_array_elements(result->'members') x where x->>'id'='a1000000-0000-0000-0000-000000009901';
  if (member->>'contribution')::numeric<>1.5 or (member->>'clonePoints')::numeric<>-2 then raise exception 'Wrong captain calculation'; end if;
  update fc_private.fanta_official_gifts set manual_special_keys=array['broken-gift'] where giver_id='a1000000-0000-0000-0000-000000009904';
  votes:=jsonb_set(votes,'{a1000000-0000-0000-0000-000000009904}','5'::jsonb);
  result:=fc_private.fanta_official_team_score(fid,v_owner,votes);
  if (result->>'total')::numeric<>28.5 then raise exception 'Wrong Patatrac total: %',result->>'total'; end if;
  select x into member from jsonb_array_elements(result->'members') x where x->>'id'='a1000000-0000-0000-0000-000000009903';
  if (member->>'contribution')::numeric<>0 then raise exception 'Patatrac tie did not choose first alphabetically'; end if;
  select x into member from jsonb_array_elements(result->'members') x where x->>'id'='a1000000-0000-0000-0000-000000009904';
  if (member->>'contribution')::numeric<>12 then raise exception 'Patatrac removed more than one contribution'; end if;
  update fc_private.fanta_official_gifts set delivery='delivered',category_key=case giver_id::text
    when 'a1000000-0000-0000-0000-000000009902' then 'office'
    when 'a1000000-0000-0000-0000-000000009903' then 'technology'
    when 'a1000000-0000-0000-0000-000000009904' then 'sport'
    when 'a1000000-0000-0000-0000-000000009905' then 'nerd'
    when 'a1000000-0000-0000-0000-000000009906' then 'food'
    when 'a1000000-0000-0000-0000-000000009907' then 'clothing'
    else category_key end,
    manual_special_keys=case when giver_id='a1000000-0000-0000-0000-000000009901' then array['greeting-card'] else array[]::text[] end
    where giver_id in ('a1000000-0000-0000-0000-000000009901','a1000000-0000-0000-0000-000000009902',
      'a1000000-0000-0000-0000-000000009903','a1000000-0000-0000-0000-000000009904',
      'a1000000-0000-0000-0000-000000009905','a1000000-0000-0000-0000-000000009906','a1000000-0000-0000-0000-000000009907');
  select jsonb_object_agg(member_id::text,0) into votes from unnest((select t.members from fc_private.fanta_official_teams t where t.fanta_id=fid and t.owner_id=v_owner)) member_id;
  result:=fc_private.fanta_official_team_score(fid,v_owner,votes);
  if (result->>'total')::numeric<>63.5 then raise exception 'Wrong Tombola and reciprocal total: %',result->>'total'; end if;
  update fc_private.fanta_official_gifts set delivery='not_delivered',category_key=null where giver_id='a1000000-0000-0000-0000-000000009904';
  result:=fc_private.fanta_official_team_score(fid,v_owner,votes);
  if (result->>'total')::numeric<>28.5 then raise exception 'Reciprocal and Tombola bonuses require deliveries'; end if;
  update fc_private.fanta_official_gifts set delivery='delivered',category_key='sport' where giver_id='a1000000-0000-0000-0000-000000009904';
  update fc_private.fanta_official_gifts set malus_keys=array['price-tag','batteries','missing-name','courier']
    where giver_id='a1000000-0000-0000-0000-000000009901';
  result:=fc_private.fanta_official_team_score(fid,v_owner,votes);
  select x into member from jsonb_array_elements(result->'members') x where x->>'id'='a1000000-0000-0000-0000-000000009901';
  if (member->>'contribution')::numeric<>-7.5 then raise exception 'Negative captain score incorrect'; end if;
  update fc_private.fanta_official_teams set captain_id=null where fanta_id=fid and owner_id=v_owner;
  begin perform fc_private.fanta_official_team_score(fid,v_owner,votes); raise exception 'Incomplete team accepted';
  exception when sqlstate 'PT423' then null; end;
  update fc_private.fanta_official_teams set captain_id='a1000000-0000-0000-0000-000000009901' where fanta_id=fid and owner_id=v_owner;
  delete from fc_private.fanta_official_gifts where giver_id='a1000000-0000-0000-0000-000000009908';
  begin perform fc_private.fanta_official_team_score(fid,v_owner,votes); raise exception 'Incomplete registry accepted';
  exception when sqlstate 'PT423' then null; end;
  if has_function_privilege('authenticated','fc_private.fanta_official_team_score(uuid,uuid,jsonb)','execute')
    or has_function_privilege('anon','fc_private.fanta_official_team_score(uuid,uuid,jsonb)','execute')
    or has_function_privilege('service_role','fc_private.fanta_official_team_score(uuid,uuid,jsonb)','execute')
    then raise exception 'Team scorer is exposed'; end if;
end $$;
insert into fc_private.fanta_official_gifts(source_game_id,giver_id,delivery,category_key)
select source_game_id,'a1000000-0000-0000-0000-000000009908','delivered','culture' from fc_private.fanta_official_config where edition_id=2026;
insert into fc_private.fanta_official_teams(fanta_id,source_game_id,owner_id,members,captain_id,revision)
select id,source_game_id,'a1000000-0000-0000-0000-000000009907',array[
 'a1000000-0000-0000-0000-000000009901'::uuid,'a1000000-0000-0000-0000-000000009902'::uuid,
 'a1000000-0000-0000-0000-000000009903'::uuid,'a1000000-0000-0000-0000-000000009904'::uuid,
 'a1000000-0000-0000-0000-000000009905'::uuid,'a1000000-0000-0000-0000-000000009906'::uuid,
 'a1000000-0000-0000-0000-000000009908'::uuid], 'a1000000-0000-0000-0000-000000009901',1
from fc_private.fanta_official_config where edition_id=2026;
insert into fc_private.fanta_official_voting(fanta_id,closes_at,opened_at,best_label,worst_label,fitting_label,best_points,worst_points,fitting_points)
select id,clock_timestamp()-interval '1 minute',clock_timestamp()-interval '1 hour','Pacco migliore','Pacco peggiore','Regalo più azzeccato',5,-5,10 from fc_private.fanta_official_config where edition_id=2026;
select set_config('request.jwt.claim.sub','a1000000-0000-0000-0000-000000009901',true);set local role authenticated;
do $$ declare r jsonb;begin
  r:=fc_api.fanta_official_score_calculate();
  if r<>'{"calculated":true,"current":true}'::jsonb then raise exception 'Unexpected or sensitive calculation response';end if;
end $$;
reset role;
do $$ declare r jsonb;begin
  select results into r from fc_private.fanta_official_score_snapshots;
  if exists(select 1 from jsonb_array_elements(r->'participants') p where (p->>'votePoints')::numeric<>0) then raise exception 'Zero votes assigned a prize';end if;
end $$;
insert into fc_private.fanta_official_ballots(fanta_id,voter_id)
select id,x from fc_private.fanta_official_config cross join unnest(array['a1000000-0000-0000-0000-000000009907'::uuid,'a1000000-0000-0000-0000-000000009908'::uuid]) x where edition_id=2026;
insert into fc_private.fanta_official_votes(fanta_id,voter_id,code,target_id)
select id,x.voter,x.code,x.target from fc_private.fanta_official_config cross join (values
('a1000000-0000-0000-0000-000000009907'::uuid,'best_wrapping','a1000000-0000-0000-0000-000000009903'::uuid),
('a1000000-0000-0000-0000-000000009908'::uuid,'best_wrapping','a1000000-0000-0000-0000-000000009904'::uuid),
('a1000000-0000-0000-0000-000000009907'::uuid,'worst_wrapping','a1000000-0000-0000-0000-000000009903'::uuid),
('a1000000-0000-0000-0000-000000009908'::uuid,'worst_wrapping','a1000000-0000-0000-0000-000000009903'::uuid),
('a1000000-0000-0000-0000-000000009907'::uuid,'most_fitting','a1000000-0000-0000-0000-000000009905'::uuid),
('a1000000-0000-0000-0000-000000009908'::uuid,'most_fitting','a1000000-0000-0000-0000-000000009906'::uuid)) x(voter,code,target) where edition_id=2026;
set local role authenticated;
do $$ begin
  if fc_api.fanta_official_score_status()->>'current'<>'false' then raise exception 'Changed votes did not invalidate snapshot';end if;
  perform fc_api.fanta_official_score_calculate();
end $$;
reset role;
do $$ declare r jsonb;begin
  select results into r from fc_private.fanta_official_score_snapshots;
  if (select (p->>'votePoints')::numeric from jsonb_array_elements(r->'participants') p where p->>'id'='a1000000-0000-0000-0000-000000009903')<>0
    or (select (p->>'votePoints')::numeric from jsonb_array_elements(r->'participants') p where p->>'id'='a1000000-0000-0000-0000-000000009904')<>5
    or (select (p->>'votePoints')::numeric from jsonb_array_elements(r->'participants') p where p->>'id'='a1000000-0000-0000-0000-000000009905')<>10
    or (select (p->>'votePoints')::numeric from jsonb_array_elements(r->'participants') p where p->>'id'='a1000000-0000-0000-0000-000000009906')<>10 then raise exception 'Vote awards or tie incorrect';end if;
end $$;
select set_config('request.jwt.claim.sub','a1000000-0000-0000-0000-000000009902',true);set local role authenticated;
do $$ begin
  begin perform fc_api.fanta_official_score_calculate(); raise exception 'Non-admin calculated';exception when insufficient_privilege then null;end;
end $$;
reset role;
select 'Team scoring checks passed';
rollback;
`;

const scoringFiles = (await readdir(new URL('../supabase/migrations/', import.meta.url))).filter(file=>file.endsWith('_official_scoring.sql'));
if (scoringFiles.length!==1) throw new Error('Exactly one official scoring migration is required');
const mvpFiles=mvpMode?(await readdir(new URL('../supabase/migrations/', import.meta.url))).filter(file=>file.endsWith('_official_mvp.sql')):[];
if(mvpMode&&mvpFiles.length!==1)throw new Error('Exactly one official MVP migration is required');
const previewFiles=previewMode?(await readdir(new URL('../supabase/migrations/', import.meta.url))).filter(file=>file.endsWith('_official_results_preview.sql')):[];
if(previewMode&&previewFiles.length!==1)throw new Error('Exactly one private preview migration is required');
const publicationFiles=publicationMode?(await readdir(new URL('../supabase/migrations/', import.meta.url))).filter(file=>file.endsWith('_official_results_publication.sql')):[];
if(publicationMode&&publicationFiles.length!==1)throw new Error('Exactly one publication migration is required');
const correctionFiles=correctionsMode?(await readdir(new URL('../supabase/migrations/',import.meta.url))).filter(file=>file.endsWith('_official_results_corrections.sql')):[];
if(correctionsMode&&correctionFiles.length!==1)throw new Error('Exactly one corrections migration is required');
const correctionChecks=correctionsMode?`
${await migration(correctionFiles[0])}
select set_config('request.jwt.claim.sub','a1000000-0000-0000-0000-000000009901',true);set local role authenticated;
do $$ begin
  begin perform fc_api.fanta_official_corrections_start();raise exception 'Other admin started corrections';exception when insufficient_privilege then null;end;
end $$;
reset role;select set_config('request.jwt.claim.sub','c673253e-8eff-47da-a031-f24dfc976202',true);set local role authenticated;
select fc_api.fanta_official_corrections_start();select fc_api.fanta_official_corrections_start();
do $$ begin
  if fc_api.fanta_official_publication_status()->>'published'<>'false' or fc_api.fanta_official_publication_status()->>'corrections'<>'true' then raise exception 'Correction status incorrect';end if;
  begin perform fc_api.fanta_official_published_results();raise exception 'Hidden results exposed';exception when sqlstate 'PT423' then null;end;
end $$;
reset role;select set_config('request.jwt.claim.sub','a1000000-0000-0000-0000-000000009901',true);set local role authenticated;
do $$ begin
  begin perform fc_api.fanta_official_gift_save('a1000000-0000-0000-0000-000000009902','delivered','culture','x',array[]::text[],array[]::text[],1);
    raise exception 'Other admin edited gift during corrections';exception when insufficient_privilege then null;end;
end $$;
reset role;select set_config('request.jwt.claim.sub','c673253e-8eff-47da-a031-f24dfc976202',true);set local role authenticated;
select fc_api.fanta_official_gift_save('a1000000-0000-0000-0000-000000009902','delivered','sport','corrected',array[]::text[],array[]::text[],1);
do $$ begin
  begin perform fc_api.fanta_official_results_publish();raise exception 'Stale correction published';exception when sqlstate 'PT423' then null;end;
  perform fc_api.fanta_official_score_calculate();
  perform fc_api.fanta_official_results_preview();
  perform fc_api.fanta_official_results_publish();
  if fc_api.fanta_official_publication_status()->>'published'<>'true' then raise exception 'Republication missing';end if;
end $$;
reset role;
do $$ begin
  if (select count(*) from fc_private.fanta_official_publication_history)<>1 then raise exception 'Previous publication not preserved';end if;
  if has_table_privilege('authenticated','fc_private.fanta_official_publication_history','select') then raise exception 'History exposed';end if;
end $$;
select 'Correction checks passed';
`:'';
const publicationChecks=publicationMode?`
${await migration('20261218085845_official_secret_santa_admin_reveal.sql')}
${await migration(publicationFiles[0])}
select set_config('request.jwt.claim.sub','a1000000-0000-0000-0000-000000009901',true);set local role authenticated;
do $$ begin
  if fc_api.fanta_official_publication_status()->>'published'<>'false' then raise exception 'Premature publication';end if;
  begin perform fc_api.fanta_official_published_results();raise exception 'Unpublished results exposed';exception when sqlstate 'PT423' then null;end;
  begin perform fc_api.fanta_official_results_publish();raise exception 'Other admin published results';exception when insufficient_privilege then null;end;
end $$;
reset role;select set_config('request.jwt.claim.sub','c673253e-8eff-47da-a031-f24dfc976202',true);
savepoint stale_before_publish;
update fc_private.fanta_official_gifts set category_key='sport' where giver_id='a1000000-0000-0000-0000-000000009903';
set local role authenticated;
do $$ begin
  begin perform fc_api.fanta_official_results_publish();raise exception 'Stale calculation published';exception when sqlstate 'PT423' then null;end;
end $$;
rollback to savepoint stale_before_publish;
set local role authenticated;
select fc_api.fanta_official_results_publish();
select fc_api.fanta_official_results_publish();
do $$ begin
  begin
    perform fc_api.fanta_official_gift_save('a1000000-0000-0000-0000-000000009902','not_delivered',null,'',array[]::text[],array[]::text[],null);
    raise exception 'Gift correction accepted after publication';
  exception when sqlstate 'PT423' then null;end;
end $$;
reset role;select set_config('request.jwt.claim.sub','a1000000-0000-0000-0000-000000009902',true);set local role authenticated;
do $$ declare r jsonb;begin
  if fc_api.fanta_official_publication_status()->>'published'<>'true' then raise exception 'Publication missing';end if;
  r:=fc_api.fanta_official_published_results();
  if jsonb_array_length(r->'results'->'participants')<>8 or jsonb_array_length(r->'results'->'teams')<>2 or jsonb_array_length(r->'secretSantas')<>8 then
    raise exception 'Incomplete published results';end if;
end $$;
reset role;
do $$ begin
  if has_function_privilege('anon','fc_api.fanta_official_published_results()','execute')
    or has_function_privilege('anon','fc_api.fanta_official_results_publish()','execute') then raise exception 'Anonymous publication access';end if;
end $$;
select 'Publication checks passed';
${correctionChecks}
`:'';
const previewChecks=previewMode?`
${recipientMode?'':await migration(previewFiles[0])}
insert into fc_private.auth_bootstrap values ('preview-owner@example.test',now()+interval '1 hour');
insert into auth.users(id,email,email_confirmed_at) values ('c673253e-8eff-47da-a031-f24dfc976202','preview-owner@example.test',now());
select set_config('request.jwt.claim.sub','c673253e-8eff-47da-a031-f24dfc976202',true);
set local role authenticated; select fc_api.create_profile('Preview','Owner','elf'); reset role;
call fc_private.set_edition_admin('c673253e-8eff-47da-a031-f24dfc976202',2026,true);
savepoint preview_without_calculation;
delete from fc_private.fanta_official_score_snapshots;
set local role authenticated;
do $$ begin
  begin perform fc_api.fanta_official_results_preview();raise exception 'Missing calculation accepted';exception when sqlstate 'PT423' then null;end;
end $$;
rollback to savepoint preview_without_calculation;
select set_config('request.jwt.claim.sub','a1000000-0000-0000-0000-000000009901',true);set local role authenticated;
do $$ begin
  begin perform fc_api.fanta_official_results_preview();raise exception 'Other admin accessed preview';exception when insufficient_privilege then null;end;
end $$;
reset role;select set_config('request.jwt.claim.sub','a1000000-0000-0000-0000-000000009902',true);set local role authenticated;
do $$ begin
  begin perform fc_api.fanta_official_results_preview();raise exception 'Other participant accessed preview';exception when insufficient_privilege then null;end;
end $$;
reset role;select set_config('request.jwt.claim.sub','c673253e-8eff-47da-a031-f24dfc976202',true);set local role authenticated;
do $$ declare r jsonb;begin
  r:=fc_api.fanta_official_results_preview();
  if jsonb_array_length(r->'participants')<>8 or jsonb_array_length(r->'teams')<>2 then raise exception 'Missing preview data';end if;
  if r::text ~* 'recipientId|giverId|voterId|assignments' then raise exception 'Unexpected secret mapping or individual votes';end if;
  if not exists(select 1 from jsonb_array_elements(r->'participants') p where p->>'mvp'='true') then raise exception 'Missing MVP';end if;
  if exists(select 1 from jsonb_array_elements(r->'participants') p where (p->>'points')::numeric is distinct from
    (select coalesce(sum((d->>'points')::numeric),0) from jsonb_array_elements(p->'details') d)) then raise exception 'Individual details do not add up';end if;
  if not exists(select 1 from jsonb_array_elements(r->'participants') p cross join lateral jsonb_array_elements(p->'details') d
    where p->>'id'='a1000000-0000-0000-0000-000000009904' and (d->>'points')::numeric=5) then raise exception 'Missing vote award detail';end if;
  if not exists(select 1 from jsonb_array_elements(r->'teams') t cross join lateral jsonb_array_elements(t->'bonuses') b where b->>'label'='Tombola!') then raise exception 'Missing team bonus detail';end if;
end $$;
reset role;call fc_private.set_edition_admin('c673253e-8eff-47da-a031-f24dfc976202',2026,false);
set local role authenticated;
do $$ begin
  begin perform fc_api.fanta_official_results_preview();raise exception 'Former admin accessed preview';exception when insufficient_privilege then null;end;
end $$;
reset role;call fc_private.set_edition_admin('c673253e-8eff-47da-a031-f24dfc976202',2026,true);
update fc_private.fanta_official_gifts set category_key='culture' where giver_id in ('a1000000-0000-0000-0000-000000009903','a1000000-0000-0000-0000-000000009904','a1000000-0000-0000-0000-000000009905');
update fc_private.fanta_official_gifts set manual_special_keys=array['broken-gift'] where giver_id='a1000000-0000-0000-0000-000000009904';
set local role authenticated;
do $$ declare r jsonb;begin
  begin perform fc_api.fanta_official_results_preview();raise exception 'Stale preview accepted';exception when sqlstate 'PT423' then null;end;
  perform fc_api.fanta_official_score_calculate();
  r:=fc_api.fanta_official_results_preview();
  if not exists(select 1 from jsonb_array_elements(r->'teams') t cross join lateral jsonb_array_elements(t->'members') m where (m->>'clonePoints')::numeric=-2) then raise exception 'Missing clones detail';end if;
  if not exists(select 1 from jsonb_array_elements(r->'teams') t cross join lateral jsonb_array_elements(t->'members') m where (m->>'patatrac')::numeric<0) then raise exception 'Missing Patatrac detail';end if;
  if not exists(select 1 from jsonb_array_elements(r->'teams') t cross join lateral jsonb_array_elements(t->'members') m where m->>'captain'='true') then raise exception 'Missing captain detail';end if;
end $$;
reset role;
do $$ begin
  if has_function_privilege('anon','fc_api.fanta_official_results_preview()','execute') then raise exception 'Anonymous execute allowed';end if;
end $$;
select 'Preview checks passed';
${publicationChecks}
`:'';
const mvpChecks=mvpMode?`
create temporary table mvp_snapshot_before as select results from fc_private.fanta_official_score_snapshots;
${await migration(mvpFiles[0])}
do $$ declare result jsonb;begin
  if (select results from mvp_snapshot_before) is distinct from (select results from fc_private.fanta_official_score_snapshots) then raise exception 'Previous snapshot changed';end if;
  result:=fc_private.fanta_official_mvp('[{"id":"a","giftPoints":10,"votePoints":2,"captainMultiplier":1.5},{"id":"b","giftPoints":12,"votePoints":0,"clonePoints":-2},{"id":"c","giftPoints":13,"votePoints":-4}]'::jsonb);
  if result<>'{"points":12,"winners":["a","b"]}'::jsonb then raise exception 'Wrong tied MVP';end if;
  result:=fc_private.fanta_official_mvp('[{"id":"a","giftPoints":-12,"votePoints":0},{"id":"b","giftPoints":-5,"votePoints":-2}]'::jsonb);
  if result<>'{"points":-7,"winners":["b"]}'::jsonb then raise exception 'Wrong negative MVP';end if;
  result:=fc_private.fanta_official_mvp('[{"id":"a","giftPoints":1,"votePoints":0.5},{"id":"b","giftPoints":1,"votePoints":0}]'::jsonb);
  if result<>'{"points":1.5,"winners":["a"]}'::jsonb then raise exception 'Wrong half-point MVP';end if;
  begin perform fc_private.fanta_official_mvp('[{"id":"a","giftPoints":1.25,"votePoints":0}]'::jsonb);raise exception 'Invalid precision accepted';exception when sqlstate 'PT423' then null;end;
  begin perform fc_private.fanta_official_mvp('[{"id":"a","giftPoints":1,"votePoints":0},{"id":"a","giftPoints":2,"votePoints":0}]'::jsonb);raise exception 'Duplicate participant accepted';exception when sqlstate 'PT423' then null;end;
  if has_function_privilege('authenticated','fc_private.fanta_official_mvp(jsonb)','execute') or has_function_privilege('anon','fc_private.fanta_official_mvp(jsonb)','execute') then raise exception 'MVP helper exposed';end if;
end $$;
select set_config('request.jwt.claim.sub','a1000000-0000-0000-0000-000000009901',true);set local role authenticated;
do $$ declare status jsonb;begin
  status:=fc_api.fanta_official_score_status();
  if status<>'{"calculated":true,"current":false}'::jsonb then raise exception 'Old snapshot should require recalculation';end if;
  status:=fc_api.fanta_official_score_calculate();
  if status<>'{"calculated":true,"current":true}'::jsonb then raise exception 'Unexpected or sensitive calculation response';end if;
end $$;
reset role;
do $$ declare r jsonb;begin
  select results into r from fc_private.fanta_official_score_snapshots;
  if r->'mvp' is distinct from fc_private.fanta_official_mvp(r->'participants') then raise exception 'Snapshot MVP incorrect';end if;
end $$;
select 'MVP checks passed';
${previewChecks}
`:'';
let finalCases=mvpMode?teamCases.replace("select 'Team scoring checks passed';",()=>`${mvpChecks}\nselect 'Team scoring checks passed';`):teamCases;
if (recipientMode) {
  const marker="select set_config('request.jwt.claim.sub','a1000000-0000-0000-0000-000000009901',true);set local role authenticated;\ndo $$ declare r jsonb;begin\n  r:=fc_api.fanta_official_score_calculate();";
  if (!finalCases.includes(marker)) throw new Error('Recipient test fixture marker missing');
  const cutover=`${await migration(previewFiles[0])}
${await migration('20261221084348_official_vote_recipients.sql')}
`;
  finalCases=finalCases.replace(marker,()=>cutover+marker);
  const recipients={'9903':'9901','9904':'9905','9905':'9904','9906':'9907'};
  finalCases=finalCases.replace(/('(?:best_wrapping|worst_wrapping|most_fitting)','a1000000-0000-0000-0000-00000000)(990[3-6])('::uuid)/g,(_,a,id,b)=>a+recipients[id]+b);
  const selfVote=`savepoint recipient_ballot;
update fc_private.fanta_official_voting set closes_at=clock_timestamp()+interval '1 hour';
select set_config('request.jwt.claim.sub','a1000000-0000-0000-0000-000000009907',true);set local role authenticated;
do $$ declare r jsonb; begin
  if has_function_privilege('authenticated','fc_api.fanta_official_ballot_submit(integer,jsonb)','execute') then raise exception 'Old ballot endpoint remains available'; end if;
  r:=fc_api.fanta_official_recipient_ballot_submit(1,'[{"code":"best_wrapping","targetId":"a1000000-0000-0000-0000-000000009907"},{"code":"worst_wrapping","targetId":"a1000000-0000-0000-0000-000000009904"},{"code":"most_fitting","targetId":"a1000000-0000-0000-0000-000000009905"}]'::jsonb);
  if r->>'confirmed'<>'true' then raise exception 'Own received gift could not be voted'; end if;
end $$;
reset role;
do $guard$ begin
  begin
    execute $migration$${await migration('20261221084348_official_vote_recipients.sql')}$migration$;
    raise exception 'Cutover accepted an existing ballot';
  exception when raise_exception then
    if sqlerrm <> 'Existing ballots require a separate decision' then raise; end if;
  end;
end $guard$;
rollback to savepoint recipient_ballot;
`;
  finalCases=finalCases.replace(marker,()=>selfVote+marker);
}
const sql = [setup,
  await migration('20261214225212_fanta_official_teams.sql'),
  await migration('20261215113305_official_gift_registry_and_rules.sql'),
  await migration('20261218084033_official_gift_registry_by_recipient.sql'),
  await migration('20261218101834_official_voting.sql'),
  await migration(scoringFiles[0]), cases, fixtureContainer?finalCases.replace(/rollback;\s*$/i,'commit;'):finalCases].join('\n');
const args = ['--config',resolve('.local/fanta-work/docker'), ...(process.platform==='win32'?['--host','npipe:////./pipe/dockerDesktopLinuxEngine']:[]),
  'exec','-i',fixtureContainer||'supabase_db_fanta-claus-local','psql','-U','postgres','-d','postgres','-XAtq','-v','ON_ERROR_STOP=1'];
const result=spawnSync('docker',args,{input:sql,encoding:'utf8',windowsHide:true,maxBuffer:1024*1024});
if (result.status!==0) { process.stderr.write(result.stderr || String(result.error)); process.exitCode=1; }
else if (!result.stdout.includes('Team scoring checks passed') || (mvpMode&&!result.stdout.includes('MVP checks passed')) || (previewMode&&!result.stdout.includes('Preview checks passed')) || (publicationMode&&!result.stdout.includes('Publication checks passed')) || (correctionsMode&&!result.stdout.includes('Correction checks passed'))) { console.error('Test did not reach rollback marker'); process.exitCode=1; }
else console.log(fixtureContainer?'Temporary concurrency fixture ready.':previewMode?'Official private preview checks passed; transaction rolled back.':mvpMode?'Official MVP checks passed; transaction rolled back.':'Official scoring checks passed; transaction rolled back.');
