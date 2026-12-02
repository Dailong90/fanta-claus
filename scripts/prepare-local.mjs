import { localRuntime } from './local-runtime.mjs';
import { localAuth } from './local-auth.mjs';
const mode = process.argv[2] ?? 'dev';
if (process.argv.length>3) throw new Error('Uso: npm run local:prepare [dev|test].');
const runtime = localRuntime(mode);
try {
  const endpoints = runtime.status(); const { call,rpc,requestLink } = localAuth(endpoints);
  runtime.sql(`begin;
    do $$ begin
      if exists(select 1 from fc_private.editions where activated_at is not null) or exists(select 1 from fc_private.game_config where enrollment_locked) then raise exception 'Fixture richiede ufficiale inattiva e non bloccata'; end if;
    end $$;
    insert into fc_private.local_rehearsal values(true,clock_timestamp()+interval '7 days') on conflict(singleton) do update set expires_at=excluded.expires_at;
    update fc_private.game_config c set registrations_open=true,registration_closes_at=clock_timestamp()+interval '7 days' from fc_private.games g where g.id=c.game_id and g.kind='official' and g.edition_id=2026;
    commit;`);
  const email = 'admin@example.test';
  const token = await requestLink(email,true);
  const verified = await call('/auth/v1/verify',{ token_hash:token,type:'email' });
  if (verified.status!==200) throw new Error('Conferma email admin locale fallita.');
  const session=verified.data;
  const account = await rpc('my_account',{},session.access_token);
  if (account.status!==200) throw new Error('Lettura account locale fallita.');
  if (!account.data.profile) {
    const profile = await rpc('create_profile',{ p_first_name:'Admin',p_last_name:'Collaudo',p_avatar_id:'santa' },session.access_token);
    if (profile.status!==200) throw new Error('Creazione profilo admin locale fallita.');
  }
  if (!/^[0-9a-f-]{36}$/.test(session.user.id)) throw new Error('UUID Auth locale inatteso.');
  runtime.sql(`call fc_private.set_edition_admin('${session.user.id}',2026,true);`);
  if ((await rpc('join_current_edition',{},session.access_token)).status!==200) throw new Error('Iscrizione admin locale fallita.');
  await call('/auth/v1/logout?scope=local',undefined,session.access_token);
  console.log(`Collaudo ${runtime.project} abilitato per 7 giorni. Ufficiale inattiva.\nAdmin: ${email} (nessuna password). Richiedi un nuovo Magic Link in ${endpoints.appOrigin}/login e aprilo da ${endpoints.mailUrl}.\nUtenti A/B: crea utente.a@example.test e utente.b@example.test dal form pubblico; completa il profilo e conferma l’iscrizione.\nIl comando non elimina account, simulazioni o storico. Ripetilo per rinnovare la finestra locale.`);
} catch (error) { console.error(error.message); process.exitCode=1; }
