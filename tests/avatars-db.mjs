import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';
const migrationDir=new URL('../supabase/migrations/',import.meta.url);
export const authFixture=`create role anon;create role authenticated;create role service_role bypassrls;
  create schema auth;grant usage on schema auth to anon,authenticated;
  create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,raw_user_meta_data jsonb default '{}',encrypted_password text,email_change text);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;`;
export async function migrationSources(){return Promise.all((await readdir(migrationDir)).filter(f=>f.endsWith('.sql')&&!f.endsWith('_secret_santa_scheduler.sql')).sort().map(async f=>({file:f,sql:await readFile(new URL(f,migrationDir),'utf8')})));}
if(process.argv[1] && new URL(import.meta.url).pathname.endsWith(process.argv[1].replaceAll('\\','/').split('/').at(-1))){
  let db=new PGlite({extensions:{pgcrypto}});let checks=0;
  const check=(a,b,label)=>{assert.deepEqual(a,b,label);checks++;};
  const scalar=async(sql,params)=>(await db.query(sql,params)).rows[0]?.value;
  const fails=async(sql,code,params)=>{await assert.rejects(db.query(sql,params),e=>e.code===code);checks++;};
  const uid=n=>`10000000-0000-0000-0000-${String(n).padStart(12,'0')}`;
  const root=()=>db.exec('reset role');
  const actor=async(n,role='authenticated')=>{await root();await db.query("select set_config('request.jwt.claim.sub',$1,false)",[n?uid(n):'']);await db.exec(`set role ${role}`);};
  const user=async n=>{await root();await db.query("insert into fc_private.auth_bootstrap values($1,now()+interval '1 hour')",[`avatar-${n}@example.test`]);await db.query('insert into auth.users(id,email,email_confirmed_at)values($1,$2,now())',[uid(n),`avatar-${n}@example.test`]);};
  try{
    await db.exec(authFixture);await db.exec(await readFile(new URL('./sql/legacy-fixture.sql',import.meta.url),'utf8'));
    const allSources=await migrationSources();const exclusive=allSources.find(source=>source.file.endsWith('_exclusive_avatars.sql'));assert.ok(exclusive);
    const sources=allSources.filter(source=>source.file<exclusive.file);
    for(const {sql} of sources)await db.exec(sql);
    await user(1);await actor(1);await db.query("select fc_api.create_profile('Existing','Account','santa')");await root();
    const original=await scalar("select jsonb_build_object('userId',user_id,'firstName',first_name,'lastName',last_name,'avatarId',avatar_id,'createdAt',created_at) as value from fc_private.profiles");
    const legacy=async()=>{await root();const result={};for(const table of ['players','teams','gift_categories','gifts','gift_assignments','package_votes','game_settings'])result[table]=await scalar(`select coalesce(jsonb_agg(to_jsonb(t) order by to_jsonb(t)::text),'[]'::jsonb) as value from public.${table} t`);return result;};
    const beforeLegacy=await legacy();
    // A collision during migration must leave the entire old schema/data intact.
    await user(2);await actor(2);await db.query("select fc_api.create_profile('Duplicate','Fixture','santa')");await root();
    await assert.rejects(db.exec(exclusive.sql),e=>e.code==='23505');checks++;await db.exec('rollback');
    check(await scalar("select to_regclass('fc_private.avatars')::text as value"),null,'failed migration leaves no partial schema');
    await db.query('delete from fc_private.profiles where user_id=$1',[uid(2)]);
    await db.exec(exclusive.sql);
    for (const {sql} of allSources.filter(source=>source.file>exclusive.file)) await db.exec(sql);
    check(await scalar("select jsonb_build_object('userId',user_id,'firstName',first_name,'lastName',last_name,'avatarId',avatar_id,'createdAt',created_at) as value from fc_private.profiles"),original,'existing profile values preserved');
    await actor(2);check((await scalar('select fc_api.available_avatars() as value')).includes('009'),false,'legacy alias reserves PNG');
    check((await scalar("select fc_api.create_profile('B','Fixture','004') as value")).profile.avatarId,'004','manual registration');
    await user(3);await actor(3);check((await scalar("select fc_api.create_profile('C','Fixture',null) as value")).profile.avatarId,'001','first numerical slot');
    await user(4);await actor(4);await fails("select fc_api.create_profile('D','Fixture','004')",'PAV01');
    check((await scalar('select fc_api.my_account() as value')).profile,null,'conflict does not create profile');
    check((await scalar("select fc_api.create_profile('D','Fixture',null) as value")).profile.avatarId,'002','next automatic slot');
    await actor(1);check((await scalar('select fc_api.available_avatars() as value')).includes('009'),true,'own slot remains selectable');
    await fails("select fc_api.set_avatar('004')",'PAV01');check((await scalar('select fc_api.my_account() as value')).profile.avatarId,'santa','failed change preserves original');
    check((await scalar("select fc_api.set_avatar('005') as value")).profile.avatarId,'005','successful atomic change');
    await db.query("select fc_api.set_avatar('005')");check((await scalar('select fc_api.available_avatars() as value')).includes('009'),true,'old avatar released');
    await actor(2);check((await scalar('select fc_api.my_account() as value')).profile.avatarId,'004','cannot change B');
    await fails("update fc_private.profiles set avatar_id='006'",'42501');await fails("select fc_api.set_avatar('../../bad.png')",'23514');
    await actor(null,'anon');await fails('select fc_api.available_avatars()','42501');await fails("select fc_api.set_avatar('006')",'42501');
    await actor(null);await fails('select fc_api.available_avatars()','42501');
    await root();await db.query('call fc_private.set_edition_admin($1,2026,true)',[uid(1)]);await actor(1);await fails("update fc_private.profiles set avatar_id='006' where user_id=$1",'42501',[uid(2)]);
    // Fill the complete catalog. Profile and Auth are separate, so existing logins remain usable.
    for(let n=5;n<=51;n++){await user(n);await actor(n);if(n<=50)await db.query("select fc_api.create_profile('Fill','Fixture',null)");}
    await actor(51);check(await scalar('select fc_api.available_avatars() as value'),[],'exhaustion exposed explicitly');
    await fails("select fc_api.create_profile('Full','Fixture',null)",'PAV02');await fails("select fc_api.create_profile('Full','Fixture','001')",'PAV01');
    check((await scalar('select fc_api.my_account() as value')).profile,null,'full catalog leaves no partial profile');
    await actor(1);check(await scalar('select fc_api.available_avatars() as value'),['005'],'current avatar remains available even when full');
    await db.query("select fc_api.set_avatar('005')");await fails("select fc_api.set_avatar('001')",'PAV01');
    await root();check(await scalar('select count(distinct avatar_key)::int as value from fc_private.profiles'),50,'50 unique profiles');
    for(const role of ['anon','authenticated','service_role']){
      check(await scalar("select has_table_privilege($1,'fc_private.avatars','SELECT,INSERT,UPDATE,DELETE') as value",[role]),false,'no direct catalog grants');
    }
    check(await legacy(),beforeLegacy,'every historical 2025 fixture row preserved');
    const backup=await db.dumpDataDir();await db.close();db=new PGlite({loadDataDir:backup,extensions:{pgcrypto}});
    await actor(1);check((await scalar('select fc_api.my_account() as value')).profile.avatarId,'005','persistence after database reload and new identity context');
    console.log(`Avatar PostgreSQL/PGlite: ${checks} checks passed. Multi-connection races are covered separately.`);
  }finally{await db.close();}
}
