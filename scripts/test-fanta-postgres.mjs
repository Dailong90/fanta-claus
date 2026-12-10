import assert from 'node:assert/strict';
import { spawn,spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { authFixture,migrationSources } from '../tests/avatars-db.mjs';
if(process.argv.length!==2)throw new Error('No external targets accepted.');
const config=resolve('.local/fanta-work/docker');mkdirSync(config,{recursive:true});
const args=['--config',config,...(process.platform==='win32'?['--host','npipe:////./pipe/dockerDesktopLinuxEngine']:[])];
const env=Object.fromEntries(Object.entries(process.env).filter(([key])=>!/^(PG|SUPABASE_|DATABASE_|DOCKER_|COMPOSE_)/i.test(key)));
const docker=(options,input)=>spawnSync('docker',[...args,...options],{env,input,encoding:'utf8',windowsHide:true,maxBuffer:8*1024*1024});
const image=docker(['image','inspect','postgres:16','--format','{{.Id}}']);if(image.status!==0)throw new Error('Cached postgres:16 required; no downloads.');
const label='fanta-private-concurrency',created=docker(['run','--detach','--rm','--pull','never','--name','fanta-claus-race-'+randomUUID(),'--label','com.fantaclaus.test='+label,'--network','none','--env','POSTGRES_HOST_AUTH_METHOD=trust',image.stdout.trim()]);
if(created.status!==0)throw new Error('Disposable PostgreSQL unavailable.');const container=created.stdout.trim();assert.match(container,/^[a-f0-9]{64}$/);
const command=['exec','-i',container,'psql','-U','postgres','-d','postgres','-XAtq','-v','ON_ERROR_STOP=1','-v','VERBOSITY=verbose'];
const sql=input=>{const r=docker(command,input);if(r.status!==0)throw new Error(r.stderr);return r.stdout.trim();};
function connection(input,hold=false){let child;const result=new Promise((resolve,reject)=>{child=spawn('docker',[...args,...command],{env,windowsHide:true,stdio:['pipe','pipe','pipe']});let out='',error='';child.stdout.on('data',v=>out+=v);child.stderr.on('data',v=>error+=v);child.on('error',reject);child.on('close',code=>resolve({code,out,error}));if(hold)child.stdin.write(input+'\n');else child.stdin.end(input);});return{child,result};}
const uid=n=>`97000000-0000-0000-0000-${String(n).padStart(12,'0')}`;
const actor=(n,body)=>`begin;set local request.jwt.claim.sub='${uid(n)}';set local role authenticated;${body};commit;`;
let checks=0;const eq=(a,b,label)=>{assert.deepEqual(a,b,label);checks++;};let game;
const cmd=(revision,action,payload)=>actor(1,`select fc_api.fanta_command('${game}',${revision},'${action}','${JSON.stringify(payload).replaceAll("'","''")}'::jsonb)`);
async function race(left,right){
  const gate=connection(`begin;select * from fc_private.fanta_config where game_id='${game}' for update;`,true);
  try{
    let locked=false;for(let i=0;i<60;i++){if(Number(sql("select count(*) from pg_stat_activity where state='idle in transaction' and query like '%fanta_config%for update%'")||0)>0){locked=true;break;}await delay(20);}assert.ok(locked,'gate owns row lock');
    const one=connection(left),two=connection(right);let waiting=false;for(let i=0;i<60;i++){if(Number(sql("select count(*) from pg_stat_activity where wait_event_type='Lock'")||0)>=2){waiting=true;break;}await delay(20);}assert.ok(waiting,'independent connections both wait for shared game revision');
    gate.child.stdin.end('commit;\n');await gate.result;return await Promise.all([one.result,two.result]);
  }finally{if(!gate.child.stdin.destroyed)gate.child.stdin.end('rollback;\n');}
}
try{
  let ready=false;for(let i=0;i<60;i++){if(docker(['exec',container,'pg_isready','-U','postgres']).status===0){ready=true;break;}await delay(100);}assert.ok(ready);
  sql(authFixture);sql('create table public.gift_categories(id uuid primary key default gen_random_uuid(),label text not null,points integer not null);insert into public.gift_categories(label,points)values(\'Book\',10);');
  for(const source of await migrationSources())sql(source.sql);
  for(let n=1;n<=10;n++)sql(`insert into fc_private.auth_bootstrap values('fanta-${n}@example.test',now()+interval '1 hour');insert into auth.users(id,email,email_confirmed_at)values('${uid(n)}','fanta-${n}@example.test',now());${actor(n,`select fc_api.create_profile('Person ${n}','Fixture',null)`)};`);
  for(const n of [1,2])sql(`call fc_private.set_edition_admin('${uid(n)}',2026,true)`);
  const official=sql("select id from fc_private.games where kind='official'");sql(`update fc_private.editions set activated_at=now();insert into fc_private.participations(game_id,edition_id,user_id)select '${official}',2026,user_id from fc_private.profiles;select fc_private.execute_secret_draw('${official}');`);
  const trial=JSON.parse(sql(actor(1,"select fc_api.fanta_create('Concurrency')")));game=trial.id;const [a,b,c]=trial.participants.map(p=>p.id);
  const before=sql(`select md5(string_agg(to_jsonb(t)::text,'' order by to_jsonb(t)::text))from fc_private.secret_assignments t where game_id='${official}'`);
  const r=await race(cmd(0,'team',{ownerId:a,members:[b],captainId:b}),cmd(0,'team',{ownerId:a,members:[c],captainId:c}));
  eq(r.filter(x=>x.code===0).length,1,'only one simultaneous revision succeeds');eq(r.filter(x=>x.error.includes('PT409')).length,1,'losing update is a conflict');eq(sql(`select revision from fc_private.fanta_config where game_id='${game}'`),'1');
  const saved=JSON.parse(sql(actor(1,`select fc_api.fanta_detail('${game}')`)));eq(saved.teams.length,1);eq(saved.teams[0].members.length,1);
  const category=saved.categories[0].id;
  const g=await race(cmd(1,'gift',{giverId:b,categoryIds:[category],bonus:2}),cmd(1,'gift',{giverId:b,categoryIds:[category],bonus:7}));eq(g.filter(x=>x.code===0).length,1);eq(g.filter(x=>x.error.includes('PT409')).length,1);eq(sql(`select count(*) from fc_private.fanta_gift_categories where game_id='${game}'`),'1','gift and categories persist atomically');
  const other=docker(command,actor(2,`select fc_api.fanta_detail('${game}')`));eq(other.stderr.includes('42501'),true,'other real SQL admin denied');
  sql(cmd(2,'clock',{now:saved.votingClosesAt}));const pub=await race(cmd(3,'publish',{}),cmd(3,'gift',{giverId:b,categoryIds:[category],bonus:20}));eq(pub.filter(x=>x.code===0).length,1);eq(pub.filter(x=>x.error.includes('PT409')).length,1);
  const current=JSON.parse(sql(actor(1,`select fc_api.fanta_detail('${game}')`)));if(current.phase!=='published')sql(cmd(current.revision,'publish',{}));
  const frozen=JSON.parse(sql(actor(1,`select fc_api.fanta_detail('${game}')`)));const late=docker(command,cmd(frozen.revision,'gift',{giverId:b,categoryIds:[category],bonus:99}));eq(late.stderr.includes('PT423'),true,'publication closes mutation atomically');
  eq(sql(`select md5(string_agg(to_jsonb(t)::text,'' order by to_jsonb(t)::text))from fc_private.secret_assignments t where game_id='${official}'`),before,'official assignments untouched');
  eq(r.concat(g,pub).some(x=>x.error.includes('40P01')),false,'no deadlock in forced races');
  console.log(JSON.stringify({ok:true,checks,scope:'disposable PostgreSQL; independent simultaneous connections; no external access'}));
}finally{const owned=docker(['inspect','--format','{{index .Config.Labels "com.fantaclaus.test"}}',container]);if(owned.status===0 && owned.stdout.trim()===label){const removed=docker(['container','rm','--force',container]);if(removed.status!==0)throw new Error('Temporary PostgreSQL cleanup failed.');}}
