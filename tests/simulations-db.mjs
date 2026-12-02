export async function simulationsDb({ db, actor, root, scalar, check, fails, ids, official }) {
  for (const [role,uid] of [['anon',''],['authenticated',ids.a],['authenticated',ids.b]]) {
    await actor(role,uid); await fails('select fc_api.list_simulations()','42501'); await fails("select fc_api.create_simulation('forbidden')",'42501');
  }
  await actor('authenticated',ids.admin2);
  const one = await scalar("select fc_api.create_simulation('First simulation') as value");
  const two = await scalar("select fc_api.create_simulation('Second simulation') as value");
  const detail = id=>scalar('select fc_api.simulation_detail($1) as value',[id]);
  check(one.phase,'setup'); check(one.participants,[]); check(one.id===two.id,false);
  await fails('select fc_api.simulation_detail($1)','42501',[official]);
  await fails("select fc_api.configure_simulation($1,0,'Attack',true,now()+interval '1 hour',null)",'42501',[official]);
  await fails("select fc_api.delete_simulation($1,0,'Official')",'42501',[official]);
  await fails("select fc_api.simulation_participant($1,0,'create',null,'Fiction','One','santa')",'42501',[one.id]);
  const now='2026-12-01T12:00:00Z'; const deadline='2026-12-01T13:00:00Z';
  const configured=await scalar("select fc_api.configure_simulation($1,0,'First simulation',true,$2,$3) as value",[one.id,deadline,now]);
  check(configured.phase,'registration_open'); check(configured.revision,1);
  await fails("select fc_api.configure_simulation($1,0,'Lost update',false,null,null)",'PT409',[one.id]);
  check((await detail(one.id)).name,'First simulation');
  await fails("select fc_api.simulation_participant($1,1,'create',null,'Fake','User','evil')",'23514',[one.id]);
  check((await detail(one.id)).revision,1,'rejection does not change revision');
  const withParticipant=await scalar("select fc_api.simulation_participant($1,1,'create',null,'Fake','One','elf') as value",[one.id]);
  const p=withParticipant.participants[0]; check(withParticipant.participants.length,1);
  await actor('authenticated',p.id); await fails('select fc_api.my_account()','42501'); await fails('select fc_api.list_simulations()','42501');
  await actor('authenticated',ids.a); await fails('select fc_api.simulation_detail($1)','42501',[one.id]);
  await actor('authenticated',ids.admin2);
  await fails("select fc_api.simulation_participant($1,0,'update',$2,'Attack','Other','santa')",'42501',[two.id,p.id]);
  await fails("select fc_api.simulation_participant($1,0,'delete',$2,null,null,null)",'42501',[two.id,p.id]);
  check((await detail(two.id)).revision,0,'cross-simulation mutation rolled back');
  const edit=await scalar("select fc_api.simulation_participant($1,2,'update',$2,'Corrected','One','snowman') as value",[one.id,p.id]);
  check(edit.participants[0].firstName,'Corrected');
  const closed=await scalar("select fc_api.configure_simulation($1,3,'First simulation',true,$2,$2) as value",[one.id,deadline]);
  check(closed.phase,'registration_closed','exact deadline closes enrollment');
  await fails("select fc_api.simulation_participant($1,4,'create',null,'Late','User','santa')",'42501',[one.id]);
  check((await detail(two.id)).frozenAt,null,'other clock unchanged');
  await root();
  check(await scalar('select count(*)::int as value from auth.users where id=$1',[p.id]),0,'no fictional Auth account');
  check(await scalar('select count(*)::int as value from fc_private.game_roster($1)',[one.id]),1,'shared scoped roster');
  check(await scalar('select fc_private.game_now($1)>clock_timestamp()-interval \'1 second\' as value',[official]),true,'official clock is real');
  await db.exec("insert into fc_private.games(edition_id,kind) values(2027,'simulation');");
  const foreign=await scalar("select id as value from fc_private.games where edition_id=2027 and kind='simulation' limit 1");
  await db.query("insert into fc_private.simulations(game_id,edition_id,name,created_by) values($1,2027,'Foreign',$2)",[foreign,ids.admin2]);
  await actor('authenticated',ids.admin2); await fails('select fc_api.simulation_detail($1)','42501',[foreign]);
  await fails("select fc_api.delete_simulation($1,4,'wrong')",'22023',[one.id]);
  await db.query("select fc_api.delete_simulation($1,4,'First simulation')",[one.id]);
  await fails('select fc_api.simulation_detail($1)','42501',[one.id]);
  check((await detail(two.id)).name,'Second simulation','selective deletion');
  await root(); check(await scalar('select count(*)::int as value from fc_private.simulation_participants where game_id=$1',[one.id]),0);
  for (const role of ['anon','authenticated','service_role']) for (const table of ['simulations','simulation_participants','local_rehearsal']) {
    await actor(role,ids.admin2); await fails(`select * from fc_private.${table}`,'42501'); await fails(`delete from fc_private.${table}`,'42501');
  }
  await root();
}
