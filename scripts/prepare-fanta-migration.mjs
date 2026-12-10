import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
const work=resolve('.local/fanta-work');mkdirSync(work,{recursive:true});
const source=readFileSync('supabase/migrations/20261209113658_fanta_private_simulations.sql','utf8');
const body=source.replace(/\nbegin;\n/,'\n').replace(/\ncommit;\s*$/,'\n');
const query=`begin isolation level repeatable read;
set local lock_timeout='5s';set local statement_timeout='45s';
create temp table _fc_fanta_preservation(table_name text primary key,row_count bigint,digest text)on commit drop;
do $$declare t record;n bigint;h text;begin
  if to_regclass('fc_private.fanta_config')is not null then raise exception 'Fanta capability already installed';end if;
  for t in select schemaname,tablename from pg_tables where schemaname='fc_private' or(schemaname='public'and tablename in('players','teams','gifts','gift_categories','gift_assignments','package_votes','game_settings'))or(schemaname='auth'and tablename in('users','identities','sessions','refresh_tokens','one_time_tokens'))order by schemaname,tablename loop
    execute format('select count(*),md5(coalesce(string_agg(md5(to_jsonb(r)::text),'''' order by md5(to_jsonb(r)::text)),''''))from %I.%I r',t.schemaname,t.tablename)into n,h;
    insert into _fc_fanta_preservation values(format('%I.%I',t.schemaname,t.tablename),n,h);
  end loop;
end $$;
${body}
do $$declare t record;n bigint;h text;r text;f text;begin
  for t in select *from _fc_fanta_preservation loop
    execute format('select count(*),md5(coalesce(string_agg(md5(to_jsonb(r)::text),'''' order by md5(to_jsonb(r)::text)),''''))from %s r',t.table_name::regclass)into n,h;
    if n<>t.row_count or h<>t.digest then raise exception 'Existing rows changed in %',t.table_name;end if;
  end loop;
  if(select count(*)from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='fc_private'and c.relkind='r'and c.relname like 'fanta_%'and c.relrowsecurity and c.relforcerowsecurity)<>8 then raise exception 'Expected eight private protected tables';end if;
  foreach r in array array['anon','authenticated','service_role']loop
    for t in select c.oid from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='fc_private'and c.relkind='r'and c.relname like 'fanta_%'loop
      if has_table_privilege(r,t.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')then raise exception 'Unexpected table grant';end if;
    end loop;
  end loop;
  foreach f in array array['fc_api.fanta_list()','fc_api.fanta_create(text)','fc_api.fanta_detail(uuid)','fc_api.fanta_command(uuid,integer,text,jsonb)','fc_api.fanta_delete(uuid,integer,text)']loop
    if not has_function_privilege('authenticated',f,'execute')or has_function_privilege('anon',f,'execute')or has_function_privilege('service_role',f,'execute')then raise exception 'Unexpected RPC execution grant';end if;
  end loop;
end $$;
select jsonb_build_object('preservedTables',count(*),'dataUnchanged',true)as migration_verification from _fc_fanta_preservation;
commit;`;
writeFileSync(resolve(work,'cloud-migration.sql'),query);
writeFileSync(resolve(work,'migration-hashes.json'),JSON.stringify({sha256:createHash('sha256').update(query).digest('hex'),functions:[...source.matchAll(/create function ([^(]+)\([\s\S]*?as \$\$([\s\S]*?)\$\$;/g)].map(m=>({name:m[1],hash:createHash('md5').update(m[2].replaceAll('\r','').trim()).digest('hex')}))},null,2));
console.log(JSON.stringify({queryBytes:Buffer.byteLength(query),sourceSha256:createHash('sha256').update(source).digest('hex')}));
