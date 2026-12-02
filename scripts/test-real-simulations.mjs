import assert from 'node:assert/strict';
import { SignJWT } from 'jose';
import { randomBytes } from 'node:crypto';
export async function testRealSimulations({ runtime,call,rpc,admin,a,b,admin2,ok,denied }) {
  let checks=0;
  const eq=(actual,expected,label)=>{ assert.deepEqual(actual,expected,label);checks++; };
  const fingerprint=()=>runtime.sql(`select md5(string_agg(row_to_json(t)::text,'' order by row_to_json(t)::text)) from (select 'official' as type,to_jsonb(c) as row from fc_private.game_config c join fc_private.games g on g.id=c.game_id where g.kind='official' union all select 'profiles',to_jsonb(p) from fc_private.profiles p union all select 'auth',jsonb_build_object('id',id,'email',email) from auth.users union all select 'edition',to_jsonb(e) from fc_private.editions e) t;`);
  const before=fingerprint();
  for(const actor of [null,a,b]) { denied(await rpc('list_simulations',{},actor?.access_token));denied(await rpc('create_simulation',{ p_name:'Attack' },actor?.access_token)); }
  const one=ok(await rpc('create_simulation',{ p_name:'Real first' },admin.access_token));
  const two=ok(await rpc('create_simulation',{ p_name:'Real second' },admin2.access_token));
  const detail=(id,actor=admin)=>rpc('simulation_detail',{ p_game_id:id },actor.access_token);
  const config=(sim,overrides={})=>({ p_game_id:sim.id,p_revision:sim.revision,p_name:sim.name,p_open:sim.registrationsOpen,p_closes_at:sim.closesAt,p_frozen_at:sim.frozenAt,...overrides });
  const participant=(sim,overrides={})=>({ p_game_id:sim.id,p_revision:sim.revision,p_action:'create',p_participant_id:null,p_first_name:'Fiction',p_last_name:'One',p_avatar_id:'elf',...overrides });
  const official=runtime.sql("select id from fc_private.games where edition_id=2026 and kind='official'");
  try {
    for(const actor of [a,b]) { denied(await detail(one.id,actor));denied(await rpc('configure_simulation',config(one),actor.access_token));denied(await rpc('delete_simulation',{ p_game_id:one.id,p_revision:0,p_confirmation:one.name },actor.access_token)); }
    denied(await detail(official));denied(await rpc('configure_simulation',config({ ...one,id:official }),admin.access_token));
    denied(await rpc('delete_simulation',{ p_game_id:official,p_revision:0,p_confirmation:one.name },admin.access_token));
    denied(await rpc('simulation_participant',participant(one),admin.access_token));
    let sim=ok(await rpc('configure_simulation',config(one,{ p_open:true,p_closes_at:'2026-12-01T13:00:00Z',p_frozen_at:'2026-12-01T12:00:00Z' }),admin.access_token));
    eq(sim.phase,'registration_open');
    const parallel=await Promise.all([rpc('simulation_participant',participant(sim),admin.access_token),rpc('simulation_participant',participant(sim,{ p_first_name:'Concurrent' }),admin2.access_token)]);
    eq(parallel.filter(r=>r.status===200).length,1,'only one concurrent version wins');
    eq(parallel.filter(r=>r.status===409).length,1,'stale concurrent mutation rejected');
    sim=ok(await detail(one.id));eq(sim.revision,2);eq(sim.participants.length,1);
    const fictional=sim.participants[0];
    eq(runtime.sql(`select count(*) from auth.users where id='${fictional.id}'`),'0');
    denied(await rpc('my_account',{},fictional.id));
    const forged=await new SignJWT({role:'authenticated'}).setSubject(fictional.id).setIssuedAt().setExpirationTime('5m').setProtectedHeader({alg:'HS256'}).sign(randomBytes(32));
    denied(await rpc('my_account',{},forged));
    denied(await rpc('simulation_participant',participant(two,{ p_action:'update',p_participant_id:fictional.id }),admin.access_token));
    denied(await rpc('simulation_participant',participant(two,{ p_action:'delete',p_participant_id:fictional.id }),admin.access_token));
    eq(ok(await detail(two.id)).revision,0);
    sim=ok(await rpc('simulation_participant',participant(sim,{ p_action:'update',p_participant_id:fictional.id,p_first_name:'Corrected' }),admin.access_token));
    eq(sim.participants[0].firstName,'Corrected');
    sim=ok(await rpc('configure_simulation',config(sim,{ p_frozen_at:'2026-12-01T13:00:00Z' }),admin.access_token));eq(sim.phase,'registration_closed');
    denied(await rpc('simulation_participant',participant(sim),admin.access_token));
    eq(ok(await detail(two.id)).frozenAt,null);
    eq(ok(await detail(one.id)).participants.length,1,'persistence across fresh HTTP request');
    for(const actor of [a,b,admin]) for(const table of ['simulations','simulation_participants','local_rehearsal','secret_assignments']) {
      denied(await call(`/rest/v1/${table}?select=*`,undefined,actor.access_token,'fc_api','GET'));
      assert.throws(()=>runtime.sql(`begin;set local role authenticated;select set_config('request.jwt.claim.sub','${actor.user.id}',true);select * from fc_private.${table};rollback;`));checks++;
    }
    runtime.sql(`insert into fc_private.editions(id) values(2027);insert into fc_private.games(edition_id,kind) values(2027,'simulation');insert into fc_private.simulations(game_id,edition_id,name,created_by) select id,2027,'Other edition','${admin.user.id}' from fc_private.games where edition_id=2027;insert into fc_private.game_config(game_id,edition_id) select id,2027 from fc_private.games where edition_id=2027;`);
    const foreign=runtime.sql("select id from fc_private.games where edition_id=2027");
    denied(await detail(foreign));denied(await rpc('delete_simulation',{ p_game_id:foreign,p_revision:0,p_confirmation:'Other edition' },admin.access_token));
    runtime.sql(`delete from fc_private.game_config where edition_id=2027;delete from fc_private.games where edition_id=2027;delete from fc_private.editions where id=2027;`);
    denied(await rpc('delete_simulation',{ p_game_id:sim.id,p_revision:sim.revision,p_confirmation:'wrong' },admin.access_token));
    ok(await rpc('delete_simulation',{ p_game_id:sim.id,p_revision:sim.revision,p_confirmation:sim.name },admin.access_token));
    denied(await detail(sim.id));eq(ok(await detail(two.id)).name,two.name);
    eq(runtime.sql(`select count(*) from fc_private.simulation_participants where game_id='${sim.id}'`),'0');
    eq(fingerprint(),before,'no change to official, Auth accounts, profiles or edition');
    runtime.sql(`call fc_private.set_edition_admin('${admin2.user.id}',2026,false);`);
    denied(await detail(two.id,admin2));
    runtime.sql(`call fc_private.set_edition_admin('${admin2.user.id}',2026,true);`);
  } finally {
    for(const id of [one.id,two.id]) runtime.sql(`delete from fc_private.game_config where game_id='${id}';delete from fc_private.games where id='${id}' and kind='simulation';`);
  }
  return checks;
}
