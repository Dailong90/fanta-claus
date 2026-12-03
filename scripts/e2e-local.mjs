import { chromium, expect as baseExpect } from '@playwright/test';
import { spawn,spawnSync } from 'node:child_process';
import { mkdirSync,cpSync } from 'node:fs';
import { resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { localRuntime,root } from './local-runtime.mjs';
import { localAuth } from './local-auth.mjs';
if(process.argv.length!==2) throw new Error('E2E soltanto locale, senza argomenti esterni.');
const runtime=localRuntime('test');
const expect=baseExpect.configure({timeout:30000});
let browser,server;let checks=0;const errors=[];
const eq=(actual,expected,label)=>{ assert.deepEqual(actual,expected,label);checks++; };
try {
  const prepared=spawnSync(process.execPath,[resolve(root,'scripts/prepare-local.mjs'),'test'],{ env:runtime.env,stdio:'pipe',encoding:'utf8',windowsHide:true });
  if(prepared.status!==0) throw new Error('Preparazione fixture E2E fallita. Esegui test:local prima di test:e2e.');
  const endpoints=runtime.status();const auth=localAuth(endpoints);
  // A fixed source snapshot prevents dev servers from rewriting the same next-env.d.ts
  // or reloading each other's tests while the personal app on port 3000 stays usable.
  const appRoot=resolve(root,'.local/e2e-app',randomUUID());mkdirSync(appRoot,{recursive:true});
  for(const name of ['src','public','package.json','next.config.ts','tsconfig.json']) cpSync(resolve(root,name),resolve(appRoot,name),{recursive:true});
  // The webserver receives only the fixed local public key; no production .env can win.
  server=spawn(process.execPath,[resolve(root,'node_modules/next/dist/bin/next'),'dev','--hostname','localhost','--port','3100'],{ env:{ ...runtime.appEnv(),FC_NEXT_DIST_DIR:'.next-e2e',FC_NEXT_WORKSPACE_ROOT:root },cwd:appRoot,stdio:'ignore',windowsHide:true });
  let ready=false;
  for(let i=0;i<90;i++) {
    if(server.exitCode!==null) throw new Error('Next E2E non avviato: controlla che la porta 3100 sia libera.');
    try { const response=await fetch(endpoints.appOrigin+'/api/edition',{signal:AbortSignal.timeout(2000)});if(response.status===200) { ready=true;break; } }catch{}
    await delay(500);
  }
  if(!ready) throw new Error('Next E2E non pronto sulla porta 3100.');
  browser=await chromium.launch({ channel:process.platform==='win32'?'msedge':undefined,headless:true,args:['--no-proxy-server'] });
  async function context() {
    const ctx=await browser.newContext({ viewport:{width:1280,height:900},reducedMotion:'reduce' });
    await ctx.route('**/*',route=>{ const url=new URL(route.request().url());return ['localhost','127.0.0.1'].includes(url.hostname)?route.continue():route.abort(); });
    const page=await ctx.newPage();page.setDefaultTimeout(45000);page.on('pageerror',error=>errors.push(error.message));
    page.on('console',msg=>{ if(msg.type()==='error' && !/Failed to load resource/.test(msg.text())) errors.push(msg.text()); });
    return {ctx,page};
  }
  async function login(page,email,register=false) {
    await page.goto(endpoints.appOrigin+'/login');
    if(register) await page.getByLabel('Crea un nuovo account').check();
    await page.getByLabel(/^Email\s*\*?$/).fill(email);
    const token=await auth.requestLink(email,register,async()=>{
      const pending=page.waitForResponse(r=>r.url().endsWith('/api/auth/magic-link') && r.request().method()==='POST');
      await page.getByRole('button',{name:'Invia link di accesso',exact:true}).click();
      const response=await pending;return {status:response.status()};
    });
    await page.goto(endpoints.appOrigin+'/auth/confirm?token_hash='+token+'&type=email');
    await page.getByRole('button',{name:'Conferma e accedi',exact:true}).click();
    await expect(page.getByRole('heading',{name:'Il tuo profilo',exact:true})).toBeVisible({timeout:30000});checks++;
    return token;
  }
  async function profile(page,firstName,lastName) {
    await page.getByLabel(/^Nome\s*\*?$/).fill(firstName);await page.getByLabel(/^Cognome\s*\*?$/).fill(lastName);
    await page.getByRole('button',{name:'Salva profilo',exact:true}).click();await expect(page.getByRole('status').filter({hasText:'Profilo salvato'})).toBeVisible();checks++;
  }
  async function accessToken(ctx) {
    const cookies=(await ctx.cookies()).filter(c=>/^sb-.*-auth-token(?:\.\d+)?$/.test(c.name)).sort((a,b)=>a.name.localeCompare(b.name));
    const value=decodeURIComponent(cookies.map(c=>c.value).join(''));
    return JSON.parse(Buffer.from(value.replace(/^base64-/,''),'base64url').toString()).access_token;
  }
  const admin=await context();const a=await context();const b=await context();const anon=await context();
  for(const method of ['GET','POST','PATCH','DELETE']) {
    const response=await anon.ctx.request.fetch(endpoints.appOrigin+'/api/admin/simulations',{method,data:method==='GET'?undefined:{ name:'forbidden' }});
    // Unsupported collection PATCH/DELETE are 405; implemented methods require Auth.
    eq(response.status(),['PATCH','DELETE'].includes(method)?405:401);
  }
  const tag=randomUUID().slice(0,8);const emailA=`browser-a-${tag}@example.test`;const emailB=`browser-b-${tag}@example.test`;
  const tokenA=await login(a.page,emailA,true);await profile(a.page,'Anna','Browser');
  const initialAccess=await accessToken(a.ctx);
  const initialExpiry=JSON.parse(Buffer.from(initialAccess.split('.')[1],'base64url').toString()).exp;
  eq((await (await a.ctx.request.get(endpoints.appOrigin+'/api/profile')).json()).participating,false,'account is separate from membership');
  await a.page.getByRole('radio',{name:'Renna',exact:true}).check();await a.page.getByRole('button',{name:'Salva profilo',exact:true}).click();await expect(a.page.getByRole('status').filter({hasText:'Profilo salvato'})).toBeVisible();
  await a.page.reload();await expect(a.page.getByRole('radio',{name:'Renna',exact:true})).toBeChecked();checks++;
  await a.page.getByRole('button',{name:'Iscriviti al 2026',exact:true}).click();await expect(a.page.getByText('Sei iscritto all’edizione 2026.',{exact:true})).toBeVisible();checks++;
  eq((await a.ctx.request.get(endpoints.appOrigin+'/api/admin/simulations')).status(),403);
  eq((await a.ctx.request.patch(endpoints.appOrigin+'/api/profile',{data:{avatarId:'elf',userId:'someone-else'}})).status(),400);
  eq((await a.ctx.request.post(endpoints.appOrigin+'/api/auth/confirm',{data:{tokenHash:tokenA}})).status(),400,'single-use link');
  await login(b.page,emailB,true);await profile(b.page,'Bruno','Browser');
  const meB=await (await b.ctx.request.get(endpoints.appOrigin+'/api/profile')).json();eq(meB.profile.firstName,'Bruno');eq(meB.participating,false);
  const replay=await anon.ctx.request.post(endpoints.appOrigin+'/api/auth/confirm',{data:{tokenHash:tokenA}});eq(replay.status(),400);
  await anon.page.goto(endpoints.appOrigin+'/auth/confirm?token_hash=invalid&next=https://evil.test');await expect(anon.page.getByText('Link scaduto o non valido.',{exact:true})).toBeVisible();checks++;
  const callback=await anon.ctx.request.get(endpoints.appOrigin+'/auth/callback?code=invalid&next=https://evil.test',{maxRedirects:0});eq(callback.headers().location,endpoints.appOrigin+'/login?error=invalid_link');
  await login(admin.page,'admin@example.test');
  await admin.page.getByRole('link',{name:'Amministrazione 2026',exact:true}).click();
  await admin.page.getByRole('link',{name:'Gestisci simulazioni',exact:true}).click();
  async function create(name) {
    await expect(admin.page.getByRole('heading',{name:'Simulazioni',exact:true})).toBeVisible();
    await admin.page.getByLabel(/^Nome simulazione\s*\*?$/).fill(name);await admin.page.getByRole('button',{name:'Crea simulazione',exact:true}).click();
    await expect(admin.page.getByRole('heading',{name,exact:true})).toBeVisible();checks++;
  }
  await create('Browser prima '+tag);const first=admin.page.url().split('/').pop();
  await admin.page.getByLabel('Congela tempo della simulazione',{exact:true}).check();
  await admin.page.getByLabel(/^Tempo simulato \(ora del dispositivo\)\s*\*?$/).fill('2026-12-01T12:00');
  await admin.page.getByLabel('Chiusura iscrizioni (ora del dispositivo)',{exact:true}).fill('2026-12-01T13:00');
  await admin.page.getByLabel('Iscrizioni aperte',{exact:true}).check();
  await admin.page.getByRole('button',{name:'Salva configurazione',exact:true}).click();
  await expect(admin.page.getByRole('status').filter({hasText:'Modifiche salvate'})).toBeVisible();
  await admin.page.getByLabel(/^Nome fittizio\s*\*?$/).fill('Elfo');await admin.page.getByLabel(/^Cognome fittizio\s*\*?$/).fill('Locale');
  await admin.page.getByRole('button',{name:'Aggiungi partecipante fittizio',exact:true}).click();await expect(admin.page.getByRole('link',{name:'Apri profilo di Elfo Locale',exact:true})).toBeVisible();checks++;
  await admin.page.reload();await expect(admin.page.getByRole('link',{name:'Apri profilo di Elfo Locale',exact:true})).toBeVisible();checks++;
  await admin.page.getByRole('button',{name:'Avanza di un giorno',exact:true}).click();
  await expect(admin.page.getByRole('alert').filter({hasText:/Iscrizioni chiuse · 1/})).toBeVisible();checks++;
  await admin.page.getByRole('link',{name:'Tutte le simulazioni',exact:true}).click();await create('Browser seconda '+tag);
  const second=admin.page.url().split('/').pop();
  await admin.page.getByRole('link',{name:'Tutte le simulazioni',exact:true}).click();await admin.page.getByRole('link',{name:'Browser prima '+tag,exact:true}).click();
  await admin.page.getByRole('button',{name:'Elimina simulazione',exact:true}).click();
  await expect(admin.page.getByRole('button',{name:'Conferma eliminazione',exact:true})).toBeDisabled();checks++;
  await admin.page.getByLabel('Conferma nome simulazione',{exact:true}).fill('Browser prima '+tag);await admin.page.getByRole('button',{name:'Conferma eliminazione',exact:true}).click();
  await expect(admin.page.getByRole('link',{name:'Browser seconda '+tag,exact:true})).toBeVisible();await expect(admin.page.getByRole('link',{name:'Browser prima '+tag,exact:true})).toHaveCount(0);checks+=2;
  eq((await admin.ctx.request.get(endpoints.appOrigin+'/api/admin/simulations/'+first)).status(),403);
  eq((await admin.ctx.request.get(endpoints.appOrigin+'/api/admin/simulations/'+second)).status(),200);
  // B07 uses the same controls, engine and reveal component for simulated and real members.
  const b07out=resolve(root,'.local/e2e');mkdirSync(b07out,{recursive:true});
  const dateInput=delta=>{const d=new Date(Date.now()+delta);return new Date(d.getTime()-d.getTimezoneOffset()*60_000).toISOString().slice(0,16);};
  async function confirmAction(page,name){await page.getByRole('button',{name,exact:true}).click();await page.getByRole('dialog').getByRole('button',{name:'Conferma',exact:true}).click();await expect(page.getByRole('dialog')).toHaveCount(0);checks++;}
  async function saveSimulation(){const persisted=admin.page.waitForResponse(r=>r.url().includes('/api/admin/simulations/')&&r.request().method()==='PATCH');await admin.page.getByRole('button',{name:'Salva configurazione',exact:true}).click();eq((await persisted).status(),200);await expect(admin.page.getByRole('status').filter({hasText:'Modifiche salvate'})).toBeVisible();}
  await create('Secret Santa 30 '+tag);const thirty=admin.page.url().split('/').pop();
  await admin.page.getByLabel('Chiusura iscrizioni (ora del dispositivo)',{exact:true}).fill(dateInput(3600_000));
  await admin.page.getByLabel('Iscrizioni aperte',{exact:true}).check();await saveSimulation();
  await admin.page.getByRole('button',{name:'Genera 30 partecipanti',exact:true}).click();
  await expect(admin.page.getByRole('link',{name:/^Apri profilo di /})).toHaveCount(30);checks++;
  await admin.page.getByLabel('Iscrizioni aperte',{exact:true}).uncheck();await saveSimulation();
  await admin.page.getByLabel('Data e ora del sorteggio (ora del dispositivo)',{exact:true}).fill(dateInput(7200_000));await admin.page.getByRole('button',{name:'Programma sorteggio',exact:true}).click();
  await expect(admin.page.getByText('Programmazione salvata.',{exact:true})).toBeVisible();checks++;
  await confirmAction(admin.page,'Avvia sorteggio');await expect(admin.page.getByText('30 assegnazioni · 0 autoassegnazioni',{exact:true})).toBeVisible();checks++;
  await confirmAction(admin.page,'Annulla sorteggio');await confirmAction(admin.page,'Avvia sorteggio');await confirmAction(admin.page,'Sblocca risultati');
  await admin.page.screenshot({path:resolve(b07out,'secret-admin-desktop.png'),fullPage:false});
  await admin.page.getByRole('link',{name:/^Apri profilo di /}).first().click();
  await expect(admin.page.getByRole('heading',{name:'Profilo simulato',exact:true})).toBeVisible();
  await admin.page.emulateMedia({reducedMotion:'no-preference'});await admin.page.setViewportSize({width:390,height:844});
  await expect(admin.page.getByRole('button',{name:'Scopri il destinatario',exact:true})).toBeVisible();await admin.page.screenshot({path:resolve(b07out,'secret-ready-mobile.png'),fullPage:true});
  const revealRequest=admin.page.waitForResponse(r=>r.url().includes('/participants/')&&r.url().endsWith('/secret-santa')&&r.request().method()==='POST');
  await admin.page.getByRole('button',{name:'Scopri il destinatario',exact:true}).focus();await admin.page.keyboard.press('Enter');
  const revealed=await(await revealRequest).json();eq(Object.keys(revealed).sort(),['phase','recipient','scheduledAt'],'reveal response has no mapping');
  await expect(admin.page.locator('[data-reveal-state="revealing"]')).toBeVisible();checks++;
  await expect(admin.page.locator('[data-reveal-state="revealed"]')).toBeVisible();await expect(admin.page.getByRole('heading',{name:revealed.recipient.firstName+' '+revealed.recipient.lastName,exact:true})).toBeFocused();checks++;
  eq(await admin.page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true,'mobile reveal has no overflow');await admin.page.screenshot({path:resolve(b07out,'secret-revealed-mobile.png'),fullPage:true});
  await admin.page.reload();await expect(admin.page.locator('[data-reveal-state="revealed"]')).toBeVisible();await expect(admin.page.getByRole('button',{name:'Scopri il destinatario',exact:true})).toHaveCount(0);checks++;
  const real=await(await a.ctx.request.get(endpoints.appOrigin+'/api/profile')).json();
  eq((await admin.ctx.request.get(endpoints.appOrigin+'/api/admin/simulations/'+thirty+'/participants/'+real.userId+'/secret-santa')).status(),403,'fixture path cannot reveal a real participant');
  const simState=await(await admin.ctx.request.get(endpoints.appOrigin+'/api/admin/simulations/'+thirty)).json();
  for(const person of simState.participants){const path=endpoints.appOrigin+'/api/admin/simulations/'+thirty+'/participants/'+person.id+'/secret-santa';const response=await admin.ctx.request.post(path,{data:{}});eq(response.status(),200);}
  const stats=await(await admin.ctx.request.get(endpoints.appOrigin+'/api/admin/simulations/'+thirty+'/secret-santa')).json();eq([stats.assignmentCount,stats.distinctRecipientCount,stats.selfAssignmentCount],[30,30,0]);
  await b.page.getByRole('button',{name:'Iscriviti al 2026',exact:true}).click();await expect(b.page.getByText('Sei iscritto all’edizione 2026.',{exact:true})).toBeVisible();
  await admin.page.goto(endpoints.appOrigin+'/admin');await admin.page.getByRole('button',{name:'Chiudi le iscrizioni',exact:true}).click();await admin.page.getByRole('button',{name:'Conferma chiusura',exact:true}).click();await expect(admin.page.getByRole('dialog')).toHaveCount(0);
  await confirmAction(admin.page,'Avvia sorteggio');
  const before=await(await a.ctx.request.get(endpoints.appOrigin+'/api/secret-santa')).json();eq(before.recipient,null,'official draw stays hidden before unlock');
  await confirmAction(admin.page,'Sblocca risultati');await a.page.reload();await a.page.setViewportSize({width:390,height:844});
  await expect(a.page.getByRole('button',{name:'Scopri il destinatario',exact:true})).toBeVisible();await a.page.getByRole('button',{name:'Scopri il destinatario',exact:true}).click();
  await expect(a.page.locator('[data-reveal-state="revealed"]')).toBeVisible();await expect(a.page.getByText('Mostra subito',{exact:true})).toHaveCount(0);checks++;
  const officialReveal=await(await a.ctx.request.get(endpoints.appOrigin+'/api/secret-santa')).json();eq(officialReveal.phase,'revealed');eq(Object.keys(officialReveal.recipient).sort(),['avatarId','firstName','lastName']);
  eq((await b.ctx.request.get(endpoints.appOrigin+'/api/secret-santa?userId='+real.userId)).status(),400,'personal API refuses another identity');
  await a.page.reload();await expect(a.page.locator('[data-reveal-state="revealed"]')).toBeVisible();eq((await(await a.ctx.request.get(endpoints.appOrigin+'/api/secret-santa')).json()).recipient,officialReveal.recipient);
  await a.page.screenshot({path:resolve(b07out,'official-profile-mobile.png'),fullPage:true});
  await admin.page.getByRole('link',{name:'Gestisci simulazioni',exact:true}).click();await admin.page.getByRole('link',{name:'Secret Santa 30 '+tag,exact:true}).click();await admin.page.getByRole('button',{name:'Elimina simulazione',exact:true}).click();await admin.page.getByLabel('Conferma nome simulazione',{exact:true}).fill('Secret Santa 30 '+tag);await admin.page.getByRole('button',{name:'Conferma eliminazione',exact:true}).click();await expect(admin.page.getByRole('link',{name:'Secret Santa 30 '+tag,exact:true})).toHaveCount(0);eq((await admin.ctx.request.get(endpoints.appOrigin+'/api/admin/simulations/'+second)).status(),200,'another simulation survives');
  const cookies=await admin.ctx.cookies();eq(cookies.filter(c=>/^sb-/.test(c.name)).every(c=>c.httpOnly && c.sameSite==='Lax'),true,'HttpOnly session');
  const close=await admin.ctx.request.patch(endpoints.appOrigin+'/api/admin/edition',{data:{open:false,closesAt:null}});eq(close.status(),200);
  eq((await b.ctx.request.post(endpoints.appOrigin+'/api/enrollment',{data:{}})).status(),200,'already enrolled retry remains idempotent');
  eq((await anon.ctx.request.post(endpoints.appOrigin+'/api/auth/magic-link',{data:{email:`closed-${tag}@example.test`,intent:'register'}})).status(),403);
  console.log('E2E: Auth, profili, iscrizioni, simulazioni e cancellazione selettiva superati. Verifico refresh dopo scadenza JWT reale.');
  // PostgREST 16 allows 30 seconds of clock skew. Test beyond that documented boundary.
  while(Date.now()<initialExpiry*1000+35_000) await delay(Math.min(15_000,initialExpiry*1000+35_000-Date.now()));
  await a.page.reload();await expect(a.page.getByText('Anna Browser',{exact:true})).toBeVisible();
  eq((await accessToken(a.ctx))!==initialAccess,true,'SSR rotates the expired real session');
  eq((await auth.rpc('my_account',{},initialAccess)).status,401,'expired signed JWT rejected by Data API');
  await a.page.getByRole('button',{name:'Esci',exact:true}).last().click();await expect(a.page.getByRole('heading',{name:'Accedi con la tua email',exact:true})).toBeVisible();
  eq((await a.ctx.request.get(endpoints.appOrigin+'/api/profile')).status(),401);
  await login(a.page,emailA);await expect(a.page.getByText('Sei iscritto all’edizione 2026.',{exact:true})).toBeVisible();checks++;
  await expect(a.page.locator('[data-reveal-state="revealed"]')).toBeVisible();eq((await(await a.ctx.request.get(endpoints.appOrigin+'/api/secret-santa')).json()).recipient,officialReveal.recipient,'same recipient after logout and a new Magic Link');
  await a.page.goto(endpoints.appOrigin+'/');await a.page.getByRole('link',{name:'Vai al profilo',exact:true}).click();await expect(a.page.getByText('Anna Browser',{exact:true})).toBeVisible();checks++;
  const out=resolve(root,'.local/e2e');mkdirSync(out,{recursive:true});await admin.page.screenshot({path:resolve(out,'simulations.png'),fullPage:true,caret:'initial'});await a.page.screenshot({path:resolve(out,'profile.png'),fullPage:true,caret:'initial'});
  await admin.page.setViewportSize({width:390,height:844});await admin.page.reload();
  await expect(admin.page.getByLabel(/^Nome simulazione\s*\*?$/)).toBeEnabled();
  eq(await admin.page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true,'mobile simulation list has no horizontal overflow');
  await admin.page.screenshot({path:resolve(out,'simulations-mobile.png'),fullPage:true,caret:'initial'});
  eq(runtime.sql('select count(*) from fc_private.editions where activated_at is not null'),'0','official never activated by local rehearsal');
  eq(errors.length,0,'no browser runtime or hydration errors');
  console.log(`Browser E2E reale (Playwright/Edge, GoTrue/Mailpit/PostgREST/Next): ${checks} controlli superati. Screenshot in .local/e2e.`);
} catch(error) {
  if(errors.length) console.error('Errori browser:', errors.map(e=>e.replace(/token_hash=[^&\s)]+/g,'token_hash=[omesso]').slice(0,1000)));
  if(browser) {
    const out=resolve(root,'.local/e2e');mkdirSync(out,{recursive:true});
    for(const [i,ctx] of browser.contexts().entries()) { const page=ctx.pages()[0]; if(page) await page.screenshot({path:resolve(out,`failure-${i}.png`),fullPage:true,caret:'initial'}).catch(()=>{}); }
  }
  console.error(String(error.stack ?? error).replace(/token_hash=[^&\s)]+/g,'token_hash=[omesso]'));process.exitCode=1;
} finally {
  await browser?.close();
  if(server?.pid) {
    if(process.platform==='win32') spawnSync('taskkill',['/pid',String(server.pid),'/T','/F'],{stdio:'ignore',windowsHide:true});else server.kill('SIGTERM');
  }
}
