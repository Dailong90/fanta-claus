import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { authFixture, migrationSources } from '../tests/avatars-db.mjs';
// Dedicated disposable PostgreSQL: no host ports, network, volumes, developer env or existing DB access.
if(process.argv.length!==2)throw new Error('No external target or arguments accepted.');
const config=resolve('.local/avatar-work/docker');mkdirSync(config,{recursive:true});
const args=['--config',config,...(process.platform==='win32'?['--host','npipe:////./pipe/dockerDesktopLinuxEngine']:[])];
const env=Object.fromEntries(Object.entries(process.env).filter(([key])=>!/^(PG|SUPABASE_|DATABASE_|DOCKER_|COMPOSE_)/i.test(key)));
const docker=(options,input)=>spawnSync('docker',[...args,...options],{env,input,encoding:'utf8',windowsHide:true,maxBuffer:8*1024*1024});
const image=docker(['image','inspect','postgres:16','--format','{{.Id}}']);
if(image.status!==0)throw new Error('Cached postgres:16 required; no image will be pulled.');
const name='fanta-claus-avatar-test-'+randomUUID();
const label='com.fantaclaus.test=exclusive-avatars';
const created=docker(['run','--detach','--rm','--pull','never','--name',name,'--label',label,'--network','none','--env','POSTGRES_HOST_AUTH_METHOD=trust',image.stdout.trim()]);
if(created.status!==0)throw new Error('Could not start isolated PostgreSQL: '+created.stderr);
const id=created.stdout.trim();assert.match(id,/^[a-f0-9]{64}$/);
const command=['exec','-i',id,'psql','-U','postgres','-d','postgres','-XAtq','-v','ON_ERROR_STOP=1','-v','VERBOSITY=verbose'];
const sql=input=>{const r=docker(command,input);if(r.status!==0)throw new Error(r.stderr);return r.stdout.trim();};
const concurrent=input=>new Promise((resolve,reject)=>{
  const child=spawn('docker',[...args,...command],{env,windowsHide:true,stdio:['pipe','pipe','pipe']});let out='',error='';
  child.stdout.on('data',v=>out+=v);child.stderr.on('data',v=>error+=v);child.on('error',reject);child.on('close',code=>resolve({code,out:out.trim(),error}));child.stdin.end(input);
});
const uid=n=>`20000000-0000-0000-0000-${String(n).padStart(12,'0')}`;
const actor=(n,body)=>`begin;set local request.jwt.claim.sub='${uid(n)}';set local role authenticated;${body};commit;`;
const create=(n,avatar)=>actor(n,`select fc_api.create_profile('Person','Fixture',${avatar===null?'null':`'${avatar}'`})#>>'{profile,avatarId}';select pg_sleep(.2)`);
let checks=0;const eq=(a,b,message)=>{assert.deepEqual(a,b,message);checks++;};
async function race(inputs){
  const gate=concurrent('begin;select pg_advisory_xact_lock(2026,50001);select pg_sleep(3);commit;');
  for(let n=0;n<30;n++){if(sql("select count(*) from pg_locks where locktype='advisory' and classid=2026 and objid=50001 and granted")!=='0')break;await delay(20);}
  const clients=inputs.map(concurrent);let waiting=false;
  for(let n=0;n<30;n++){if(Number(sql("select count(*) from pg_locks where locktype='advisory' and classid=2026 and objid=50001 and not granted"))>=2){waiting=true;break;}await delay(20);}
  const results=await Promise.all(clients);await gate;
  eq(waiting,true,'two independent mutations simultaneously wait for the same transaction lock');
  return results;
}
try{
  let ready=false;for(let i=0;i<60;i++){if(docker(['exec',id,'pg_isready','-U','postgres']).status===0){ready=true;break;}await delay(200);}assert.ok(ready,'PostgreSQL readiness');
  sql(authFixture);sql(readFileSync(new URL('../tests/sql/legacy-fixture.sql',import.meta.url),'utf8'));
  for(const {sql:source}of await migrationSources())sql(source);
  const legacyTables=['players','teams','gift_categories','gifts','gift_assignments','package_votes','game_settings'];
  const snapshot=()=>legacyTables.map(t=>sql(`select coalesce(jsonb_agg(to_jsonb(t) order by to_jsonb(t)::text),'[]'::jsonb)from public.${t} t;`));
  const before=snapshot();
  for(let n=1;n<=54;n++)sql(`insert into fc_private.auth_bootstrap values('race-${n}@example.test',now()+interval '1 hour');insert into auth.users(id,email,email_confirmed_at)values('${uid(n)}','race-${n}@example.test',now());`);
  // Hold a transaction open after mutation so both clients demonstrably overlap.
  const manual=await race([create(1,'001'),create(2,'001')]);
  eq(manual.filter(r=>r.code===0).length,1,'one simultaneous manual winner');eq(manual.filter(r=>r.error.includes('PAV01')).length,1,'other manual request reports conflict');
  const auto=await race([create(3,null),create(4,null)]);
  eq(auto.map(r=>r.code),[0,0],'both concurrent automatic requests succeed');eq(auto.map(r=>r.out.trim()).sort(),['002','003'],'automatic requests get first different slots');
  sql(actor(5,"select fc_api.create_profile('E','Fixture','004')"));sql(actor(6,"select fc_api.create_profile('F','Fixture','005')"));
  const changes=await race([actor(5,"select fc_api.set_avatar('006');select pg_sleep(.2)"),actor(6,"select fc_api.set_avatar('006');select pg_sleep(.2)")]);
  eq(changes.filter(r=>r.code===0).length,1,'one concurrent change winner');eq(changes.filter(r=>r.error.includes('PAV01')).length,1,'losing change reports conflict');
  eq(sql(`select count(*)from fc_private.profiles where user_id in('${uid(5)}','${uid(6)}') and avatar_id in('004','005')`),'1','losing change retains previous avatar');
  eq(sql(`select count(*)from fc_private.profiles where avatar_key='006'`),'1','one owner after race');
  eq(sql(actor(5,"select count(*)from fc_private.profiles where user_id<>'"+uid(5)+"'")),'0','RLS hides other profiles');
  const victim=sql(`select avatar_id from fc_private.profiles where user_id='${uid(6)}'`);
  const attack=await concurrent(actor(5,`update fc_private.profiles set avatar_id='007' where user_id='${uid(6)}'`));eq(attack.error.includes('42501'),true,'direct manipulated update rejected');eq(sql(`select avatar_id from fc_private.profiles where user_id='${uid(6)}'`),victim,'victim unchanged');
  // Fill all but one slot, then race automatic registrations for the last slot.
  const current=Number(sql('select count(*)from fc_private.profiles'));for(let n=7;n<7+49-current;n++)sql(actor(n,"select fc_api.create_profile('Fill','Fixture',null)"));
  eq(sql('select count(*)from fc_private.profiles'),'49','one slot left');
  const last=await race([create(53,null),create(54,null)]);
  eq(last.filter(r=>r.code===0).length,1,'one winner for last automatic slot');eq(last.filter(r=>r.error.includes('PAV02')).length,1,'last-slot loser receives exhaustion');
  eq(sql('select count(*)=50 and count(distinct avatar_key)=50 from fc_private.profiles'),'t','full pool remains unique');
  eq(snapshot(),before,'all 2025 fixture values preserved');
  console.log(`Avatar isolated PostgreSQL: ${checks} checks passed, including real simultaneous connections. No GoTrue/PostgREST/browser claim.`);
}finally{
  const owned=docker(['inspect','--format','{{index .Config.Labels "com.fantaclaus.test"}}',id]);
  if(owned.status===0&&owned.stdout.trim()==='exclusive-avatars'){
    const removed=docker(['container','rm','--force',id]);if(removed.status!==0)throw new Error('Temporary PostgreSQL cleanup failed.');
  }
}
