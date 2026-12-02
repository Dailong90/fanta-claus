import { readFileSync,readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { localRuntime,root } from './local-runtime.mjs';
import { resolve } from 'node:path';
if(process.argv.length!==2) throw new Error('test:local non accetta URL o argomenti. Ricostruisce soltanto fanta-claus-test.');
const runtime=localRuntime('test');
try {
  console.log('Ricostruzione esplicita dello stack usa e getta fanta-claus-test. Il collaudo personale è separato.');
  runtime.cli(['start','-x','realtime,storage-api,imgproxy,edge-runtime,logflare,vector,supavisor']);runtime.status();runtime.cli(['db','reset']);
  const sql=runtime.sql;
  // Re-run the complete migration chain with representative historical rows in place.
  sql(`set fc.local_recovery='enabled';${readFileSync(resolve(root,'supabase/rollback/identity-local.sql'),'utf8')}`);
  sql(readFileSync(resolve(root,'tests/sql/legacy-fixture.sql'),'utf8'));
  const tables=['players','teams','gift_categories','gifts','gift_assignments','package_votes','game_settings'];
  const snapshot=()=>tables.map(t=>sql(`select md5(coalesce(string_agg(row_to_json(t)::text,'' order by row_to_json(t)::text),'')) from public.${t} t;`));
  const before=snapshot();
  const migrations=readdirSync(resolve(root,'supabase/migrations')).filter(f=>f.endsWith('.sql')).sort();
  for(const f of migrations) sql(readFileSync(resolve(root,'supabase/migrations',f),'utf8'));
  assert.deepEqual(snapshot(),before,'all seven historical tables preserved');
  sql(readFileSync(resolve(root,'supabase/migrations/202611200002_quarantine_legacy.sql'),'utf8'));
  assert.deepEqual(snapshot(),before,'quarantine is repeatable');
  assert.equal(sql("select count(*) from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='fc_private' and c.relkind='r' and c.relrowsecurity and c.relforcerowsecurity"),'11');
  assert.equal(sql("select count(*) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname in ('fc_api','fc_private') and p.prosecdef and (not coalesce(p.proconfig @> array['search_path=\"\"'],false) or not exists(select 1 from pg_roles r where r.oid=p.proowner and (r.rolsuper or r.rolbypassrls)))"),'0');
  assert.equal(sql("select count(*) from pg_proc p join pg_namespace n on n.oid=p.pronamespace cross join lateral aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a where n.nspname in ('fc_api','fc_private') and a.grantee=0 and a.privilege_type='EXECUTE'"),'0');
  assert.equal(sql("select count(*) from pg_class c join pg_namespace n on n.oid=c.relnamespace cross join unnest(array['anon','authenticated','service_role']) r where n.nspname='fc_private' and c.relkind='r' and has_table_privilege(r,c.oid,'INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')"),'0');
  assert.equal(sql("select count(*) from pg_class c join pg_namespace n on n.oid=c.relnamespace cross join unnest(array['anon','authenticated','service_role']) r where n.nspname='public' and c.relkind='r' and c.relname in ('players','teams','gift_categories','gifts','gift_assignments','package_votes','game_settings') and has_table_privilege(r,c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')"),'0');
  sql(`begin;create table fc_private.acl_probe(id integer);create function fc_api.acl_probe() returns integer language sql as 'select 1';
    do $$ begin if has_table_privilege('authenticated','fc_private.acl_probe','SELECT') or has_function_privilege('anon','fc_api.acl_probe()','EXECUTE') then raise exception 'Unsafe default grants';end if;end $$;rollback;`);
  // PostgREST schema cache reload follows the transaction's NOTIFY.
  const integration=spawnSync(process.execPath,[resolve(root,'scripts/test-supabase-local.mjs')],{ env:runtime.env,stdio:'inherit',windowsHide:true });
  if(integration.status!==0) throw new Error('Integrazione Supabase reale fallita.');
  assert.deepEqual(snapshot(),before,'legacy unchanged after real Auth and simulation tests');
  console.log('Schema ricostruito da zero; catena completa con legacy, ripetibilità, SECURITY DEFINER, RLS e ACL verificati. Fixture 2025, non certificazione produzione.');
} catch(error) { console.error(error.message);process.exitCode=1; }
