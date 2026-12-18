// Disposable, network-isolated local PostgreSQL; both concurrent operations roll back.
import {spawn,spawnSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {authFixture,migrationSources} from './avatars-db.mjs';

const name=`fanta-claus-score-race-${process.pid}`,label='fanta-official-score-concurrency';
const base=['--config',resolve('.local/fanta-work/docker'),...(process.platform==='win32'?['--host','npipe:////./pipe/dockerDesktopLinuxEngine']:[])];
const docker=(args,input)=>spawnSync('docker',[...base,...args],{input,encoding:'utf8',windowsHide:true,timeout:30000,maxBuffer:1024*1024});
const cmd=['exec','-i',name,'psql','-U','postgres','-d','postgres','-XAtq','-v','ON_ERROR_STOP=1'];
const sql=input=>docker(cmd,input);
function requireOk(result,stage){if(result.status!==0)throw new Error(`${stage}: ${result.stderr||result.error||'failed'}`);}
const admin='a1000000-0000-0000-0000-000000009901';
let created=false,holder;
try {
  const image=docker(['image','inspect','postgres:16','--format','{{.Id}}']);requireOk(image,'Cached PostgreSQL image required');
  const create=docker(['run','--detach','--rm','--pull','never','--name',name,'--label',`com.fantaclaus.test=${label}`,'--network','none','--env','POSTGRES_HOST_AUTH_METHOD=trust',image.stdout.trim()]);requireOk(create,'Create isolated container');created=true;
  let ready=false;for(let i=0;i<80;i++){if(docker(['exec',name,'pg_isready','-U','postgres']).status===0){ready=true;break;}Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,100);}
  if(!ready)throw new Error('Temporary PostgreSQL did not start');
  requireOk(sql(authFixture),'Install test auth');
  requireOk(sql(await readFile(new URL('./sql/legacy-fixture.sql',import.meta.url),'utf8')),'Install test legacy schema');
  for(const source of await migrationSources())if(source.file<'20261214225212_fanta_official_teams.sql')requireOk(sql(source.sql),`Prepare ${source.file}`);
  const seed=spawnSync(process.execPath,['tests/official-gift-score-db.mjs',name],{encoding:'utf8',windowsHide:true,timeout:30000,maxBuffer:1024*1024});requireOk(seed,'Prepare fixture');
  const holderSql=`set application_name='fanta_score_race_holder';begin;
select set_config('request.jwt.claim.sub','${admin}',true);set local role authenticated;
select fc_api.fanta_official_gift_save('a1000000-0000-0000-0000-000000009902','delivered','culture','race temporary',array[]::text[],array[]::text[],1);
select pg_sleep(5);rollback;`;
  holder=spawn('docker',[...base,...cmd],{windowsHide:true,stdio:['pipe','ignore','pipe']});
  let holderError='';holder.stderr.on('data',data=>{holderError+=data.toString();});
  const holderDone=new Promise((resolvePromise,reject)=>{holder.on('error',reject);holder.on('close',code=>code===0?resolvePromise():reject(new Error(`Correction transaction failed: ${holderError}`)));});
  holder.stdin.end(holderSql);
  ready=false;for(let i=0;i<30;i++){
    const check=sql("select exists(select 1 from pg_stat_activity where application_name='fanta_score_race_holder' and wait_event='PgSleep');");requireOk(check,'Wait for correction lock');
    if(check.stdout.trim()==='t'){ready=true;break;}await new Promise(resolvePromise=>setTimeout(resolvePromise,100));
  }
  if(!ready){await holderDone;throw new Error('Correction did not acquire its lock');}
  const scoreSql=`begin;select set_config('request.jwt.claim.sub','${admin}',true);set local role authenticated;
select fc_api.fanta_official_score_calculate();reset role;
do $$ declare snapshot jsonb; game uuid; actual numeric; begin
  select results into snapshot from fc_private.fanta_official_score_snapshots;
  select source_game_id into game from fc_private.fanta_official_config where edition_id=2026;
  select (x->>'giftPoints')::numeric into actual from jsonb_array_elements(snapshot->'participants') x where x->>'id'='${admin}';
  if actual is distinct from fc_private.fanta_official_gift_points(game,'${admin}') then raise exception 'Mixed versions of registry data';end if;
  if exists(select 1 from fc_private.fanta_official_gifts where notes='race temporary') then raise exception 'Rolled-back gift change visible';end if;
end $$;select 'Concurrent correction check passed';rollback;`;
  const started=Date.now();const score=sql(scoreSql);const elapsed=Date.now()-started;requireOk(score,'Concurrent calculation');
  if(!score.stdout.includes('Concurrent correction check passed')||elapsed<1000)throw new Error('Calculation did not wait for the registry lock');
  await holderDone;
  console.log('Concurrent correction and calculation checks passed; both transactions rolled back.');
} finally {
  if(holder && holder.exitCode===null)holder.kill();
  if(created){const check=docker(['inspect','--format','{{index .Config.Labels "com.fantaclaus.test"}}',name]);
    if(check.status===0&&check.stdout.trim()===label)requireOk(docker(['container','rm','--force',name]),'Remove isolated container');
  }
}
