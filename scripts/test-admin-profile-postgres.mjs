import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { authFixture, migrationSources } from '../tests/avatars-db.mjs';

// Dedicated disposable DB: no host ports, network, volumes, .env or hosted services.
if (process.argv.length !== 2) throw new Error('No external targets accepted.');
const config = resolve('.local/admin-profile-work/docker'); mkdirSync(config, { recursive: true });
const args = ['--config', config, ...(process.platform === 'win32' ? ['--host', 'npipe:////./pipe/dockerDesktopLinuxEngine'] : [])];
const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^(PG|SUPABASE_|DATABASE_|DOCKER_|COMPOSE_)/i.test(key)));
const docker = (options, input) => spawnSync('docker', [...args, ...options], { env, input, encoding: 'utf8', windowsHide: true, maxBuffer: 8 * 1024 * 1024 });
const image = docker(['image', 'inspect', 'postgres:16', '--format', '{{.Id}}']);
if (image.status !== 0) throw new Error('Cached postgres:16 required; no images will be downloaded.');
const label = 'admin-profile-completion';
const created = docker(['run', '--detach', '--rm', '--pull', 'never', '--name', 'fanta-claus-admin-profile-' + randomUUID(), '--label', 'com.fantaclaus.test=' + label, '--network', 'none', '--env', 'POSTGRES_HOST_AUTH_METHOD=trust', image.stdout.trim()]);
if (created.status !== 0) throw new Error('Isolated PostgreSQL could not start: ' + created.stderr);
const container = created.stdout.trim(); assert.match(container, /^[a-f0-9]{64}$/);
const command = ['exec', '-i', container, 'psql', '-U', 'postgres', '-d', 'postgres', '-XAtq', '-v', 'ON_ERROR_STOP=1', '-v', 'VERBOSITY=verbose'];
const sql = input => { const r = docker(command, input); if (r.status !== 0) throw new Error(r.stderr); return r.stdout.trim(); };
const startSql = (input, keepOpen = false) => {
  let child;
  const result = new Promise((resolve, reject) => {
    child = spawn('docker', [...args, ...command], { env, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] }); let out = '', error = '';
    child.stdout.on('data', v => out += v); child.stderr.on('data', v => error += v); child.on('error', reject); child.on('close', code => resolve({ code, out, error }));
    if (keepOpen) child.stdin.write(input + '\n'); else child.stdin.end(input);
  });
  return { child, result };
};
const concurrent = input => startSql(input).result;
const uid = n => `83000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const actor = (n, body) => `begin;set local request.jwt.claim.sub='${uid(n)}';set local role authenticated;${body};commit;`;
const admin = (n, avatar) => actor(1, `select fc_api.admin_complete_user_profile('${uid(n)}','Admin','Fixture','${avatar}')`);
let checks = 0; const eq = (a, b, label) => { assert.deepEqual(a, b, label); checks++; };
async function waitForLock(condition, key = 50001) {
  const query = condition === 'not granted' ? "select count(*) from pg_stat_activity where wait_event_type='Lock' and backend_type='client backend'" : "select count(*) from pg_locks where locktype='advisory' and classid=2026 and objid=" + key + ' and granted';
  for (let n = 0; n < 60; n++) { if (Number(sql(query)) >= (condition === 'not granted' ? 2 : 1)) return true; await delay(20); }
  return false;
}
async function race(inputs) {
  // An explicit session gate avoids relying on process startup/sleep timing.
  const gate = startSql('begin;select pg_advisory_xact_lock(2026,50001);', true);
  let clients;
  try {
    assert.ok(await waitForLock('granted'));
    clients = inputs.map(concurrent); eq(await waitForLock('not granted'), true, 'two independent writers wait simultaneously');
  } finally { gate.child.stdin.end('commit;\n'); await gate.result; }
  return Promise.all(clients);
}
try {
  let ready = false; for (let i = 0; i < 60; i++) { if (docker(['exec', container, 'pg_isready', '-U', 'postgres']).status === 0) { ready = true; break; } await delay(200); } assert.ok(ready);
  sql(authFixture);
  for (const { sql: source } of await migrationSources()) sql(source);
  for (let n = 1; n <= 6; n++) sql(`insert into fc_private.auth_bootstrap values('race-${n}@example.test',clock_timestamp()+interval '1 hour');insert into auth.users(id,email,email_confirmed_at)values('${uid(n)}','race-${n}@example.test',clock_timestamp());`);
  sql(actor(1, "select fc_api.create_profile('Existing','Administrator','001')"));
  sql(`call fc_private.set_edition_admin('${uid(1)}',2026,true)`);
  const before = sql("select to_jsonb(p)::text from fc_private.profiles p where user_id='" + uid(1) + "'");
  const self = await race([admin(2, '002'), actor(2, "select fc_api.create_profile('Owner','Fixture','003')")]);
  eq(self.filter(r => r.code === 0).length, 1, 'one profile winner between owner and admin');
  eq(self.filter(r => /PT409|23505/.test(r.error)).length, 1, 'other request refuses overwrite');
  eq(self.some(r => /40P01/.test(r.error)), false, 'no deadlock in owner/admin race');
  eq(sql(`select count(*) from fc_private.profiles where user_id='${uid(2)}'`), '1', 'one complete profile');
  const sameAvatar = await race([admin(3, '004'), admin(4, '004')]);
  eq(sameAvatar.filter(r => r.code === 0).length, 1, 'one avatar winner');
  eq(sameAvatar.filter(r => r.error.includes('PAV01')).length, 1, 'occupied avatar refused');
  eq(sql(`select count(*) from fc_private.profiles where user_id in ('${uid(3)}','${uid(4)}')`), '1', 'loser leaves no partial profile');
  const sameAccount = await race([admin(5, '005'), admin(5, '006')]);
  eq(sameAccount.filter(r => r.code === 0).length, 1, 'one admin completes same account');
  eq(sameAccount.filter(r => r.error.includes('PT409')).length, 1, 'second admin cannot overwrite');
  // Owner holds the avatar lock first; admin then protects Auth before waiting.
  // FK KEY SHARE must remain compatible with that Auth lock, avoiding a cycle.
  const pause = startSql('begin;select pg_advisory_xact_lock(2026,50002);', true); let owner, administrator;
  try {
    assert.ok(await waitForLock('granted', 50002));
    owner = concurrent(actor(6, "select pg_advisory_xact_lock(2026,50001);select pg_advisory_xact_lock(2026,50002);select fc_api.create_profile('Owner','First','007')"));
    assert.ok(await waitForLock('granted')); administrator = concurrent(admin(6, '008'));
    eq(await waitForLock('not granted'), true, 'owner and admin are simultaneously blocked in forced order');
  } finally { pause.child.stdin.end('commit;\n'); await pause.result; }
  const inversion = await Promise.all([owner, administrator]);
  eq(inversion[0].code, 0, 'owner FK insert succeeds while admin waits');
  eq(inversion[1].error.includes('PT409'), true, 'waiting admin observes completed profile');
  eq(inversion.some(r => /40P01/.test(r.error)), false, 'forced lock inversion has no deadlock');
  eq(sql(`select first_name||':'||avatar_id from fc_private.profiles where user_id='${uid(6)}'`), 'Owner:007', 'owner data preserved');
  eq(sql("select count(*)=count(distinct avatar_key) from fc_private.profiles"), 't', 'avatar uniqueness preserved');
  eq(sql('select count(*) from fc_private.participations'), '0', 'completion never adds memberships');
  eq(sql("select to_jsonb(p)::text from fc_private.profiles p where user_id='" + uid(1) + "'"), before, 'existing administrator profile unchanged');
  console.log(JSON.stringify({ ok: true, checks, scope: 'disposable PostgreSQL; simultaneous independent connections; no remote access' }));
} finally {
  const owned = docker(['inspect', '--format', '{{index .Config.Labels "com.fantaclaus.test"}}', container]);
  if (owned.status === 0 && owned.stdout.trim() === label) {
    const removed = docker(['container', 'rm', '--force', container]); if (removed.status !== 0) throw new Error('Temporary PostgreSQL cleanup failed.');
  }
}
