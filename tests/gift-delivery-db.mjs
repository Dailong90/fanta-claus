import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
import {pgcrypto} from '@electric-sql/pglite/contrib/pgcrypto';
import {authFixture,migrationSources} from './avatars-db.mjs';
const db=new PGlite({extensions:{pgcrypto}}),luca='c673253e-8eff-47da-a031-f24dfc976202';
const ids=[luca,...[2,3,4].map(n=>`98000000-0000-0000-0000-${String(n).padStart(12,'0')}`)];
const request=n=>`99000000-0000-0000-0000-${String(n).padStart(12,'0')}`;
let checks=0;const eq=(a,b,message)=>{assert.deepEqual(a,b,message);checks++;};
const value=async(sql,args)=>(await db.query(sql,args)).rows[0]?.value;
const root=()=>db.exec('reset role');
async function actor(id,role='authenticated'){await root();await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id??'']);await db.exec(`set role ${role}`);}
async function fails(sql,code,args){await assert.rejects(db.query(sql,args),e=>{assert.equal(e.code,code);return true;});checks++;}
const get=game=>value('select fc_api.gift_delivery_status($1) as value',[game]);
const save=(game,rev,id,date)=>value('select fc_api.set_gift_delivery($1,$2,$3,$4) as value',[game,rev,request(id),date]);
async function fingerprint(){await root();const rows=await db.query("select schemaname,tablename from pg_tables where (schemaname in('fc_private','public','auth'))and tablename<>'gift_delivery' order by 1,2");const out={};for(const r of rows.rows)out[r.schemaname+'.'+r.tablename]=await value(`select md5(coalesce(string_agg(to_jsonb(t)::text,'' order by to_jsonb(t)::text),''))as value from ${r.schemaname}.${r.tablename} t`);return out;}
try{
  await db.exec(authFixture);await db.exec(await readFile(new URL('./sql/legacy-fixture.sql',import.meta.url),'utf8'));
  const sources=await migrationSources(),migration=sources.find(s=>s.file.endsWith('_secret_gift_delivery_deadline.sql'));assert.ok(migration);
  for(const s of sources.filter(s=>s.file<migration.file))await db.exec(s.sql);
  for(const [index,id] of ids.entries()){
    await root();await db.query("insert into fc_private.auth_bootstrap values($1,now()+interval '1 hour')",[`delivery-${index}@example.test`]);await db.query('insert into auth.users(id,email,email_confirmed_at)values($1,$2,now())',[id,`delivery-${index}@example.test`]);
    await actor(id);await db.query("select fc_api.create_profile($1,'Fixture',null)",['Person '+index]);
  }
  await root();for(const id of ids.slice(0,2))await db.query('call fc_private.set_edition_admin($1,2026,true)',[id]);
  await actor(luca);const one=await value("select fc_api.create_simulation('One')as value"),two=await value("select fc_api.create_simulation('Two')as value");
  await root();await db.query("update fc_private.simulations set frozen_at='2026-12-10T12:00:00Z'where game_id=$1",[one.id]);
  const official=await value("select id as value from fc_private.games where kind='official'");
  const before=await fingerprint();await db.exec(process.argv[2]==='cloud-wrapper'?await readFile(new URL('../.local/gift-delivery-work/cloud-migration.sql',import.meta.url),'utf8'):migration.sql);
  eq(await fingerprint(),before,'migration preserves all existing values');
  for(const [id,role]of [[null,'anon'],[null,'authenticated'],[ids[1],'authenticated'],[ids[2],'authenticated'],[ids[3],'authenticated'],[luca,'service_role']]){
    await actor(id,role);await fails('select fc_api.gift_delivery_status(null)','42501');await fails('select fc_api.set_gift_delivery(null,0,$1,null)','42501',[request(1)]);
  }
  await actor(luca);eq((await get(null)).revision,0);eq((await get(null)).deadline,null);eq((await get(two.id)).deadline,null);
  eq((await get(one.id)).frozen,true);eq(Date.parse((await get(one.id)).now),Date.parse('2026-12-10T12:00:00Z'));
  await fails('select fc_api.gift_delivery_status($1)','42501',[official]);await fails('select fc_api.gift_delivery_status($1)','42501',[request(999)]);
  const date='2026-12-24T15:00:00Z';let saved=await save(null,0,1,date);eq(saved.gameId,official);eq(saved.revision,1);eq(Date.parse(saved.deadline),Date.parse(date));
  eq((await save(null,0,1,date)).revision,1,'same request is idempotent');
  await fails('select fc_api.set_gift_delivery(null,0,$1,$2)','PT409',[request(1),'2026-12-23T12:00:00Z']);
  await fails('select fc_api.set_gift_delivery(null,0,$1,$2)','PT409',[request(2),date]);
  saved=await save(one.id,0,3,'2026-12-25T10:00:00Z');eq(saved.revision,1);eq((await get(two.id)).deadline,null);eq(Date.parse((await get(null)).deadline),Date.parse(date),'simulated deadline cannot overwrite official deadline');
  saved=await save(null,1,4,null);eq(saved.deadline,null);eq(saved.revision,2,'clearing is persisted with a new revision');
  for(const args of [[null,2,null,date],[null,-1,request(9),date],[null,null,request(9),date],[null,2,request(9),'infinity'],[null,2,request(9),'10000-01-01T00:00:00Z']])await fails('select fc_api.set_gift_delivery($1,$2,$3,$4)','22023',args);
  for(const role of ['anon','authenticated','service_role']){
    await actor(luca,role);await fails('select *from fc_private.gift_delivery','42501');await fails('update fc_private.gift_delivery set deadline=null','42501');await fails('select fc_private.delivery_status($1)','42501',[official]);
  }
  await root();await db.query('call fc_private.set_edition_admin($1,2026,false)',[luca]);await actor(luca);await fails('select fc_api.gift_delivery_status(null)','42501');await root();await db.query('call fc_private.set_edition_admin($1,2026,true)',[luca]);
  eq(await fingerprint(),before,'setting deadlines changes no membership, draw, profile, simulation, Fanta or historical data');
  await actor(luca);await value('select fc_api.delete_simulation($1,0,$2)as value',[one.id,'One']);await root();eq(await value('select count(*)::int as value from fc_private.gift_delivery where game_id=$1',[one.id]),0,'simulation deletion cascades only its deadline');eq(await value('select count(*)::int as value from fc_private.gift_delivery where game_id=$1',[official]),1,'official setting preserved');
  const participantMigration=sources.find(s=>s.file.endsWith('_participant_gift_delivery.sql'));assert.ok(participantMigration);
  const preserved=await fingerprint();await db.exec(participantMigration.sql);eq(await fingerprint(),preserved,'participant read migration preserves all existing data');
  for(const id of ids.slice(1,3))await db.query('insert into fc_private.participations(game_id,edition_id,user_id)values($1,2026,$2)',[official,id]);
  await actor(luca);await save(null,2,20,date);
  for(const id of ids.slice(1,3)){
    await actor(id);const status=await get(null);eq(status.gameId,official);eq(Date.parse(status.deadline),Date.parse(date));eq(status.frozen,false);
    eq(Object.keys(status).sort(),['deadline','frozen','gameId','now','revision'],'countdown contains no recipient or personal data');
    await fails('select fc_api.gift_delivery_status($1)','42501',[two.id]);await fails('select fc_api.gift_delivery_status($1)','42501',[official]);
    await fails('select fc_api.set_gift_delivery(null,3,$1,null)','42501',[request(21)]);
    await fails('select * from fc_private.gift_delivery','42501');
  }
  await actor(ids[3]);await fails('select fc_api.gift_delivery_status(null)','42501');
  await actor(null,'anon');await fails('select fc_api.gift_delivery_status(null)','42501');
  await root();await db.exec(await readFile(new URL('../supabase/rollback/participant-gift-delivery.sql',import.meta.url),'utf8'));
  await actor(ids[2]);await fails('select fc_api.gift_delivery_status(null)','42501');
  await actor(luca);eq(Date.parse((await get(null)).deadline),Date.parse(date),'participant rollback preserves deadline and admin access');
  await root();await db.exec(await readFile(new URL('../supabase/rollback/secret-gift-delivery.sql',import.meta.url),'utf8'));eq(await value("select to_regclass('fc_private.gift_delivery')::text as value"),null,'isolated rollback removes only the new capability');
  console.log(JSON.stringify({ok:true,checks,scope:'PGlite; admin gate, per-game persistence, revision/retry, denied direct grants, preservation and isolated rollback'}));
}finally{await db.close();}
