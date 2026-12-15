import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
import {pgcrypto} from '@electric-sql/pglite/contrib/pgcrypto';
import {authFixture,migrationSources} from './avatars-db.mjs';

const db=new PGlite({extensions:{pgcrypto}}),admin='c673253e-8eff-47da-a031-f24dfc976202';let checks=0;
const ids=[admin,...[2,3].map(n=>`a1000000-0000-0000-0000-${String(n).padStart(12,'0')}`)];
const eq=(a,b,label)=>{assert.deepEqual(a,b,label);checks++;};
const value=async(sql,args)=>(await db.query(sql,args)).rows[0]?.value;
const root=()=>db.exec('reset role');
const actor=async(id,role='authenticated')=>{await root();await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id??'']);await db.exec('set role '+role);};
const fails=async(sql,args,code)=>{try{await assert.rejects(db.query(sql,args),e=>{assert.equal(e.code,code);return true;});checks++;}catch(error){console.error('Expected database rejection:',sql,args,code);throw error;}};
try{
  await db.exec(authFixture);await db.exec(await readFile(new URL('./sql/legacy-fixture.sql',import.meta.url),'utf8'));
  const sources=await migrationSources(),migration=sources.find(s=>s.file.endsWith('_official_gift_registry_and_rules.sql'));assert.ok(migration);
  for(const s of sources.filter(s=>s.file<migration.file))await db.exec(s.sql);
  for(let n=0;n<ids.length;n++){
    await root();const email=`gift-registry-${n}@example.test`;
    await db.query('insert into fc_private.auth_bootstrap values($1,now()+interval \'1 hour\')',[email]);
    await db.query('insert into auth.users(id,email,email_confirmed_at)values($1,$2,now())',[ids[n],email]);
    await actor(ids[n]);await db.query("select fc_api.create_profile($1,'Registry',null)",[`Person ${n}`]);
  }
  await root();await db.query('call fc_private.set_edition_admin($1,2026,true)',[admin]);await db.query('call fc_private.set_edition_admin($1,2026,true)',[ids[1]]);
  const game=await value("select id as value from fc_private.games where edition_id=2026 and kind='official'");
  await db.exec('update fc_private.editions set activated_at=clock_timestamp() where id=2026');
  for(const id of ids)await db.query('insert into fc_private.participations(game_id,edition_id,user_id)values($1,2026,$2)',[game,id]);
  await db.query('select fc_private.execute_secret_draw($1)',[game]);
  await db.exec(migration.sql);
  await actor(null,'anon');await fails('select fc_api.fanta_official_registry_admin()',[],'42501');
  await actor(ids[2]);await fails('select fc_api.fanta_official_registry_admin()',[],'42501');
  await actor(admin);let state=await value('select fc_api.fanta_official_registry_admin() as value');
  eq(state.participants.length,3,'registry uses only the drawn official roster');eq(state.rules.length,26,'seeds the 12 categories, 8 malus and 6 coded specials');
  eq(state.gifts,[],'no unregistered participant is treated as a missed delivery');
  const byKey=Object.fromEntries(state.rules.map(r=>[r.key,r]));
  eq(byKey['clones'].threshold,4,'clone threshold comes from the approved rules');eq(byKey['greeting-card'].points,3,'rule values are independently persisted');
  const add=state.rules.map(r=>({key:r.key,kind:r.kind,label:r.label,description:r.description,points:r.points,threshold:r.threshold,active:r.active,order:r.order}));
  add.push({key:'new-kind',kind:'category',label:'Nuova categoria',description:'Voce aggiunta.',points:2,threshold:null,active:false,order:121});
  state=await value('select fc_api.fanta_official_rules_save($1,$2) as value',[state.revision,add]);
  eq(state.rules.length,27,'new categories can be added before registration');
  const anna=ids[1],malus=['price-tag'];
  state=await value('select fc_api.fanta_official_gift_save($1,$2,$3,$4,$5,$6,$7) as value',[anna,'delivered','culture','Libro',malus,['greeting-card'],null]);
  const gift=state.gifts.find(g=>g.giverId===anna);eq(gift.revision,1,'registration creates a versioned factual record');
  eq(gift.categoryKey,'culture','gift category is stored without point snapshot');eq(gift.notes,'Libro');eq(gift.malusKeys,malus);eq(gift.manualSpecialKeys,['greeting-card']);
  eq(state.exchangeStarted,true,'first record locks structural rule changes');
  await fails('select fc_api.fanta_official_gift_save($1,$2,$3,$4,$5,$6,$7)',[anna,'delivered','culture','stale',[],[],null],'PT409');
  await actor(ids[1]);await fails('select fc_api.fanta_official_gift_save($1,$2,$3,$4,$5,$6,$7)',[anna,'delivered','culture','stale',[],[],0],'PT409');
  await actor(admin);
  const structural=state.rules.map(r=>({key:r.key,kind:r.kind,label:r.label+(r.key==='culture'?'!':''),description:r.description,points:r.points,threshold:r.threshold,active:r.active,order:r.order}));
  await fails('select fc_api.fanta_official_rules_save($1,$2)',[state.revision,structural],'PT422');
  const numeric=state.rules.map(r=>({key:r.key,kind:r.kind,label:r.label,description:r.description,points:r.key==='culture'?11:r.points,threshold:r.threshold,active:r.active,order:r.order}));
  state=await value('select fc_api.fanta_official_rules_save($1,$2) as value',[state.revision,numeric]);
  eq(state.rules.find(r=>r.key==='culture').points,11,'numeric rebalance works after records exist');
  await fails('select fc_api.fanta_official_gift_save($1,$2,$3,$4,$5,$6,$7)',[anna,'not_delivered','culture','',[],[],1],'22023');
  await fails('select fc_api.fanta_official_gift_save($1,$2,$3,$4,$5,$6,$7)',[anna,'delivered','culture','',[],['reciprocal-love'],1],'22023');
  for(const role of ['anon','authenticated','service_role']){
    await actor(admin,role);await fails('select * from fc_private.fanta_official_gifts',[],'42501');
    await fails('update fc_private.fanta_official_rules set points=0',[],'42501');
  }
  await root();await db.query("update fc_private.fanta_official_registry set rules_published=true where source_game_id=$1",[game]);await actor(admin);
  await fails('select fc_api.fanta_official_rules_save($1,$2)',[state.revision,numeric],'PT423');
  await fails('select fc_api.fanta_official_gift_save($1,$2,$3,$4,$5,$6,$7)',[ids[2],'delivered','culture','',[],[],null],'PT423');
  console.log(`Official gift registry PostgreSQL/PGlite: ${checks} targeted checks passed.`);
}catch(error){console.error({message:error.message,code:error.code,position:error.position,where:error.where});process.exitCode=1;}finally{await db.close();}
