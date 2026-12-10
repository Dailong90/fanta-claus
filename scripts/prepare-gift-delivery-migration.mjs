import {readFileSync,writeFileSync,mkdirSync}from 'node:fs';
import {resolve}from 'node:path';
import {createHash}from 'node:crypto';
const work=resolve('.local/gift-delivery-work');mkdirSync(work,{recursive:true});
const source=readFileSync('supabase/migrations/20261210131912_secret_gift_delivery_deadline.sql','utf8');
const body=source.replace(/\nbegin;\n/,'\n').replace(/\ncommit;\s*$/,'\n');
const query=`begin isolation level repeatable read;
set local lock_timeout='5s';set local statement_timeout='45s';
create temp table _fc_delivery_preservation(table_name text primary key,row_count bigint,digest text)on commit drop;
do $$declare t record;n bigint;h text;begin
  if to_regclass('fc_private.gift_delivery')is not null then raise exception 'Delivery capability already installed';end if;
  for t in select schemaname,tablename from pg_tables where schemaname='fc_private' or(schemaname='public'and tablename in('players','teams','gifts','gift_categories','gift_assignments','package_votes','game_settings'))or(schemaname='auth'and tablename in('users','identities','sessions','refresh_tokens','one_time_tokens'))order by schemaname,tablename loop
    execute format('select count(*),md5(coalesce(string_agg(md5(to_jsonb(r)::text),'''' order by md5(to_jsonb(r)::text)),''''))from %I.%I r',t.schemaname,t.tablename)into n,h;
    insert into _fc_delivery_preservation values(format('%I.%I',t.schemaname,t.tablename),n,h);
  end loop;
end $$;
${body}
do $$declare t record;n bigint;h text;r text;f text;begin
  for t in select *from _fc_delivery_preservation loop
    execute format('select count(*),md5(coalesce(string_agg(md5(to_jsonb(r)::text),'''' order by md5(to_jsonb(r)::text)),''''))from %s r',t.table_name::regclass)into n,h;
    if n<>t.row_count or h<>t.digest then raise exception 'Existing rows changed in %',t.table_name;end if;
  end loop;
  if not exists(select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='fc_private'and c.relname='gift_delivery'and c.relrowsecurity and c.relforcerowsecurity)then raise exception 'Missing forced RLS';end if;
  foreach r in array array['anon','authenticated','service_role']loop
    if has_table_privilege(r,'fc_private.gift_delivery','SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')then raise exception 'Unexpected table grant';end if;
  end loop;
  foreach f in array array['fc_api.gift_delivery_status(uuid)','fc_api.set_gift_delivery(uuid,integer,uuid,timestamptz)']loop
    if not has_function_privilege('authenticated',f,'execute')or has_function_privilege('anon',f,'execute')or has_function_privilege('service_role',f,'execute')then raise exception 'Unexpected RPC execution grant';end if;
  end loop;
  if exists(select 1 from fc_private.gift_delivery)then raise exception 'Deadline data must not be seeded';end if;
end $$;
select jsonb_build_object('preservedTables',count(*),'dataUnchanged',true,'deadlineRows',0)as migration_verification from _fc_delivery_preservation;
commit;`;
writeFileSync(resolve(work,'cloud-migration.sql'),query);writeFileSync(resolve(work,'migration-hashes.json'),JSON.stringify({sha256:createHash('sha256').update(query).digest('hex'),sourceSha256:createHash('sha256').update(source).digest('hex')},null,2));
console.log(JSON.stringify({queryBytes:Buffer.byteLength(query),sourceSha256:createHash('sha256').update(source).digest('hex')}));
