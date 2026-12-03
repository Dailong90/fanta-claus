import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { localRuntime } from './local-runtime.mjs';
import { localAuth } from './local-auth.mjs';
import { testRealSimulations } from './test-real-simulations.mjs';
import { testRealSecretSanta } from './test-real-secret-santa.mjs';

// GoTrue + Mailpit + PostgREST integration. Never accepts a URL/key/project argument.
if (process.argv.length!==2) throw new Error('Nessun parametro ammesso. Questa suite usa esclusivamente fanta-claus-test.');
const runtime=localRuntime('test');
const { call,rpc,requestLink }=localAuth(runtime.status());
let checks = 0; const fixtureIds = []; const run = randomUUID().slice(0, 8);
const sql=runtime.sql;
const ok = result => { assert.ok(result.status >= 200 && result.status < 300, `Unexpected local HTTP status ${result.status}`); checks++; return result.data; };
const denied = result => { assert.ok([400, 401, 403, 404, 406, 409].includes(result.status), `Expected rejection, received ${result.status}`); checks++; };
const rejectedNewAccount = (result, email) => {
  assert.ok([400, 401, 403, 422].includes(result.status) || (result.status === 500 && [500, 'unexpected_failure'].includes(result.data?.code)), "Auth must reject closed account creation");
  assert.equal(sql(`select count(*) from auth.users where email='${email}'`), "0"); checks++;
};
async function account(name, bootstrap = false) {
  const email = `fc-${run}-${name}@example.test`;
  if (bootstrap) sql(`insert into fc_private.auth_bootstrap values ('${email}',now()+interval '5 minutes');`);
  const tokenHash = await requestLink(email, true);
  const session = ok(await call("/auth/v1/verify", { token_hash: tokenHash, type: "email" }));
  assert.match(session.user.id, /^[0-9a-f-]{36}$/); fixtureIds.push(session.user.id);
  denied(await call("/auth/v1/verify", { token_hash: tokenHash, type: "email" }));
  ok(await rpc("create_profile", { p_first_name: name, p_last_name: "Fixture", p_avatar_id: null }, session.access_token));
  return { ...session, email };
}
// Do not alter a local stack containing a game or existing profiles.
assert.equal(sql("select count(*) from fc_private.profiles"), "0", "Use a pristine dedicated local stack");
assert.equal(sql("select count(*) from fc_private.editions where activated_at is not null"), "0", "Use an inactive dedicated local stack");
try {
  const initial = ok(await rpc("edition_status", {})); assert.equal(initial.active, false); assert.equal(initial.registrationsOpen, false); checks += 2;
  rejectedNewAccount(await call("/auth/v1/otp", { email: `fc-${run}-blocked@example.test`, create_user: true }), `fc-${run}-blocked@example.test`);
  denied(await rpc("my_account", {}));
  const admin = await account("admin", true); sql(`call fc_private.set_edition_admin('${admin.user.id}',2026,true);`);
  denied(await rpc("activate_current_edition", { p_confirmation: "yes" }, admin.access_token));
  ok(await rpc("activate_current_edition", { p_confirmation: "ATTIVA 2026" }, admin.access_token));
  ok(await rpc("configure_registration", { p_open: true, p_closes_at: new Date(Date.now() + 3600_000).toISOString() }, admin.access_token));
  const a = await account("a"); const b = await account("b"); const late = await account("late"); const admin2 = await account("admin2");
  ok(await call('/auth/v1/user',{ data:{ is_admin:true } },a.access_token,'fc_api','PUT'));
  assert.equal(ok(await rpc('my_account',{},a.access_token)).isAdmin,false);checks++;
  sql(`call fc_private.set_edition_admin('${admin2.user.id}',2026,true);`);
  for (const actor of [a, b, admin, admin2]) ok(await rpc("join_current_edition", {}, actor.access_token));
  for(const actor of [a,b,admin]) {
    assert.equal(sql(`begin;set local role authenticated;select set_config('request.jwt.claim.sub','${actor.user.id}',true);select count(*) from fc_private.profiles;rollback;`).split('\n').at(-2),'1');checks++;
  }
  denied(await rpc('my_account',{p_user_id:b.user.id},a.access_token));
  denied(await rpc('join_current_edition',{p_game_id:'00000000-0000-0000-0000-000000000000'},a.access_token));
  for (const result of await Promise.all([rpc("join_current_edition", {}, a.access_token), rpc("join_current_edition", {}, a.access_token)])) ok(result);
  assert.equal(sql(`select count(*) from fc_private.participations where user_id='${a.user.id}'`), "1"); checks++;
  for (const actor of [a, b]) {
    assert.equal(ok(await rpc("my_account", {}, actor.access_token)).userId, actor.user.id); checks++;
    denied(await rpc("admin_participants", {}, actor.access_token));
    denied(await rpc("correct_participant_name", { p_user_id: b.user.id, p_first_name: "Attack", p_last_name: "Name" }, actor.access_token));
    denied(await rpc("create_profile", { p_first_name: "Changed", p_last_name: "Name", p_avatar_id: "elf" }, actor.access_token));
  }
  const beforeB=ok(await rpc("my_account", {}, b.access_token)).profile.avatarId;
  ok(await rpc("set_avatar", { p_avatar_id: "050" }, a.access_token));
  assert.equal(ok(await rpc("my_account", {}, b.access_token)).profile.avatarId, beforeB); checks++;
  denied(await rpc("set_avatar", { p_avatar_id: "https://evil.test/avatar" }, a.access_token));
  ok(await rpc("correct_participant_name", { p_user_id: a.user.id, p_first_name: "Corrected", p_last_name: "Fixture" }, admin2.access_token));
  for (const actor of [null, a, b, admin, admin2]) {
    for (const schema of ["public", "fc_private"]) for (const table of ["players", "teams", "gift_assignments", "profiles", "edition_admins", "secret_assignments"]) denied(await call(`/rest/v1/${table}?select=*`, undefined, actor?.access_token, schema, "GET"));
  }
  checks+=await testRealSimulations({ runtime,call,rpc,admin,a,b,admin2,ok,denied });
  checks+=await testRealSecretSanta({ runtime,call,rpc,admin,a,b,admin2,late,ok,denied });
  ok(await rpc("configure_registration", { p_open: false, p_closes_at: null }, admin.access_token));
  denied(await rpc("join_current_edition", {}, late.access_token));
  rejectedNewAccount(await call("/auth/v1/otp", { email: `fc-${run}-after-close@example.test`, create_user: true }), `fc-${run}-after-close@example.test`);
  const tokenHash = await requestLink(a.email, false); const relogin = ok(await call("/auth/v1/verify", { token_hash: tokenHash, type: "email" }));
  assert.equal(ok(await rpc("my_account", {}, relogin.access_token)).participating, true); checks++;
  const refreshed = ok(await call("/auth/v1/token?grant_type=refresh_token", { refresh_token: relogin.refresh_token }));
  ok(await call("/auth/v1/logout?scope=local", undefined, refreshed.access_token));
  denied(await call("/auth/v1/token?grant_type=refresh_token", { refresh_token: refreshed.refresh_token }));
  denied(await rpc("my_account", {}, "invalid-session"));
  const expired=await requestLink(b.email,false);
  sql(`update auth.users set recovery_sent_at=clock_timestamp()-interval '2 hours',confirmation_sent_at=clock_timestamp()-interval '2 hours' where id='${b.user.id}';`);
  denied(await call('/auth/v1/verify',{ token_hash:expired,type:'email' }));
  assert.equal(sql(`select count(*) from fc_private.secret_assignments`),'0');checks++;
  for (const actor of [a,b,admin]) {
    for (const query of ["select * from fc_private.secret_assignments",`insert into fc_private.edition_admins values(2026,'${a.user.id}')`,`call fc_private.set_edition_admin('${a.user.id}',2026,true)`]) {
      assert.throws(()=>sql(`begin;set local role authenticated;select set_config('request.jwt.claim.sub','${actor.user.id}',true);${query};rollback;`));checks++;
    }
  }
  assert.equal(sql(`select count(*) from fc_private.edition_admins where user_id='${a.user.id}'`),'0');checks++;
  console.log(`Supabase reale/Auth/Mailpit/Data API: ${checks} controlli superati. SMTP pubblico escluso.`);
} finally {
  // Only fixture UUIDs from this test. Legacy rows are never touched.
  sql("update fc_private.editions set activated_at=null,activated_by=null where id=2026; update fc_private.game_config set registrations_open=false,registration_closes_at=null,enrollment_locked=false where edition_id=2026;");
  for (const id of fixtureIds) sql(`delete from fc_private.participations where user_id='${id}'; delete from fc_private.edition_admins where user_id='${id}'; delete from fc_private.profiles where user_id='${id}'; delete from auth.users where id='${id}';`);
  sql(`delete from fc_private.auth_bootstrap where email like 'fc-${run}-%@example.test';`);
}
