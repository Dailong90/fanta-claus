import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';
import { authFixture, migrationSources } from './avatars-db.mjs';

let db = new PGlite({ extensions: { pgcrypto } }); let checks = 0;
const id = n => `82000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const scalar = async (sql, params) => (await db.query(sql, params)).rows[0]?.value;
const eq = (a, b, label) => { assert.deepEqual(a, b, label); checks++; };
const fails = async (sql, code, params) => { await assert.rejects(db.query(sql, params), e => e.code === code); checks++; };
const root = () => db.exec('reset role');
async function actor(n = 0) { await root(); await db.query("select set_config('request.jwt.claim.sub',$1,false)", [n ? id(n) : '']); await db.exec(`set role ${n ? 'authenticated' : 'anon'}`); }
async function user(n, complete = false, confirmed = true) {
  await root(); const email = `admin-profile-${n}@example.test`;
  await db.query("insert into fc_private.auth_bootstrap values($1,clock_timestamp()+interval '1 hour')", [email]);
  await db.query('insert into auth.users(id,email,email_confirmed_at)values($1,$2,$3)', [id(n), email, confirmed ? '2026-12-01T10:00:00Z' : null]);
  if (complete) { await actor(n); await db.query("select fc_api.create_profile($1,'Fixture',null)", ['User ' + n]); }
}
const complete = (n, avatar = '004', first = 'Anna', last = 'Neve') => db.query('select fc_api.admin_complete_user_profile($1,$2,$3,$4)', [id(n), first, last, avatar]);
const directory = () => scalar("select fc_api.admin_users('',1) as value");
async function snapshot() {
  await root(); const result = {};
  const tables = (await db.query("select schemaname,tablename from pg_tables where schemaname in ('fc_private','public','auth') order by schemaname,tablename")).rows;
  for (const { schemaname, tablename } of tables) result[`${schemaname}.${tablename}`] = await scalar(`select coalesce(jsonb_agg(to_jsonb(t) order by to_jsonb(t)::text),'[]'::jsonb) as value from "${schemaname}"."${tablename}" t`);
  return result;
}
try {
  await db.exec(authFixture); await db.exec(await readFile(new URL('./sql/legacy-fixture.sql', import.meta.url), 'utf8'));
  await db.exec('alter table auth.users add created_at timestamptz default now(),add last_sign_in_at timestamptz;');
  const sources = await migrationSources(), migration = sources.find(s => s.file.endsWith('_admin_profile_completion_letter_status.sql'));
  assert.ok(migration);
  for (const { sql } of sources.filter(s => s.file < migration.file)) await db.exec(sql);
  for (let n = 1; n <= 7; n++) await user(n, n <= 3, n !== 5);
  await root(); await db.query('call fc_private.set_edition_admin($1,2026,true)', [id(1)]); await actor(1);
  const official = (await directory()).games.find(g => g.kind === 'official').id;
  const simulation = await scalar("select fc_api.create_simulation('Opening privacy fixture') as value");
  for (const n of [2, 3]) await db.query('select fc_api.admin_set_user_games($1,$2,$3)', [id(n), [official, simulation.id], []]);
  await root(); await db.query('select fc_private.execute_secret_draw($1)', [simulation.id]);
  await db.query('insert into fc_private.secret_reveals(game_id,giver_id) select game_id,participant_id from fc_private.simulation_accounts where game_id=$1 and user_id=$2', [simulation.id, id(2)]);
  const before = await snapshot(); await db.exec(migration.sql);
  eq(await snapshot(), before, 'migration preserves every existing official, simulation, Auth and historical row');
  await actor(1);
  eq(await scalar('select fc_api.admin_available_avatars() as value'), Array.from({ length: 47 }, (_, i) => String(i + 4).padStart(3, '0')), 'all occupied slots, including admin avatar, excluded');
  eq((await directory()).users.every(u => u.officialLetterOpened === null), true, 'simulation opening cannot light an official letter');
  await complete(4);
  await actor(4); const account = await scalar('select fc_api.my_account() as value');
  eq(account.userId, id(4), 'same Auth identity'); eq(account.profile, { firstName: 'Anna', lastName: 'Neve', avatarId: '004' }, 'owner sees administrator-completed profile');
  eq(account.participating, false, 'completion does not silently enroll');
  await db.query("select fc_api.set_avatar('005')"); eq((await scalar('select fc_api.my_account() as value')).profile.avatarId, '005', 'normal profile edit works');
  await actor(1); await fails('select fc_api.admin_complete_user_profile($1,$2,$3,$4)', 'PT409', [id(4), 'Overwrite', 'Blocked', '006']);
  await fails('select fc_api.admin_complete_user_profile($1,$2,$3,$4)', 'PUM04', [id(5), 'A', 'B', '006']);
  await fails('select fc_api.admin_complete_user_profile($1,$2,$3,$4)', 'PT404', [id(99), 'A', 'B', '006']);
  await fails('select fc_api.admin_complete_user_profile($1,$2,$3,$4)', 'PAV01', [id(6), 'A', 'B', '001']);
  for (const params of [[id(6), '', 'B', '006'], [id(6), ' A', 'B', '006'], [id(6), 'A', 'B\nC', '006'], [id(6), 'A'.repeat(81), 'B', '006'], [id(6), null, 'B', '006'], [id(6), 'A', 'B', null], [id(6), 'A', 'B', 'santa']]) {
    await fails('select fc_api.admin_complete_user_profile($1,$2,$3,$4)', '22023', params);
  }
  await actor(6); eq((await scalar('select fc_api.my_account() as value')).profile, null, 'refusals never create partial profiles');
  await root(); await db.exec("update fc_private.editions set activated_at=clock_timestamp();update fc_private.game_config set registrations_open=true,registration_closes_at=clock_timestamp()+interval '1 hour' where game_id='" + official + "'");
  await actor(4); await db.query('select fc_api.join_current_edition()'); await db.query('select fc_api.join_current_edition()');
  eq((await scalar('select fc_api.my_account() as value')).participating, true, 'normal self-enrollment and retry work');
  await actor(1); await complete(6, '006'); await db.query('select fc_api.admin_set_user_games($1,$2,$3)', [id(6), [official], []]);
  eq((await directory()).users.find(u => u.id === id(6)).gameIds, [official], 'admin can enroll completed account separately');
  await root(); await db.query('update fc_private.game_config set registrations_open=false where game_id=$1', [official]); await db.query('select fc_private.execute_secret_draw($1)', [official]);
  await actor(1); eq((await directory()).users.find(u => u.id === id(4)).officialLetterOpened, false, 'drawn but unopened official letter');
  eq((await directory()).users.find(u => u.id === id(7)).officialLetterOpened, null, 'nonparticipant has no letter');
  await actor(4); await db.query('select fc_api.my_secret()');
  await actor(1); eq((await directory()).users.find(u => u.id === id(4)).officialLetterOpened, false, 'visiting a waiting profile does not mark the letter opened');
  await root(); await db.query('update fc_private.secret_state set unlocked_at=clock_timestamp() where game_id=$1', [official]);
  await actor(4); await db.query('select fc_api.my_secret()');
  await actor(1); eq((await directory()).users.find(u => u.id === id(4)).officialLetterOpened, false, 'reading ready state does not mark opening');
  await actor(4); eq((await scalar('select fc_api.reveal_my_secret() as value')).phase, 'revealed', 'completed profile participates in personal reveal');
  await db.query('select fc_api.reveal_my_secret()');
  await actor(1); const list = await directory();
  eq(list.users.find(u => u.id === id(4)).officialLetterOpened, true, 'persisted official opening visible');
  eq(list.users.find(u => u.id === id(2)).officialLetterOpened, false, 'another giver and simulation opening stay independent');
  eq(/recipient|receiver|giver|revealedAt|revealed_at/i.test(JSON.stringify(list)), false, 'directory contains no pairing, IDs or timestamps');
  const projected = list.users.find(u => u.id === id(4));
  eq(Object.keys(projected).sort(), ['id','email','emailConfirmed','createdAt','lastSignInAt','profile','isAdmin','deletionBlock','gameIds','officialLetterOpened'].sort(), 'exact admin field projection');
  for (const n of [0, 2, 3, 5]) {
    await actor(n);
    await fails('select fc_api.admin_available_avatars()', '42501');
    await fails('select fc_api.admin_complete_user_profile($1,$2,$3,$4)', '42501', [id(7), 'A', 'B', '007']);
    await fails("select fc_api.admin_users('',1)", '42501');
    await fails('select * from fc_private.secret_reveals', '42501');
  }
  await root(); await db.query('call fc_private.set_edition_admin($1,2026,false)', [id(1)]); await actor(1);
  await fails('select fc_api.admin_available_avatars()', '42501'); await fails('select fc_api.admin_complete_user_profile($1,$2,$3,$4)', '42501', [id(7), 'A', 'B', '007']);
  await root(); await db.query('call fc_private.set_edition_admin($1,2026,true)', [id(1)]); await actor(1);
  await fails('select * from fc_private.secret_assignments', '42501'); await fails('select * from fc_private.secret_reveals', '42501');
  await fails("update fc_private.profiles set first_name='Tampered' where user_id=$1", '42501', [id(4)]);
  await root(); const after = await snapshot();
  for (const [table, rows] of Object.entries(before)) {
    if (table.startsWith('public.') || table === 'auth.users') eq(after[table], rows, 'historical rows and authentication unchanged');
  }
  for (const n of [2, 3]) {
    eq(after['fc_private.profiles'].find(p => p.user_id === id(n)), before['fc_private.profiles'].find(p => p.user_id === id(n)), 'other existing profiles unchanged');
    eq(after['fc_private.participations'].find(p => p.user_id === id(n)), before['fc_private.participations'].find(p => p.user_id === id(n)), 'existing official membership and join time preserved');
  }
  const rollback = await readFile(new URL('../supabase/rollback/admin-profile-letter-status.sql', import.meta.url), 'utf8');
  await db.exec(rollback); eq(await snapshot(), after, 'rollback preserves completed profiles, official memberships and revelations');
  await db.exec(migration.sql); eq(await snapshot(), after, 'reapply also preserves every row');
  const backup = await db.dumpDataDir(); await db.close(); db = new PGlite({ loadDataDir: backup, extensions: { pgcrypto } });
  await actor(4); eq((await scalar('select fc_api.my_account() as value')).profile.firstName, 'Anna', 'profile survives reload');
  await actor(1); eq((await directory()).users.find(u => u.id === id(4)).officialLetterOpened, true, 'opening survives reload');
  // Cancel the current draw: stale openings must not masquerade as an active letter.
  await root(); await db.query('delete from fc_private.secret_roster where game_id=$1', [official]); await db.query('update fc_private.secret_state set drawn_at=null,unlocked_at=null where game_id=$1', [official]);
  await actor(1); eq((await directory()).users.every(u => u.officialLetterOpened === null), true, 'cancellation clears current-letter projection');
  console.log(JSON.stringify({ ok: true, checks, scope: 'isolated PostgreSQL/PGlite; no remote data or credentials' }));
} finally { await db.close(); }
