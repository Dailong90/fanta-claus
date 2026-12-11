import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
import {pgcrypto} from '@electric-sql/pglite/contrib/pgcrypto';
import {authFixture,migrationSources} from './avatars-db.mjs';
const db=new PGlite({extensions:{pgcrypto}});let checks=0,sim;
const eq=(a,b,label)=>{assert.deepEqual(a,b,label);checks++};
const value=async(sql,args)=>(await db.query(sql,args)).rows[0]?.value;
const uid=n=>n===1?'c673253e-8eff-47da-a031-f24dfc976202':'97000000-0000-0000-0000-'+String(n).padStart(12,'0');
const actor=async(n,role='authenticated')=>{await db.exec('reset role');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[n?uid(n):'']);await db.exec('set role '+role)};
const fails=async(sql,args,code)=>{await assert.rejects(db.query(sql,args),e=>{assert.equal(e.code,code);return true});checks++};
const cmd=async(action,payload={})=>sim=await value('select fc_api.fanta_command($1,$2,$3,$4) as value',[sim.id,sim.revision,action,payload]);
const phase=target=>cmd('phase',{phase:target});
const denied=(payload,code='22023',revision=sim.revision)=>fails("select fc_api.fanta_command($1,$2,'phase',$3)",[sim.id,revision,payload],code);
const snapshot=async()=>{await db.exec('reset role');return value("select jsonb_build_object('official',(select to_jsonb(e) from fc_private.editions e where id=2026),'profiles',(select jsonb_agg(to_jsonb(p)) from fc_private.profiles p),'assignments',(select jsonb_agg(to_jsonb(s)) from fc_private.secret_assignments s),'legacy',(select jsonb_agg(to_jsonb(g)) from public.gifts g)) as value")};
try{
  await db.exec(authFixture);await db.exec(await readFile(new URL('./sql/legacy-fixture.sql',import.meta.url),'utf8'));
  const sources=await migrationSources(),migration=sources.find(s=>s.file.endsWith('_fanta_reopen_phases.sql'));assert.ok(migration);
  for(const source of sources.filter(s=>s.file<migration.file))await db.exec(source.sql);
  for(let n=1;n<=4;n++){
    await db.exec('reset role');await db.query("insert into fc_private.auth_bootstrap values($1,now()+interval '1 hour')",['phase-'+n+'@example.test']);
    await db.query('insert into auth.users(id,email,email_confirmed_at)values($1,$2,now())',[uid(n),'phase-'+n+'@example.test']);
    await actor(n);await db.query("select fc_api.create_profile($1,'Fixture',null)",['Person '+n]);
  }
  await db.exec('reset role');for(const n of [1,2])await db.query('call fc_private.set_edition_admin($1,2026,true)',[uid(n)]);
  const official=await value("select id as value from fc_private.games where kind='official'");await db.exec('update fc_private.editions set activated_at=clock_timestamp() where id=2026');
  for(let n=1;n<=4;n++)await db.query('insert into fc_private.participations(game_id,edition_id,user_id)values($1,2026,$2)',[official,uid(n)]);
  await db.query('select fc_private.execute_secret_draw($1)',[official]);await actor(1);
  sim=await value("select fc_api.fanta_create('Repeat phases') as value");await cmd('generate_teams');await cmd('generate_gifts');await cmd('clock',{now:sim.teamClosesAt});await cmd('open_votes');await cmd('generate_votes');await cmd('clock',{now:sim.votingClosesAt});await cmd('publish');
  const published=structuredClone(sim),before=await snapshot();await db.exec(migration.sql);await actor(1);
  eq(await value('select fc_api.fanta_detail($1) as value',[sim.id]),published,'migration does not change existing trials');
  const peer=await value("select fc_api.fanta_create('Untouched peer') as value");
  const preserved=()=>({teams:sim.teams,gifts:sim.gifts,categories:sim.categories,awards:sim.awards,participants:sim.participants,calendar:[sim.teamOpensAt,sim.teamClosesAt,sim.votingClosesAt]});
  const data=preserved();await phase('votes');eq(sim.phase,'votes');eq(sim.now,sim.teamClosesAt);eq(sim.votes,[]);eq(sim.ballots,[]);eq(sim.scores.winners,[]);eq(sim.revision,published.revision+1);eq(preserved(),data,'only votes and confirmations are cleared');
  const [a,b]=sim.participants.map(p=>p.id),ballot={voterId:a,votes:sim.awards.map(award=>({code:award.code,targetId:b}))};
  await cmd('ballot',ballot);const confirmed=structuredClone(sim);await phase('votes');eq(sim,confirmed,'selecting the current phase does not reset votes or bump revision');
  await phase('closed');eq(sim.phase,'closed');eq(sim.votes,confirmed.votes);await cmd('publish');eq(sim.phase,'published');
  await phase('teams');eq(sim.phase,'teams');eq(sim.now,sim.teamOpensAt);eq(sim.votes,confirmed.votes);eq(preserved(),data);await cmd('team',sim.teams[0]);
  await phase('waiting_votes');eq(sim.phase,'waiting_votes');eq(sim.votingUnlocked,false);await phase('setup');eq(sim.phase,'setup');
  await phase('votes');eq(sim.votes,[]);eq(sim.ballots,[]);eq(sim.votingUnlocked,true);await cmd('ballot',ballot);eq(sim.ballots.length,1,'fresh ballot can be confirmed after reopening');
  const revision=sim.revision;await phase('closed');await denied({phase:'votes'},'PT409',revision);eq((await value('select fc_api.fanta_detail($1) as value',[sim.id])).votes,sim.votes,'stale retry cannot reset new votes');
  for(const payload of [{},{phase:'published'},{phase:'invalid'},{phase:null},{phase:['votes']},{phase:'votes',userId:uid(1)},[],null])await denied(payload);
  eq(await value('select fc_api.fanta_detail($1) as value',[peer.id]),peer,'another trial remains unchanged');
  const own=sim;
  for(const [n,role] of [[null,'anon'],[3,'authenticated'],[2,'authenticated']]){await actor(n,role);await denied({phase:'votes'},'42501');}
  await actor(2);sim=await value("select fc_api.fanta_create('Other admin') as value");await denied({phase:'votes'},'42501');await cmd('clock',{now:sim.teamClosesAt});eq(sim.phase,'votes','other admins keep automatic opening');
  await actor(1);sim=own;await fails("select fc_api.fanta_command($1,0,'phase',$2)",[official,{phase:'votes'}],'42501');
  for(const role of ['anon','authenticated','service_role']){await actor(1,role);await fails('select fc_private.fanta_command_phase_base($1,$2,$3,$4)',[sim.id,sim.revision,'publish',{}],'42501');}
  eq(await snapshot(),before,'official, identities, assignments and legacy data remain unchanged');
  await db.exec(await readFile(new URL('../supabase/rollback/fanta-reopen-phases.sql',import.meta.url),'utf8'));await actor(1);await denied({phase:'votes'});
  await cmd('publish');eq(sim.phase,'published','rollback restores the previous command and published lock');
  console.log('Fanta phases PostgreSQL/PGlite: '+checks+' targeted checks passed.');
}catch(error){console.error({message:error.message,code:error.code,where:error.where});process.exitCode=1;}finally{await db.close()}
