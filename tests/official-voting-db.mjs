// Only the named local Docker database; all fixture and schema changes roll back.
import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const migration=async name=>(await readFile(new URL(`../supabase/migrations/${name}`,import.meta.url),'utf8')).replace(/^\s*(begin|commit)\s*;\s*$/gim,'');
const ids=Array.from({length:8},(_,i)=>`a2000000-0000-0000-0000-${String(9801+i).padStart(12,'0')}`);
const setup=`begin;
do $$ begin if to_regclass('fc_private.fanta_official_config') is not null or exists(select 1 from fc_private.secret_roster) then raise exception 'Unexpected local database state'; end if; end $$;
${ids.map((id,i)=>`insert into fc_private.auth_bootstrap values ('vote-test-${i}@example.test',now()+interval '1 hour');
insert into auth.users(id,email,email_confirmed_at) values ('${id}','vote-test-${i}@example.test',now());
select set_config('request.jwt.claim.sub','${id}',true); set local role authenticated; select fc_api.create_profile('Test ${i}','Vote','elf'); reset role;`).join('\n')}
call fc_private.set_edition_admin('${ids[0]}',2026,true);
update fc_private.editions set activated_at=clock_timestamp() where id=2026;
insert into fc_private.participations(game_id,edition_id,user_id) select g.id,2026,x.id from fc_private.games g cross join (values ${ids.map(id=>`('${id}'::uuid)`).join(',')}) x(id) where g.edition_id=2026 and g.kind='official';
insert into fc_private.secret_roster(game_id,edition_id,participant_id) select game_id,edition_id,user_id from fc_private.participations where user_id in (${ids.map(id=>`'${id}'::uuid`).join(',')});
`;
const awards=`[{"code":"best_wrapping","label":"Pacco migliore","points":5},{"code":"worst_wrapping","label":"Pacco peggiore","points":-5},{"code":"most_fitting","label":"Regalo più azzeccato","points":10}]`;
const votes=`[{"code":"best_wrapping","targetId":"${ids[1]}"},{"code":"worst_wrapping","targetId":"${ids[2]}"},{"code":"most_fitting","targetId":"${ids[3]}"}]`;
const cases=`
insert into fc_private.fanta_official_config(edition_id,source_game_id,team_closes_at) select 2026,id,clock_timestamp()-interval '1 hour' from fc_private.games where edition_id=2026 and kind='official';
insert into fc_private.fanta_official_teams(fanta_id,source_game_id,owner_id,members,captain_id,revision)
select id,source_game_id,'${ids[0]}',array[${ids.slice(1).map(id=>`'${id}'::uuid`).join(',')}],'${ids[1]}',1 from fc_private.fanta_official_config where edition_id=2026;
insert into fc_private.fanta_official_teams(fanta_id,source_game_id,owner_id,members,captain_id,revision)
select id,source_game_id,'${ids[1]}',array[${[ids[0],...ids.slice(2)].map(id=>`'${id}'::uuid`).join(',')}],'${ids[0]}',1 from fc_private.fanta_official_config where edition_id=2026;
select set_config('request.jwt.claim.sub','${ids[0]}',true); set local role authenticated;
select fc_api.fanta_official_voting_configure(0,clock_timestamp()+interval '1 day','${awards}'::jsonb,true);
do $$ declare r jsonb; begin
  r:=fc_api.fanta_official_voting_me();
  if r->>'open'<>'true' or r->>'confirmed'<>'false' or r::text like '%points%' then raise exception 'Invalid initial voter response'; end if;
  begin perform fc_api.fanta_official_ballot_submit(0,'${votes}'::jsonb); raise exception 'Stale ballot accepted'; exception when sqlstate 'PT409' then null; end;
  begin perform fc_api.fanta_official_ballot_submit(1,jsonb_set('${votes}'::jsonb,'{0,targetId}',to_jsonb('${ids[0]}'::text))); raise exception 'Self vote accepted'; exception when sqlstate '22023' then null; end;
  begin perform fc_api.fanta_official_ballot_submit(1,jsonb_set('${votes}'::jsonb,'{0,targetId}',to_jsonb('a2000000-0000-0000-0000-000000000001'::text))); raise exception 'Unknown target accepted'; exception when sqlstate '22023' then null; end;
  r:=fc_api.fanta_official_ballot_submit(1,'${votes}'::jsonb);
  if r->>'confirmed'<>'true' or jsonb_array_length(r->'votes')<>3 then raise exception 'Ballot not saved'; end if;
  begin perform fc_api.fanta_official_ballot_submit(1,'${votes}'::jsonb); raise exception 'Second ballot accepted'; exception when sqlstate 'PT409' then null; end;
end $$;
reset role; select set_config('request.jwt.claim.sub','${ids[1]}',true); set local role authenticated;
do $$ declare r jsonb; begin
  r:=fc_api.fanta_official_voting_me();
  if r->>'confirmed'<>'false' or jsonb_array_length(r->'votes')<>0 then raise exception 'Other ballot disclosed'; end if;
end $$;
reset role; select set_config('request.jwt.claim.sub','${ids[2]}',true); set local role authenticated;
do $$ begin
  if fc_api.fanta_official_voting_me() is not null then raise exception 'Incomplete team can see voting'; end if;
  begin perform fc_api.fanta_official_ballot_submit(1,'${votes}'::jsonb); raise exception 'Incomplete team voted'; exception when insufficient_privilege then null; end;
  begin perform fc_api.fanta_official_voting_admin(); raise exception 'Non-admin accessed config'; exception when insufficient_privilege then null; end;
end $$;
reset role;
update fc_private.fanta_official_voting set closes_at=clock_timestamp()-interval '1 second';
select set_config('request.jwt.claim.sub','${ids[0]}',true); set local role authenticated;
select fc_api.fanta_official_voting_configure(1,clock_timestamp()-interval '1 second','${awards}'::jsonb,false);
do $$ begin
  begin perform fc_api.fanta_official_voting_configure(2,clock_timestamp()+interval '1 day','${awards}'::jsonb,false); raise exception 'Voting silently reopened'; exception when sqlstate 'PT423' then null; end;
end $$;
reset role;
select set_config('request.jwt.claim.sub','${ids[1]}',true); set local role authenticated;
do $$ begin
  if fc_api.fanta_official_voting_me()->>'open'<>'false' then raise exception 'Expired window open'; end if;
  begin perform fc_api.fanta_official_ballot_submit(2,'${votes}'::jsonb); raise exception 'Expired ballot accepted'; exception when sqlstate 'PT423' then null; end;
end $$;
reset role;
do $$ begin
  if has_table_privilege('authenticated','fc_private.fanta_official_votes','select') or has_table_privilege('anon','fc_private.fanta_official_votes','select') or has_function_privilege('anon','fc_api.fanta_official_ballot_submit(integer,jsonb)','execute') then raise exception 'Ballots exposed'; end if;
  if (select count(*) from fc_private.fanta_official_votes)<>3 then raise exception 'Unexpected ballot count'; end if;
end $$;
select 'Voting checks passed'; rollback;`;
const sql=[setup,await migration('20261214225212_fanta_official_teams.sql'),await migration('20261218101834_official_voting.sql'),cases].join('\n');
const args=['--config',resolve('.local/fanta-work/docker'),...(process.platform==='win32'?['--host','npipe:////./pipe/dockerDesktopLinuxEngine']:[]),'exec','-i','supabase_db_fanta-claus-local','psql','-U','postgres','-d','postgres','-XAtq','-v','ON_ERROR_STOP=1'];
const result=spawnSync('docker',args,{input:sql,encoding:'utf8',windowsHide:true,maxBuffer:1024*1024});
if(result.status!==0){process.stderr.write(result.stderr||String(result.error));process.exitCode=1;}
else if(!result.stdout.includes('Voting checks passed')){console.error('Test did not reach rollback marker');process.exitCode=1;}
else console.log('Official voting checks passed; transaction rolled back.');
