import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';
import { authFixture,migrationSources } from './avatars-db.mjs';
const db=new PGlite({extensions:{pgcrypto}});let checks=0;
const eq=(a,b,label)=>{assert.deepEqual(a,b,label);checks++;};
const value=async(sql,args)=>(await db.query(sql,args)).rows[0]?.value;
const root=()=>db.exec('reset role');
const uid=n=>n===1?'c673253e-8eff-47da-a031-f24dfc976202':`94000000-0000-0000-0000-${String(n).padStart(12,'0')}`;
const actor=async(n,role='authenticated')=>{await root();await db.query("select set_config('request.jwt.claim.sub',$1,false)",[n?uid(n):'']);await db.exec(`set role ${role}`);};
const fails=async(sql,code,args)=>{await assert.rejects(db.query(sql,args),e=>{assert.equal(e.code,code);return true;});checks++;};
let sim;
const command=async(action,payload={})=>{sim=await value('select fc_api.fanta_command($1,$2,$3,$4) as value',[sim.id,sim.revision,action,payload]);return sim;};
async function snapshot(){await root();const out={};for(const table of ['players','teams','gifts','gift_categories','gift_assignments','package_votes','game_settings'])out[table]=await value(`select coalesce(jsonb_agg(to_jsonb(t) order by to_jsonb(t)::text),'[]'::jsonb) as value from public.${table} t`);
  for(const table of ['profiles','participations','edition_admins','editions','secret_assignments','secret_reveals','secret_roster','secret_commands'])out[table]=await value(`select coalesce(jsonb_agg(to_jsonb(t) order by to_jsonb(t)::text),'[]'::jsonb) as value from fc_private.${table} t`);
  out.official=await value("select to_jsonb(c) as value from fc_private.game_config c join fc_private.games g on g.id=c.game_id where g.kind='official'");return out;
}
try{
  await db.exec(authFixture);await db.exec(await readFile(new URL('./sql/legacy-fixture.sql',import.meta.url),'utf8'));
  const sources=await migrationSources();const migration=sources.find(x=>x.file.endsWith('_fanta_private_simulations.sql'));assert.ok(migration);
  for(const s of sources.filter(x=>x.file<migration.file))await db.exec(s.sql);
  for(let n=1;n<=13;n++){
    await root();await db.query('insert into fc_private.auth_bootstrap values($1,now()+interval \'1 hour\')',[`fanta-${n}@example.test`]);
    await db.query('insert into auth.users(id,email,email_confirmed_at)values($1,$2,now())',[uid(n),`fanta-${n}@example.test`]);
    await actor(n);await db.query("select fc_api.create_profile($1,'Fixture',null)",[`Person ${String(n).padStart(2,'0')}`]);
  }
  await root();for(const n of [1,2])await db.query('call fc_private.set_edition_admin($1,2026,true)',[uid(n)]);
  const official=await value("select id as value from fc_private.games where kind='official'");
  await db.exec('update fc_private.editions set activated_at=clock_timestamp() where id=2026');
  for(let n=1;n<=12;n++)await db.query('insert into fc_private.participations(game_id,edition_id,user_id)values($1,2026,$2)',[official,uid(n)]);
  await db.query('select fc_private.execute_secret_draw($1)',[official]);
  const before=await snapshot();
  const migrationSql=process.argv[2]==='cloud-wrapper'?await readFile(new URL('../.local/fanta-work/cloud-migration.sql',import.meta.url),'utf8'):migration.sql;
  await db.exec(migrationSql);for(const source of sources.filter(x=>x.file>migration.file))await db.exec(source.sql);eq(await snapshot(),before,'migration preserves every existing fixture value');
  await actor(null,'anon');await fails('select fc_api.fanta_list()','42501');
  await actor(3);await fails("select fc_api.fanta_create('Denied')",'42501');
  await actor(1);sim=await value("select fc_api.fanta_create('Private trial') as value");const firstId=sim.id;
  eq(sim.participants.length,12,'only enrolled people copied');eq(sim.participants.some(p=>p.firstName==='Person 13'),false);
  eq(sim.participants.some(p=>Array.from({length:13},(_,i)=>uid(i+1)).includes(p.id)),false,'trial identities differ from real accounts');
  eq(sim.phase,'teams');eq(sim.teams,[]);eq(sim.awards.map(a=>a.points),[5,10,-5]);
  const second=await value("select fc_api.fanta_create('Second trial') as value");
  await root();
  eq(await value('select count(*)::int as value from fc_private.games'),1,'private Fanta does not add rows to the existing game catalog');
  await actor(1);
  await db.query('select fc_api.admin_set_user_games($1,$2,$2)',[uid(3),[official]]);checks++;
  await actor(2);eq(await value('select fc_api.fanta_list() as value'),[],'another admin sees no private trial');
  for(const n of [2,3,null]){await actor(n);await fails('select fc_api.fanta_detail($1)','42501',[firstId]);await fails('select fc_api.fanta_command($1,0,\'publish\',\'{}\')','42501',[firstId]);await fails('select fc_api.fanta_delete($1,0,\'Private trial\')','42501',[firstId]);}
  await actor(1);await fails('select fc_api.fanta_detail($1)','42501',[official]);
  await fails('select fc_api.simulation_detail($1)','42501',[firstId]);eq(await value('select fc_api.list_simulations() as value'),[],'trials do not enter Secret Santa simulation flows');
  const [a,b,c,...rest]=sim.participants.map(p=>p.id);
  const raw=(act,p,rev=sim.revision)=>['select fc_api.fanta_command($1,$2,$3,$4)',[sim.id,rev,act,p]];
  for(const invalid of [{ownerId:a,members:[a],captainId:a},{ownerId:a,members:[b,b],captainId:b},{ownerId:a,members:[b],captainId:c},{ownerId:a,members:[...rest,b],captainId:b},{ownerId:a,members:[second.participants[0].id],captainId:null}])await fails(...[raw('team',invalid)[0],'22023',raw('team',invalid)[1]]);
  await command('team',{ownerId:a,members:[b,c],captainId:b});eq(sim.teams[0].members,[b,c]);
  await fails('select fc_api.fanta_command($1,0,\'team\',$2)','PT409',[sim.id,{ownerId:a,members:[c],captainId:c}]);
  for(const [label,points] of [['Ten',10],['Five',5],['Minus five',-5],['Minus two',-2],['Hundred',100]])await command('category',{id:null,label,points});
  const cat=label=>sim.categories.find(x=>x.label===label).id;
  await command('gift',{giverId:b,categoryIds:[cat('Minus five'),cat('Minus two')],bonus:-2});
  await command('gift',{giverId:c,categoryIds:[cat('Ten'),cat('Five')],bonus:1});
  eq(sim.scores.teams[0].points,0.5,'(-5-2)*1.5+(10+1)=0.5; heaviest malus and negative captain');
  await command('gift',{giverId:a,categoryIds:[cat('Hundred')],bonus:0});eq(sim.scores.teams[0].points,0.5,'gift belongs to giver, not the next recipient');
  await fails('select fc_api.fanta_command($1,$2,\'delete_category\',$3)','PT422',[sim.id,sim.revision,{id:cat('Ten')}]);
  await fails('select fc_api.fanta_command($1,$2,\'gift\',$3)','22023',[sim.id,sim.revision,{giverId:b,categoryIds:[second.categories[0].id],bonus:0}]);
  await fails('select fc_api.fanta_command($1,$2,\'vote\',$3)','PT423',[sim.id,sim.revision,{voterId:a,code:'best_wrapping',targetId:b}]);
  await command('clock',{now:sim.teamClosesAt});eq(sim.phase,'waiting_votes','teams close exactly at boundary');await command('open_votes');
  await fails('select fc_api.fanta_command($1,$2,\'team\',$3)','PT423',[sim.id,sim.revision,{ownerId:a,members:[b],captainId:b}]);
  for(const [voterId,best,worst] of [[a,b,b],[b,c,a]])await command('ballot',{voterId,votes:[{code:'best_wrapping',targetId:best},{code:'worst_wrapping',targetId:worst},{code:'most_fitting',targetId:c}]});
  eq(sim.scores.teams[0].points,15.5,'confirmed ties grant full awards: (-7+5-5)*1.5+(11+5+10)');
  eq(sim.scores.winners.filter(x=>x.code==='best_wrapping').length,2);
  await command('award',{code:'best_wrapping',label:'Fiocco d’oro',points:7});eq(sim.scores.teams[0].points,20.5,'editable award label and points');
  await fails('select fc_api.fanta_command($1,$2,\'vote\',$3)','PT423',[sim.id,sim.revision,{voterId:a,code:'best_wrapping',targetId:b}]);
  await fails('select fc_api.fanta_command($1,$2,\'vote\',$3)','22023',[sim.id,sim.revision,{voterId:c,code:'best_wrapping',targetId:c}]);
  await command('clock',{now:sim.votingClosesAt});eq(sim.phase,'closed');
  await fails('select fc_api.fanta_command($1,$2,\'vote\',$3)','PT423',[sim.id,sim.revision,{voterId:a,code:'best_wrapping',targetId:b}]);
  await command('publish');eq(sim.phase,'published');
  await fails('select fc_api.fanta_command($1,$2,\'award\',$3)','PT423',[sim.id,sim.revision,{code:'best_wrapping',label:'Changed',points:100}]);
  sim=await value('select fc_api.fanta_detail($1) as value',[second.id]);
  await command('generate_teams');eq(sim.teams.length,12);eq(sim.teams.every(t=>t.members.length===7 && !t.members.includes(t.ownerId) && t.members.includes(t.captainId)),true);
  await fails('select fc_api.fanta_command($1,$2,\'generate_teams\',\'{}\')','PT409',[sim.id,sim.revision]);
  await command('generate_gifts');eq(sim.gifts.length,12);await command('clock',{now:sim.teamClosesAt});await command('open_votes');await command('generate_votes');eq(sim.votes.length,36);
  eq(sim.scores.teams.every(t=>Number.isFinite(t.points)),true);
  for(const role of ['anon','authenticated','service_role']){
    await actor(1,role);for(const table of ['fanta_config','fanta_participants','fanta_categories','fanta_awards','fanta_teams','fanta_gifts','fanta_gift_categories','fanta_votes'])await fails(`select * from fc_private.${table}`,'42501');
    await fails('select fc_private.fanta_scores($1)','42501',[sim.id]);
  }
  await actor(1);await fails('select fc_api.fanta_delete($1,$2,\'Wrong\')','22023',[sim.id,sim.revision]);
  await db.query('select fc_api.fanta_delete($1,$2,$3)',[sim.id,sim.revision,sim.name]);await fails('select fc_api.fanta_detail($1)','42501',[sim.id]);
  sim=await value('select fc_api.fanta_detail($1) as value',[firstId]);eq(sim.phase,'published','other trial preserved');
  const payload=JSON.stringify(sim);eq(/receiver|access_code|email|secret_assignments|94000000/.test(payload),false,'no real identities or Secret Santa pairings in trial payload');
  await root();eq(await snapshot(),before,'all official, historical, Auth profile and membership data unchanged by trials');
  // A former admin with only private trials remains deletable through the existing API.
  await db.exec('begin');await db.query('call fc_private.set_edition_admin($1,2026,true)',[uid(13)]);await actor(13);
  sim=await value("select fc_api.fanta_create('Former administrator') as value");await command('generate_teams');await command('generate_gifts');await command('clock',{now:sim.teamClosesAt});await command('generate_votes');
  await root();await db.query('call fc_private.set_edition_admin($1,2026,false)',[uid(13)]);await actor(1);
  eq(await value('select fc_api.admin_delete_user($1,$2) as value',[uid(13),'fanta-13@example.test']),{ok:true},'existing account deletion is not blocked by private trials');
  await root();await db.exec('set constraints all immediate');eq(await value('select count(*)::int as value from fc_private.fanta_config where created_by=$1',[uid(13)]),0,'only that owner’s private trials cascade');await db.exec('rollback');
  console.log(`Fanta PostgreSQL/PGlite: ${checks} checks passed.`);
}finally{await db.close();}
