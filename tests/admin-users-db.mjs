import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';
import { authFixture, migrationSources } from './avatars-db.mjs';
const db = new PGlite({ extensions: { pgcrypto } }); let checks = 0;
const id = n => `81000000-0000-0000-0000-${String(n).padStart(12,'0')}`;
const scalar = async (sql, params) => (await db.query(sql, params)).rows[0]?.value;
const eq = (a,b,label) => { assert.deepEqual(a,b,label); checks++; };
const fails = async (sql,code,params) => { await assert.rejects(db.query(sql,params),e=>e.code===code); checks++; };
const root = () => db.exec('reset role');
async function actor(n = 0, role = n ? 'authenticated' : 'anon') { await root(); await db.query("select set_config('request.jwt.claim.sub',$1,false)",[n?id(n):'']); await db.exec(`set role ${role}`); }
async function user(n, complete = true, confirmed = true) {
  await root(); const email = `admin-users-${n}@example.test`;
  await db.query("insert into fc_private.auth_bootstrap values($1,clock_timestamp()+interval '1 hour')",[email]);
  await db.query('insert into auth.users(id,email,email_confirmed_at)values($1,$2,$3)',[id(n),email,confirmed?'2026-12-01T10:00:00Z':null]);
  if (complete) { await actor(n); await db.query("select fc_api.create_profile($1,'Fixture',null)",['User '+n]); }
}
const setGames = (n, desired, expected) => db.query('select fc_api.admin_set_user_games($1,$2,$3)',[id(n),desired,expected]);
const directory = () => scalar("select fc_api.admin_users('',1) as value");
try {
  await db.exec(authFixture);
  await db.exec(`alter table auth.users add created_at timestamptz default now(),add last_sign_in_at timestamptz,add updated_at timestamptz,
    add recovery_token text,add recovery_sent_at timestamptz,add reauthentication_token text,add reauthentication_sent_at timestamptz;
    create table auth.sessions(id uuid primary key default gen_random_uuid(),user_id uuid references auth.users(id) on delete cascade);
    create table auth.refresh_tokens(user_id text);
    create table auth.one_time_tokens(user_id uuid references auth.users(id) on delete cascade,token_type text);`);
  for (const {file,sql} of await migrationSources()) await db.exec(process.argv.includes('--release-bundle') && file.endsWith('_admin_users.sql')
    ? await readFile(new URL('../.local/admin-users-release/cloud-migration.sql',import.meta.url),'utf8') : sql);
  for (let n=1;n<=4;n++) await user(n);
  await user(5,false,false); await user(6,false); await user(7); await user(8);
  await root(); await db.query('call fc_private.set_edition_admin($1,2026,true)',[id(1)]);
  await actor(1);
  const sim = await scalar("select fc_api.create_simulation('Admin test') as value");
  const official = (await directory()).games.find(g=>g.kind==='official').id;
  eq((await directory()).total,8,'all Auth accounts, including incomplete/unverified');
  eq((await scalar("select fc_api.admin_users('ADMIN-USERS-5',1) as value")).users[0].emailConfirmed,false,'case insensitive search');
  eq((await directory()).users.find(u=>u.id===id(1)).deletionBlock,'self','protect own account');
  await setGames(2,[sim.id,official],[]);
  let list = await directory();
  eq(list.users.find(u=>u.id===id(2)).gameIds.sort(),[sim.id,official].sort(),'admin enrolls in closed/inactive games');
  eq(/receiver|recipient|giver|password|token/i.test(JSON.stringify(list)),false,'no secrets in admin data');
  await setGames(2,[sim.id,official],[sim.id,official]);
  await fails('select fc_api.admin_set_user_games($1,$2,$3)','PT409',[id(2),[],[]]);
  await fails('select fc_api.admin_set_user_games($1,$2,$3)','22023',[id(2),[sim.id,sim.id],[sim.id,official]]);
  await fails('select fc_api.admin_set_user_games($1,$2,$3)','22023',[id(3),[id(99)],[]]);
  for (const n of [5,6]) await fails('select fc_api.admin_set_user_games($1,$2,$3)','PUM02',[id(n),[sim.id],[]]);
  await setGames(3,[sim.id],[]); await setGames(2,[sim.id],[sim.id,official]);
  // Two real accounts have a proper draw; no recipient is read by this test.
  await root(); await db.query('select fc_private.execute_secret_draw($1)',[sim.id]); await actor(1);
  eq((await directory()).games.find(g=>g.id===sim.id).locked,true,'draw protection visible');
  await fails('select fc_api.admin_set_user_games($1,$2,$3)','PUM01',[id(2),[],[sim.id]]);
  await fails('select fc_api.admin_set_user_games($1,$2,$3)','PUM01',[id(4),[sim.id],[]]);
  await setGames(2,[sim.id,official],[sim.id]);
  await fails('select fc_api.admin_delete_user($1,$2)','PUM03',[id(2),'admin-users-2@example.test']);
  // An unrelated game stays editable for somebody who is in a protected game.
  eq((await directory()).users.find(u=>u.id===id(2)).gameIds.length,2,'unchanged locked membership coexists with editable games');
  await root(); await db.query('update fc_private.secret_state set drawn_at=null where game_id=$1',[sim.id]); await actor(1);
  await fails('select fc_api.admin_set_user_games($1,$2,$3)','PUM01',[id(2),[],[sim.id,official]]);
  // Frozen after cancellation as well; check statement rollback across several games.
  eq((await directory()).users.find(u=>u.id===id(2)).gameIds.length,2,'failed bulk change is atomic');
  await fails('select fc_api.admin_delete_user($1,$2)','PUM03',[id(1),'admin-users-1@example.test']);
  const secret=randomBytes(24).toString('base64url');
  await root(); await db.query('insert into auth.sessions(user_id) values($1)',[id(4)]); await db.query('insert into auth.refresh_tokens values($1)',[id(4)]);
  await db.query("insert into auth.one_time_tokens values($1,'recovery_token')",[id(4)]); await actor(1);
  await db.query('select fc_api.admin_set_user_password($1,$2)',[id(4),secret]);
  await root(); eq(await scalar('select encrypted_password=extensions.crypt($2,encrypted_password) as value from auth.users where id=$1',[id(4),secret]),true,'bcrypt password accepted');
  eq(await scalar('select count(*)::int as value from auth.sessions'),0,'sessions revoked');
  eq(await scalar('select count(*)::int as value from auth.refresh_tokens'),0,'refresh tokens revoked');
  eq(await scalar('select count(*)::int as value from auth.one_time_tokens'),0,'old recovery tokens revoked');
  await actor(1); await fails('select fc_api.admin_set_user_password($1,$2)','22023',[id(4),'short']);
  await fails('select fc_api.admin_set_user_password($1,$2)','22023',[id(4),'é'.repeat(37)]);
  await fails('select fc_api.admin_set_user_password($1,$2)','PT404',[id(99),secret]);
  await setGames(4,[official],[]);
  await fails('select fc_api.admin_delete_user($1,$2)','22023',[id(4),'wrong@example.test']);
  await db.query('select fc_api.admin_delete_user($1,$2)',[id(4),'admin-users-4@example.test']);
  await db.query('select fc_api.admin_delete_user($1,$2)',[id(4),'admin-users-4@example.test']);
  await root(); eq(await scalar('select count(*)::int as value from auth.users where id=$1',[id(4)]),0,'auth deleted, retry safe');
  eq(await scalar('select count(*)::int as value from fc_private.profiles where user_id=$1',[id(4)]),0,'profile removed, avatar released');
  eq(await scalar('select count(*)::int as value from fc_private.participations where user_id=$1',[id(4)]),0,'membership deleted');
  await actor(1); await setGames(7,[official],[]);
  await root(); await db.query("insert into fc_private.secret_commands(game_id,request_id,actor_id,command) values($1,gen_random_uuid(),$2,'{}')",[official,id(7)]); await actor(1);
  await fails('select fc_api.admin_delete_user($1,$2)','PUM03',[id(7),'admin-users-7@example.test']);
  // Positive/negative identities, including direct authenticated RPC bypasses.
  for(const n of [0,2,3,5]) {
    await actor(n);
    await fails("select fc_api.admin_users('',1)",'42501');
    await fails('select fc_api.admin_set_user_password($1,$2)','42501',[id(8),secret]);
    await fails('select fc_api.admin_delete_user($1,$2)','42501',[id(8),'admin-users-8@example.test']);
    await fails('select fc_api.admin_set_user_games($1,$2,$3)','42501',[id(8),[official],[]]);
  }
  await actor(1); await root(); await db.query('call fc_private.set_edition_admin($1,2026,false)',[id(1)]); await actor(1);
  await fails("select fc_api.admin_users('',1)",'42501');
  await root(); await db.query('call fc_private.set_edition_admin($1,2026,true)',[id(1)]);
  await db.query('call fc_private.set_edition_admin($1,2026,true)',[id(8)]); await actor(1);
  eq((await directory()).users.find(u=>u.id===id(8)).deletionBlock,'admin','another administrator is protected');
  await fails('select fc_api.admin_delete_user($1,$2)','PUM03',[id(8),'admin-users-8@example.test']);
  for(let n=9;n<=30;n++) await user(n,false,false);
  await actor(1); eq((await directory()).users.length,25,'first page bounded');
  const second=await scalar("select fc_api.admin_users('',2) as value");eq(second.users.length,4,'second page includes every remaining account');eq(second.total,29,'accurate total across pages');
  eq((await scalar("select fc_api.admin_users('%',1) as value")).total,0,'search is literal rather than SQL wildcards');
  await root();
  for(const role of ['anon','authenticated','service_role']) for(const table of ['auth.users','fc_private.secret_assignments','fc_private.simulation_accounts']) {
    eq(await scalar('select has_table_privilege($1,$2,\'INSERT,UPDATE,DELETE\') as value',[role,table]),false,'no direct mutation grant');
  }
  console.log(JSON.stringify({ok:true,checks,scope:'isolated PostgreSQL, no remote access'}));
} finally { await db.close(); }
