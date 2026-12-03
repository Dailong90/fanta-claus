import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';

// Invoked only inside the guarded, disposable fanta-claus-test runtime, with real Auth users.
export async function testRealSecretSanta({ runtime, rpc, call, admin, a, b, admin2, late, ok }) {
  assert.equal(runtime.project, 'fanta-claus-test');
  let checks = 0; const created = new Map(); let official;
  const eq = (actual, expected, label) => { assert.deepEqual(actual, expected, label); checks++; };
  const truth = (value, label) => { assert.ok(value, label); checks++; };
  const sql = query => runtime.sql(query);
  const invoke = (name, args = {}, user = admin) => rpc(name, args, user?.access_token);
  const success = async (name, args = {}, user = admin) => ok(await invoke(name, args, user));
  const status = (id = null) => success('secret_admin_status', { p_game_id: id });
  const detail = id => success('simulation_detail', { p_game_id: id });
  const command = (id, action, revision, requestId = randomUUID(), at = null, user = admin) => invoke('manage_secret', { p_game_id: id, p_action: action, p_revision: revision, p_request_id: requestId, p_scheduled_at: at }, user);
  const execute = async (...args) => ok(await command(...args));
  const reject = result => { truth(result.status >= 400 && result.status < 500, 'request rejected'); };
  const inspect = (id, n) => eq(JSON.parse(sql(`select jsonb_build_array(count(*),count(distinct giver_id),count(distinct receiver_id),count(*) filter(where giver_id=receiver_id)) from fc_private.secret_assignments where game_id='${id}'`)), [n,n,n,0], 'independent SQL: complete unique derangement');
  const empty = id => eq(sql(`select (select count(*) from fc_private.secret_assignments where game_id='${id}')+(select count(*) from fc_private.secret_roster where game_id='${id}')`),'0','no partial assignments or snapshot');
  async function create(n) {
    let sim = await success('create_simulation', { p_name: 'B07 ' + randomUUID().slice(0,8) }); created.set(sim.id, sim.name);
    sim = await success('configure_simulation', { p_game_id: sim.id, p_revision: sim.revision, p_name: sim.name, p_open: true, p_closes_at: new Date(Date.now()+3600_000).toISOString(), p_frozen_at: null });
    if(n===30) sim = await success('generate_simulation_participants', { p_game_id: sim.id, p_revision: sim.revision });
    else for(let i=0;i<n;i++) sim = await success('simulation_participant', { p_game_id: sim.id,p_revision: sim.revision,p_action:'create',p_participant_id:null,p_first_name:['Ada','Bruno','Carla'][i],p_last_name:'Fixture',p_avatar_id:'santa' });
    eq(sim.participants.length,n,'authoritative simulation roster');
    sim = await success('configure_simulation', {p_game_id:sim.id,p_revision:sim.revision,p_name:sim.name,p_open:false,p_closes_at:sim.closesAt,p_frozen_at:null});
    return sim;
  }
  async function race(first, second) {
    const results=await Promise.all([first,second]); eq(results.filter(r=>r.status===200).length,1,'one concurrent command wins');
    eq(results.find(r=>r.status!==200).status,409,'stale competing command rejected'); return results.findIndex(r=>r.status===200);
  }
  function shape(v) { eq(Object.keys(v).sort(),['phase','recipient','scheduledAt'],'personal payload has no mapping'); if(v.recipient) eq(Object.keys(v.recipient).sort(),['avatarId','firstName','lastName'],'recipient contains no identifiers'); }
  try {
    // Keep deterministic runner tests away from the automatic tick; an actual tick is proved below.
    sql("select cron.alter_job((select jobid from cron.job where jobname='fanta-claus-secret-santa'),active:=false)");
    official=(await status()).gameId;
    for(const user of [null,a,b]) reject(await invoke('secret_admin_status',{p_game_id:null},user));
    for(const user of [a,b,admin,admin2]) {
      for(const table of ['secret_assignments','secret_roster','secret_reveals','secret_commands','secret_state']) reject(await call('/rest/v1/'+table+'?select=*',undefined,user.access_token,'fc_private','GET'));
      for(const fn of ['run_due_secret_draws','execute_secret_draw','personal_secret']) reject(await call('/rest/v1/rpc/'+fn,{},user.access_token,'fc_private'));
    }
    reject(await invoke('my_secret',{},null)); reject(await invoke('my_secret',{p_user_id:b.user.id},a));
    reject(await invoke('simulation_secret',{p_game_id:official,p_participant_id:a.user.id,p_reveal:true},admin));
    eq((await success('my_secret',{},late)).phase,'not_enrolled');
    eq(sql("select has_function_privilege('authenticated','fc_private.run_due_secret_draws()','EXECUTE')"),'f','job cannot be forged by an app role');
    const cases = new Map();
    for(const n of [0,1,2,3,30]) {
      const sim=await create(n); cases.set(n,sim); let s=await status(sim.id);
      if(n<2) {eq((await command(sim.id,'draw',s.revision)).status,422);empty(sim.id);continue;}
      if(n===3) {
        const trigger='b07_inject_failure';
        try {
          sql(`create function fc_private.${trigger}() returns trigger language plpgsql set search_path='' as $$begin if new.game_id='${sim.id}' then raise exception 'Intentional local failure';end if;return new;end$$;create trigger ${trigger} before insert on fc_private.secret_assignments for each row execute function fc_private.${trigger}();`);
          truth((await command(sim.id,'draw',s.revision)).status>=400,'injected write failure');empty(sim.id);eq((await status(sim.id)).revision,s.revision,'rollback preserves revision');
        } finally {sql(`drop trigger if exists ${trigger} on fc_private.secret_assignments;drop function if exists fc_private.${trigger}();`);}
        s=await execute(sim.id,'schedule',s.revision,randomUUID(),new Date(Date.now()+3600_000).toISOString());
        eq(sql('select fc_private.run_due_secret_draws()'),'0','future schedule is respected');
        sql(`update fc_private.secret_state set scheduled_at=clock_timestamp()-interval '2 minutes' where game_id='${sim.id}'`);
        eq(sql('select fc_private.run_due_secret_draws()'),'1','overdue job recovered');eq(sql('select fc_private.run_due_secret_draws()'),'0','repeated runner is idempotent');s=await status(sim.id);
      } else {
        const requests=[randomUUID(),randomUUID()];const old=s.revision;
        const winner=await race(command(sim.id,'draw',old,requests[0]),command(sim.id,'draw',old,requests[1]));
        s=await status(sim.id);eq((await command(sim.id,'draw',old,requests[winner])).status,200,'same retry with old revision is accepted');
        eq((await command(sim.id,'cancel',old,requests[winner])).status,409,'request ID cannot change meaning');
      }
      inspect(sim.id,n);const generation=s.generation;
      s=await execute(sim.id,'cancel',s.revision);empty(sim.id);eq(s.enrollmentLocked,true);eq(s.scheduledAt,null);
      const current=await detail(sim.id);reject(await invoke('configure_simulation',{p_game_id:sim.id,p_revision:current.revision,p_name:sim.name,p_open:true,p_closes_at:new Date(Date.now()+3600_000).toISOString(),p_frozen_at:null}));
      s=await execute(sim.id,'draw',s.revision);truth(s.generation>generation,'redraw increments generation');inspect(sim.id,n);
      for(const p of sim.participants) {const v=await success('simulation_secret',{p_game_id:sim.id,p_participant_id:p.id,p_reveal:true});eq(v.phase,'waiting');eq(v.recipient,null);}
      if(n===2) {await race(command(sim.id,'cancel',s.revision),command(sim.id,'unlock',s.revision));s=await status(sim.id);if(!s.drawnAt)s=await execute(sim.id,'draw',s.revision);}
      if(!s.unlockedAt)s=await execute(sim.id,'unlock',s.revision);
      for(const action of ['cancel','draw','schedule'])reject(await command(sim.id,action,s.revision));
      if(n===30){const recipients=[];for(const p of sim.participants){const args={p_game_id:sim.id,p_participant_id:p.id,p_reveal:false};const before=await success('simulation_secret',args);eq(before.phase,'ready');eq(before.recipient,null);const v=await success('simulation_secret',{...args,p_reveal:true});shape(v);eq(await success('simulation_secret',args),v,'reveal persists on refresh');recipients.push(v.recipient.firstName+' '+v.recipient.lastName);}eq(new Set(recipients).size,30,'30 distinct revealed recipients');}
    }
    const thirty=cases.get(30);reject(await invoke('simulation_secret',{p_game_id:thirty.id,p_participant_id:thirty.participants[0].id,p_reveal:true},a));
    reject(await invoke('simulation_secret',{p_game_id:cases.get(2).id,p_participant_id:thirty.participants[0].id,p_reveal:true}));
    // Real pg_cron background execution, rather than a direct invocation of its function.
    const concurrent=await create(2);let concurrentState=await status(concurrent.id);
    concurrentState=await execute(concurrent.id,'schedule',concurrentState.revision,randomUUID(),new Date(Date.now()+3600_000).toISOString());
    sql(`update fc_private.secret_state set scheduled_at=clock_timestamp()-interval '1 minute' where game_id='${concurrent.id}'`);
    const manual=command(concurrent.id,'draw',concurrentState.revision);const automatic=Number(sql('select fc_private.run_due_secret_draws()'));const manualResult=await manual;
    truth([200,409].includes(manualResult.status),'manual/scheduler race has a valid outcome');eq(automatic+(manualResult.status===200?1:0),1,'exactly one manual or scheduled draw wins');inspect(concurrent.id,2);eq((await status(concurrent.id)).generation,1,'no hidden second draw');
    const scheduled=await create(2);const schedule=await status(scheduled.id);
    await execute(scheduled.id,'schedule',schedule.revision,randomUUID(),new Date(Date.now()+3600_000).toISOString());
    sql(`update fc_private.secret_state set scheduled_at=clock_timestamp()-interval '1 minute' where game_id='${scheduled.id}'`);
    sql("select cron.alter_job((select jobid from cron.job where jobname='fanta-claus-secret-santa'),active:=true)");
    const until=Date.now()+80_000;while(Date.now()<until && sql(`select drawn_at is not null from fc_private.secret_state where game_id='${scheduled.id}'`)!=='t')await delay(2000);
    truth((await status(scheduled.id)).drawnAt,'actual minute cron executed while no browser was open');inspect(scheduled.id,2);
    truth(Number(sql("select count(*) from cron.job_run_details d join cron.job j using(jobid) where j.jobname='fanta-claus-secret-santa' and d.status='succeeded'"))>0,'cron records a successful background run');
    // Real Auth participants all use the same domain engine and their personal projection.
    await success('configure_registration',{p_open:false,p_closes_at:null});let s=await status();
    reject(await command(null,'draw',s.revision,randomUUID(),null,a));
    s=await execute(null,'draw',s.revision);inspect(official,4);
    reject(await invoke('join_current_edition',{},late));reject(await invoke('configure_registration',{p_open:true,p_closes_at:new Date(Date.now()+3600_000).toISOString()}));
    for(const user of [a,b,admin,admin2]) {const v=await success('my_secret',{},user);shape(v);eq(v.phase,'waiting');eq(v.recipient,null);eq((await success('reveal_my_secret',{},user)).recipient,null);}
    s=await execute(null,'unlock',s.revision);
    for(const user of [a,b,admin,admin2]) {const before=await success('my_secret',{},user);eq(before.phase,'ready');eq(before.recipient,null);const v=await success('reveal_my_secret',{},user);shape(v);eq(v.phase,'revealed');eq(await success('my_secret',{},user),v);eq(await success('reveal_my_secret',{},user),v);const expected=JSON.parse(sql(`select jsonb_build_object('firstName',p.first_name,'lastName',p.last_name,'avatarId',p.avatar_id) from fc_private.secret_assignments x join fc_private.profiles p on p.user_id=x.receiver_id where x.game_id='${official}' and x.giver_id='${user.user.id}'`));eq(v.recipient,expected,'only this Auth user recipient is returned');}
    for(const action of ['cancel','draw'])reject(await command(null,action,s.revision));
    eq((await success('my_secret',{},late)).phase,'not_enrolled');
    console.log('B07 reale: 0/1/2/3/30, 30 destinatari distinti, atomicità, concorrenza, privacy, Auth e tick pg_cron superati.');
  } finally {
    for(const [id,name]of created){const sim=await detail(id);await success('delete_simulation',{p_game_id:id,p_revision:sim.revision,p_confirmation:name});empty(id);}
    if(official)sql(`delete from fc_private.secret_commands where game_id='${official}';delete from fc_private.secret_roster where game_id='${official}';update fc_private.secret_state set revision=0,generation=0,scheduled_at=null,drawn_at=null,unlocked_at=null,attempted_at=null,schedule_error=null where game_id='${official}';update fc_private.game_config set enrollment_locked=false,registrations_open=true,registration_closes_at=clock_timestamp()+interval '1 hour' where game_id='${official}';`);
    sql("select cron.alter_job((select jobid from cron.job where jobname='fanta-claus-secret-santa'),active:=true)");
  }
  return checks;
}
