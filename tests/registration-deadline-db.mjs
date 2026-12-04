import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';
import { authFixture, migrationSources } from './avatars-db.mjs';

const db = new PGlite({ extensions: { pgcrypto } });
let checks = 0;
const eq = (a, b, label) => { assert.deepEqual(a, b, label); checks++; };
const value = async sql => (await db.query(sql)).rows[0].value;
const actor = async (role, id = '') => {
  await db.exec('reset role');
  await db.query("select set_config('request.jwt.claim.sub',$1,false)", [id]);
  assert.ok(['anon', 'authenticated'].includes(role)); await db.exec(`set role ${role}`);
};
try {
  await db.exec(authFixture);
  const sources = await migrationSources();
  const migration = sources.find(s => s.file.endsWith('_registration_deadline_public.sql'));
  assert.ok(migration);
  for (const source of sources) if (source !== migration) await db.exec(source.sql);
  const oldDefinition = await value("select pg_get_functiondef('fc_api.edition_status()'::regprocedure) as value");
  const oldAcl = await value("select proacl::text as value from pg_proc where oid='fc_api.edition_status()'::regprocedure");
  const tables = (await db.query("select schemaname,tablename from pg_tables where schemaname in ('fc_private','auth','public') order by 1,2")).rows;
  async function snapshot() {
    const result = [];
    for (const { schemaname, tablename } of tables) result.push(await value(`select coalesce(jsonb_agg(to_jsonb(t) order by to_jsonb(t)::text),'[]') as value from "${schemaname}"."${tablename}" t`));
    return result;
  }
  const before = await snapshot();
  await db.exec(migration.sql);
  eq(await snapshot(), before, 'all application and Auth rows preserved');
  eq(await value("select proacl::text as value from pg_proc where oid='fc_api.edition_status()'::regprocedure"), oldAcl, 'same RPC ACL');
  eq(await value("select prosecdef and proconfig=array['search_path=" + '""' + "'] as value from pg_proc where oid='fc_api.edition_status()'::regprocedure"), true, 'same definer and empty search path');
  eq(await value('select fc_api.edition_status() as value'), { editionId: 2026, active: false, registrationsOpen: false, closesAt: null }, 'inactive remains inactive');
  await db.exec(oldDefinition);
  eq(await value('select fc_api.edition_status() as value'), { editionId: 2026, active: false, registrationsOpen: false }, 'function-only rollback works');
  await db.exec(migration.sql);
  const ids = ['a', 'b', 'admin'].map((_, i) => `00000000-0000-0000-0000-${String(i + 1).padStart(12, '0')}`);
  for (const [i, id] of ids.entries()) {
    await db.query("insert into fc_private.auth_bootstrap values ($1,now()+interval '1 hour')", [`deadline-${i}@example.test`]);
    await db.query('insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())', [id, `deadline-${i}@example.test`]);
    await actor('authenticated', id);
    await db.query("select fc_api.create_profile($1,'Fixture',null)", [String(i)]);
    await db.exec('reset role');
  }
  await db.query('call fc_private.set_edition_admin($1,2026,true)', [ids[2]]);
  await actor('authenticated', ids[2]);
  await db.query("select fc_api.activate_current_edition('ATTIVA 2026')");
  const deadline = await value("select (clock_timestamp()+interval '5 days')::text as value");
  await db.query('select fc_api.configure_registration(true,$1)', [deadline]);
  const expectedTime = new Date(deadline).getTime();
  for (const id of ['', ...ids]) {
    await actor(id ? 'authenticated' : 'anon', id);
    const status = await value('select fc_api.edition_status() as value');
    eq(Object.keys(status).sort(), ['active', 'closesAt', 'editionId', 'registrationsOpen'], 'only public metadata');
    eq(status.registrationsOpen, true, 'open for all viewers');
    eq(new Date(status.closesAt).getTime(), expectedTime, 'exact stored deadline');
    await assert.rejects(db.query('select * from fc_private.game_config'), e => e.code === '42501'); checks++;
    if (id !== ids[2]) { await assert.rejects(db.query("select fc_api.configure_registration(false,null)"), e => e.code === '42501'); checks++; }
  }
  await actor('authenticated', ids[2]);
  await db.query('select fc_api.configure_registration(false,$1)', [deadline]);
  await actor('anon'); eq((await value('select fc_api.edition_status() as value')).registrationsOpen, false, 'manual closure authoritative');
  await db.exec("reset role; update fc_private.game_config set registrations_open=true,registration_closes_at=clock_timestamp()-interval '1 second';");
  await actor('anon'); eq((await value('select fc_api.edition_status() as value')).registrationsOpen, false, 'past deadline closed server-side');
  console.log(JSON.stringify({ ok: true, checks, scope: 'isolated PostgreSQL; no remote mutations' }));
} finally { await db.close(); }
