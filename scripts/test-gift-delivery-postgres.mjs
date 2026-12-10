import assert from 'node:assert/strict';
import {spawn,spawnSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {authFixture,migrationSources} from '../tests/avatars-db.mjs';
if(process.argv.length!==2)throw new Error('No external targets accepted.');
const config=resolve('.local/gift-delivery-work/docker');mkdirSync(config,{recursive:true});
const args=['--config',config,...(process.platform==='win32'?['--host','npipe:////./pipe/dockerDesktopLinuxEngine']:[])];
const env=Object.fromEntries(Object.entries(process.env).filter(([key])=>!/^(PG|SUPABASE_|DATABASE_|DOCKER_|COMPOSE_)/i.test(key)));
const docker=(options,input)=>spawnSync('docker',[...args,...options],{env,input,encoding:'utf8',windowsHide:true,maxBuffer:8*1024*1024});
const image=docker(['image','inspect','postgres:16','--format','{{.Id}}']);assert.equal(image.status,0,'Cached image required; no downloads');
const label='gift-delivery-concurrency',created=docker(['run','--detach','--rm','--pull','never','--name','fanta-delivery-race-'+randomUUID(),'--label','com.fantaclaus.test='+label,'--network','none','--env','POSTGRES_HOST_AUTH_METHOD=trust',image.stdout.trim()]);
assert.equal(created.status,0,'Disposable PostgreSQL required');const container=created.stdout.trim();assert.match(container,/^[a-f0-9]{64}$/);
const command=['exec','-i',container,'psql','-U','postgres','-d','postgres','-XAtq','-v','ON_ERROR_STOP=1','-v','VERBOSITY=verbose'];
const sql=input=>{const r=docker(command,input);if(r.status!==0)throw new Error(r.stderr);return r.stdout.trim();};
function connection(input,hold=false){let child;const result=new Promise((resolve,reject)=>{child=spawn('docker',[...args,...command],{env,windowsHide:true,stdio:['pipe','pipe','pipe']});let out='',error='';child.stdout.on('data',v=>out+=v);child.stderr.on('data',v=>error+=v);child.on('error',reject);child.on('close',code=>resolve({code,out,error}));if(hold)child.stdin.write(input+'\n');else child.stdin.end(input);});return{child,result};}
const luca='c673253e-8eff-47da-a031-f24dfc976202',actor=body=>`begin;set local request.jwt.claim.sub='${luca}';set local role authenticated;${body};commit;`;
const request=n=>`99000000-0000-0000-0000-${String(n).padStart(12,'0')}`;
let checks=0,game;const eq=(a,b,message)=>{assert.deepEqual(a,b,message);checks++;};
const save=(rev,id,deadline)=>actor(`select fc_api.set_gift_delivery(null,${rev},'${request(id)}',${deadline===null?'null':"'"+deadline+"'"}::timestamptz)`);
async function race(left,right){
  const gate=connection(`begin;select id from fc_private.games where id='${game}'for update;`,true);
  try{
    let locked=false;for(let i=0;i<60;i++){if(Number(sql("select count(*)from pg_stat_activity where state='idle in transaction'and query like '%fc_private.games%for update%'")||0)>0){locked=true;break;}await delay(20);}assert.ok(locked);
    const one=connection(left),two=connection(right);let waiting=false;for(let i=0;i<60;i++){if(Number(sql("select count(*)from pg_stat_activity where wait_event_type='Lock'")||0)>=2){waiting=true;break;}await delay(20);}assert.ok(waiting,'independent writes wait on the game lock');
    gate.child.stdin.end('commit;\n');await gate.result;return await Promise.all([one.result,two.result]);
  }finally{if(!gate.child.stdin.destroyed)gate.child.stdin.end('rollback;\n');}
}
try{
  let ready=false;for(let i=0;i<60;i++){if(docker(['exec',container,'pg_isready','-U','postgres']).status===0){ready=true;break;}await delay(100);}assert.ok(ready);
  sql(authFixture);for(const source of await migrationSources())sql(source.sql);
  sql(`insert into fc_private.auth_bootstrap values('delivery@example.test',now()+interval '1 hour');insert into auth.users(id,email,email_confirmed_at)values('${luca}','delivery@example.test',now());${actor("select fc_api.create_profile('Luca','Fixture',null)")};call fc_private.set_edition_admin('${luca}',2026,true);`);
  game=sql("select id from fc_private.games where kind='official'");
  const r=await race(save(0,1,'2026-12-24T12:00:00Z'),save(0,2,'2026-12-25T12:00:00Z'));
  eq(r.filter(x=>x.code===0).length,1,'one simultaneous initial save wins');eq(r.filter(x=>x.error.includes('PT409')).length,1,'other device receives conflict');eq(sql(`select revision from fc_private.gift_delivery where game_id='${game}'`),'1');
  const retry=await race(save(1,3,'2026-12-26T12:00:00Z'),save(1,3,'2026-12-26T12:00:00Z'));eq(retry.every(x=>x.code===0),true,'identical simultaneous retry succeeds twice');eq(sql(`select revision from fc_private.gift_delivery where game_id='${game}'`),'2','retry applies exactly once');
  const clear=await race(save(2,4,null),save(2,5,'2026-12-27T12:00:00Z'));eq(clear.filter(x=>x.code===0).length,1);eq(clear.filter(x=>x.error.includes('PT409')).length,1);eq(sql(`select revision from fc_private.gift_delivery where game_id='${game}'`),'3');
  eq([...r,...retry,...clear].some(x=>x.error.includes('40P01')),false,'no deadlock in forced races');
  console.log(JSON.stringify({ok:true,checks,scope:'disposable PostgreSQL; independent simultaneous connections; no external access'}));
}finally{const owned=docker(['inspect','--format','{{index .Config.Labels "com.fantaclaus.test"}}',container]);if(owned.status===0&&owned.stdout.trim()===label)assert.equal(docker(['container','rm','--force',container]).status,0,'disposable database cleaned');}
