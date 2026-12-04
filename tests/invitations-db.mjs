import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';
import { authFixture, migrationSources } from './avatars-db.mjs';

const db = new PGlite({ extensions: { pgcrypto } }); let checks = 0;
const id = n => `70000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const value = async (sql, params) => (await db.query(sql, params)).rows[0]?.value;
const eq = (actual, expected, label) => { assert.deepEqual(actual, expected, label); checks++; };
const fails = async (sql, code, params) => { await assert.rejects(db.query(sql, params), e => e.code === code); checks++; };
const root = () => db.exec('reset role');
async function actor(n = 0) { await root(); await db.query("select set_config('request.jwt.claim.sub',$1,false)", [n ? id(n) : '']); await db.exec(`set role ${n ? 'authenticated' : 'anon'}`); }
async function existing(n) {
  await root(); await db.query("insert into fc_private.auth_bootstrap values($1,clock_timestamp()+interval '1 hour')", [`invitation-${n}@example.test`]);
  await db.query('insert into auth.users(id,email,email_confirmed_at)values($1,$2,clock_timestamp())', [id(n), `invitation-${n}@example.test`]);
  await actor(n); await db.query("select fc_api.create_profile($1,'Fixture',null)", [`Participant ${n}`]);
}
async function createShared(name) {
  await actor(1);
  let sim = await value('select fc_api.create_personal_simulation($1) as value', [name]);
  sim = await value("select fc_api.configure_simulation($1,$2,$3,true,clock_timestamp()+interval '1 hour',null) as value", [sim.id, sim.revision, name]);
  return value('select fc_api.create_simulation_invitation($1,$2) as value', [sim.id, sim.revision]);
}
try {
  await db.exec(authFixture); await db.exec(await readFile(new URL('./sql/legacy-fixture.sql', import.meta.url), 'utf8'));
  const sources = await migrationSources(); const current = sources.find(s => s.file.endsWith('_shared_simulation_invitations.sql')); assert.ok(current);
  for (const { sql } of sources.filter(s => s.file < current.file)) await db.exec(sql);
  for (let n = 1; n <= 5; n++) await existing(n);
  await root(); await db.query('call fc_private.set_edition_admin($1,2026,true)', [id(1)]);
  await actor(1); const old = await value("select fc_api.create_personal_simulation('Previous trial') as value");
  await root();
  const before = await value("select jsonb_agg(to_jsonb(a) order by game_id) as value from fc_private.simulation_accounts a");
  await db.exec(current.sql);
  for (const { sql } of sources.filter(s => s.file > current.file)) await db.exec(sql);
  eq(await value("select jsonb_agg(to_jsonb(a) order by game_id) as value from fc_private.simulation_accounts a"), before, 'previous trial membership unchanged');
  eq(await value('select fc_api.edition_status() as value'), { editionId: 2026, active: false, registrationsOpen: false, closesAt: null }, 'official remains closed');
  const sim = await createShared('Shared colleagues'); const token = sim.invitationToken;
  eq(/^[0-9a-f]{64}$/.test(token), true, 'random 256 bit invitation');
  await actor(); const preview = await value('select fc_api.simulation_invitation($1) as value', [token]);
  eq(Object.keys(preview).sort(), ['id','name','participating','registrationsOpen'], 'anonymous preview excludes identities and roster');
  eq(await value('select fc_api.simulation_invitation($1) as value', ['0'.repeat(64)]), null, 'invalid invitation');
  await fails('select * from fc_private.simulation_invitations', '42501');
  await fails('select fc_api.join_simulation_invitation($1)', '42501', [token]);
  for (let n = 2; n <= 5; n++) {
    await actor(n); await db.query('select fc_api.join_simulation_invitation($1)', [token]);
    await fails('select fc_api.create_simulation_invitation($1,0)', '42501', [sim.id]);
  }
  await root(); eq(await value('select count(*)::int as value from fc_private.simulation_accounts where game_id=$1', [sim.id]), 5, 'five real participants');
  const revision = await value('select revision as value from fc_private.simulations where game_id=$1', [sim.id]);
  await actor(2); await db.query('select fc_api.join_simulation_invitation($1)', [token]);
  await root(); eq(await value('select revision as value from fc_private.simulations where game_id=$1', [sim.id]), revision, 'join retries are idempotent');
  await db.query('insert into auth.users(id,email,raw_user_meta_data)values($1,$2,$3)', [id(6), 'new-invitation@example.test', { fc_simulation_invite: token, is_admin: true }]);
  eq(await value("select raw_user_meta_data ? 'fc_simulation_invite' as value from auth.users where id=$1", [id(6)]), false, 'invitation removed before metadata/JWT persistence');
  eq(await value('select count(*)::int as value from fc_private.simulation_accounts where user_id=$1', [id(6)]), 0, 'signup is separate from membership');
  await actor(6); await fails('select fc_api.my_pending_simulation_invitation()', '42501');
  await root(); await db.query('update auth.users set email_confirmed_at=clock_timestamp() where id=$1', [id(6)]);
  await actor(6); eq(await value('select fc_api.my_pending_simulation_invitation() as value'), token, 'signup intent survives another browser');
  eq((await value('select fc_api.my_account() as value')).isAdmin, false, 'untrusted metadata cannot grant admin');
  await fails('select fc_api.join_simulation_invitation($1)', '23503', [token]);
  await db.query("select fc_api.create_profile('New','Fixture',null)");
  await fails('select fc_api.my_shared_game($1)', '42501', [sim.id]);
  await root(); await db.query('update fc_private.game_config set registration_closes_at=clock_timestamp() where game_id=$1', [sim.id]);
  await actor(6); await fails('select fc_api.join_simulation_invitation($1)', 'PT423', [token]);
  await root(); await fails('insert into auth.users(id,email,raw_user_meta_data)values($1,$2,$3)', '42501', [id(7), 'closed-invitation@example.test', { fc_simulation_invite: token }]);
  await actor(1); await db.query('select fc_api.join_simulation_invitation($1)', [token]);
  eq((await value('select fc_api.my_shared_game($1) as value', [sim.id])).phase, 'waiting_draw', 'existing membership remains usable after closure');
  eq((await value('select fc_api.my_shared_game($1) as value', [sim.id])).revealed, false, 'home has no reveal before draw');
  await db.query("select fc_api.manage_secret($1,'draw',0,gen_random_uuid(),null)", [sim.id]);
  eq((await value('select fc_api.my_shared_game($1) as value', [sim.id])).phase, 'waiting_unlock', 'draw and unlock are distinct');
  const status = await value('select fc_api.secret_admin_status($1) as value', [sim.id]);
  await actor(2); eq((await value('select fc_api.my_simulation_secret($1,false) as value', [sim.id])).recipient, null, 'no recipient before unlock');
  await actor(1); await db.query("select fc_api.manage_secret($1,'unlock',$2,gen_random_uuid(),null)", [sim.id, status.revision]);
  const homeBeforeReveal = await value('select fc_api.my_shared_game($1) as value', [sim.id]);
  eq(Object.keys(homeBeforeReveal).sort(), ['id','name','phase','revealed'], 'home metadata excludes recipient and assignments');
  eq(homeBeforeReveal.revealed, false, 'unlocked is separate from personally revealed');
  await root(); eq(await value('select count(*)::int as value from fc_private.secret_reveals where game_id=$1', [sim.id]), 0, 'reading home never opens the letter');
  const recipients = [];
  for (let n = 1; n <= 5; n++) {
    await actor(n); const result = await value('select fc_api.my_simulation_secret($1,true) as value', [sim.id]);
    assert.ok(result.recipient); checks++;
    assert.notEqual(result.recipient.firstName, `Participant ${n}`); checks++;
    recipients.push(result.recipient.firstName);
    const home = await value('select fc_api.my_shared_game($1) as value', [sim.id]);
    eq(home.revealed, true, 'home follows own persisted reveal');
    eq(Object.keys(home).sort(), ['id','name','phase','revealed'], 'even revealed home contains no recipient');
    if (n === 1) { await actor(2); eq((await value('select fc_api.my_shared_game($1) as value', [sim.id])).revealed, false, 'another participant has not revealed'); await actor(n); }
    eq(await value('select fc_api.my_simulation_secret($1,false) as value', [sim.id]), result, 'revealed recipient persists');
  }
  eq(new Set(recipients).size, 5, 'five distinct recipients');
  await actor(1); const participant = sim.personalParticipant.id;
  await fails('select fc_api.simulation_secret($1,$2,true)', '42501', [sim.id, participant]);
  const previous = await value('select fc_api.my_simulation_secret($1,false) as value', [sim.id]);
  const second = await createShared('Next trial');
  await actor(2); await db.query('select fc_api.join_simulation_invitation($1)', [second.invitationToken]);
  await actor(1); eq(await value('select fc_api.my_simulation_secret($1,false) as value', [sim.id]), previous, 'next trial preserves previous result');
  eq((await value('select fc_api.my_simulations() as value')).length, 3, 'all historical and new games remain listed');
  await actor(6); await db.query('select fc_api.join_simulation_invitation($1)', [second.invitationToken]);
  await fails('select fc_api.my_shared_game($1)', '42501', [old.id]);
  await actor(); await fails('select * from fc_private.simulation_signup_intents', '42501');
  await root();
  eq(await value("select count(*)::int as value from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='fc_private' and c.relname in ('simulation_signup_intents','simulation_invitations') and c.relrowsecurity and c.relforcerowsecurity"), 2, 'new tables force RLS');
  eq(await value('select fc_api.edition_status() as value'), { editionId: 2026, active: false, registrationsOpen: false, closesAt: null }, 'official unchanged after trial lifecycle');
  await actor(); await fails('select fc_api.my_secret_home()', '42501');
  await actor(1); await fails('select fc_api.my_secret_home()', '42501');
  await db.query("select fc_api.activate_current_edition('ATTIVA 2026')");
  await root();
  const official = await value("select id as value from fc_private.games where edition_id=2026 and kind='official'");
  for (const n of [1,2]) await db.query('insert into fc_private.participations(game_id,edition_id,user_id) values($1,2026,$2)', [official,id(n)]);
  await actor(3); await fails('select fc_api.my_secret_home()', '42501');
  await actor(1); eq((await value('select fc_api.my_secret_home() as value')).phase, 'waiting_draw', 'official wait metadata');
  await db.query("select fc_api.manage_secret(null,'draw',0,gen_random_uuid(),null)");
  eq((await value('select fc_api.my_secret_home() as value')).phase, 'waiting_unlock', 'official locked metadata');
  const officialStatus = await value('select fc_api.secret_admin_status(null) as value');
  await db.query("select fc_api.manage_secret(null,'unlock',$1,gen_random_uuid(),null)", [officialStatus.revision]);
  eq((await value('select fc_api.my_secret_home() as value')).revealed, false, 'official home does not reveal');
  await db.query('select fc_api.reveal_my_secret()');
  const officialHome = await value('select fc_api.my_secret_home() as value');
  eq(officialHome.revealed, true, 'official home follows profile reveal');
  eq(Object.keys(officialHome).sort(), ['id','name','phase','revealed'], 'official home excludes recipient');
  await actor(2); eq((await value('select fc_api.my_secret_home() as value')).revealed, false, 'official metadata is personal');
  await root();
  for (const role of ['anon','service_role']) eq(await value("select has_function_privilege($1,'fc_api.my_secret_home()','EXECUTE') as value", [role]), false, 'no broad home grant');
  console.log(`${checks} controlli inviti PostgreSQL/PGlite superati.`);
} finally { await db.close(); }
