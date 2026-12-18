// Disposable, network-isolated PostgreSQL. All publication and correction operations roll back.
import {spawn,spawnSync} from 'node:child_process';
import {readFile,readdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {authFixture,migrationSources} from './avatars-db.mjs';

const name=`fanta-claus-score-race-${process.pid}`,label='fanta-official-publication-concurrency';
const base=['--config',resolve('.local/fanta-work/docker'),...(process.platform==='win32'?['--host','npipe:////./pipe/dockerDesktopLinuxEngine']:[])];
const docker=(args,input)=>spawnSync('docker',[...base,...args],{input,encoding:'utf8',windowsHide:true,timeout:30000,maxBuffer:1024*1024});
const cmd=['exec','-i',name,'psql','-U','postgres','-d','postgres','-XAtq','-v','ON_ERROR_STOP=1'];
const sql=input=>docker(cmd,input);
function requireOk(result,stage){if(result.status!==0)throw new Error(`${stage}: ${result.stderr||result.error||'failed'}`);}
const admin='a1000000-0000-0000-0000-000000009901',owner='c673253e-8eff-47da-a031-f24dfc976202';
const file=async suffix=>{const files=(await readdir(new URL('../supabase/migrations/',import.meta.url))).filter(x=>x.endsWith(suffix));if(files.length!==1)throw new Error(`Missing migration ${suffix}`);return readFile(new URL(`../supabase/migrations/${files[0]}`,import.meta.url),'utf8');};
let created=false,holder;
try{
  const image=docker(['image','inspect','postgres:16','--format','{{.Id}}']);requireOk(image,'Cached PostgreSQL image required');
  const create=docker(['run','--detach','--rm','--pull','never','--name',name,'--label',`com.fantaclaus.test=${label}`,'--network','none','--env','POSTGRES_HOST_AUTH_METHOD=trust',image.stdout.trim()]);requireOk(create,'Create isolated container');created=true;
  let ready=false;for(let i=0;i<80;i++){if(docker(['exec',name,'pg_isready','-U','postgres']).status===0){ready=true;break;}await new Promise(r=>setTimeout(r,100));}
  if(!ready)throw new Error('Temporary PostgreSQL did not start');
  requireOk(sql(`${authFixture}\nalter table auth.users add column is_anonymous boolean not null default false;`),'Install test auth');
  requireOk(sql(await readFile(new URL('./sql/legacy-fixture.sql',import.meta.url),'utf8')),'Install test schema');
  for(const source of await migrationSources())if(source.file<'20261214225212_fanta_official_teams.sql')requireOk(sql(source.sql),`Prepare ${source.file}`);
  requireOk(spawnSync(process.execPath,['tests/official-gift-score-db.mjs',name],{encoding:'utf8',windowsHide:true,timeout:30000,maxBuffer:1024*1024}),'Prepare fixture');
  for(const suffix of ['_official_secret_santa_admin_reveal.sql','_official_mvp.sql','_official_results_preview.sql','_official_results_publication.sql'])requireOk(sql(await file(suffix)),`Install ${suffix}`);
  requireOk(sql(`insert into fc_private.auth_bootstrap values ('race-owner@example.test',now()+interval '1 hour');
insert into auth.users(id,email,email_confirmed_at) values ('${owner}','race-owner@example.test',now());
select set_config('request.jwt.claim.sub','${owner}',false);set role authenticated;select fc_api.create_profile('Race','Owner',null);reset role;
call fc_private.set_edition_admin('${owner}',2026,true);
set role authenticated;select fc_api.fanta_official_score_calculate();reset role;`),'Prepare private snapshot');
  const holderSql=`set application_name='fanta_publish_race_holder';begin;
select set_config('request.jwt.claim.sub','${admin}',true);set local role authenticated;
select fc_api.fanta_official_gift_save('a1000000-0000-0000-0000-000000009902','delivered','culture','race temporary',array[]::text[],array[]::text[],1);
select pg_sleep(5);rollback;`;
  holder=spawn('docker',[...base,...cmd],{windowsHide:true,stdio:['pipe','ignore','pipe']});
  let holderError='';holder.stderr.on('data',data=>{holderError+=data.toString();});
  const holderDone=new Promise((resolvePromise,reject)=>{holder.on('error',reject);holder.on('close',code=>code===0?resolvePromise():reject(new Error(`Correction transaction failed: ${holderError}`)));});
  holder.stdin.end(holderSql);
  ready=false;for(let i=0;i<30;i++){
    const check=sql("select exists(select 1 from pg_stat_activity where application_name='fanta_publish_race_holder' and wait_event='PgSleep');");requireOk(check,'Wait for correction lock');
    if(check.stdout.trim()==='t'){ready=true;break;}await new Promise(r=>setTimeout(r,100));
  }
  if(!ready){await holderDone;throw new Error('Correction did not acquire its lock');}
  const started=Date.now();const published=sql(`begin;select set_config('request.jwt.claim.sub','${owner}',true);set local role authenticated;
select fc_api.fanta_official_results_publish();reset role;
do $$ begin
  if exists(select 1 from fc_private.fanta_official_gifts where notes='race temporary') then raise exception 'Rolled-back gift change visible';end if;
  if not exists(select 1 from fc_private.fanta_official_publications p join fc_private.fanta_official_config c on c.id=p.fanta_id
    where jsonb_array_length(p.results->'participants')=8 and jsonb_array_length(p.secret_santas)=8
      and (select source_fingerprint from fc_private.fanta_official_score_snapshots where fanta_id=c.id)=fc_private.fanta_official_score_fingerprint(c.id))
    then raise exception 'Mixed versions of registry data';end if;
end $$;select 'Concurrent publication check passed';rollback;`);
  const elapsed=Date.now()-started;requireOk(published,'Concurrent publication');
  if(!published.stdout.includes('Concurrent publication check passed')||elapsed<1000)throw new Error('Publication did not wait for the registry lock');
  await holderDone;console.log('Concurrent correction and publication passed; both transactions rolled back.');
}finally{
  if(holder&&holder.exitCode===null)holder.kill();
  if(created){const check=docker(['inspect','--format','{{index .Config.Labels "com.fantaclaus.test"}}',name]);
    if(check.status===0&&check.stdout.trim()===label)requireOk(docker(['container','rm','--force',name]),'Remove isolated container');}
}
