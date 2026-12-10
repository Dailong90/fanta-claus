// Production Next UI -> real Route Handlers -> loopback Auth fixture -> PostgreSQL/PGlite.
// No external target, credentials, email, Docker or hosted writes.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { spawn,spawnSync } from 'node:child_process';
import { cpSync,mkdirSync,readFileSync,writeFileSync,symlinkSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { randomUUID,createHash } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { SignJWT } from 'jose';
import { chromium,expect } from '@playwright/test';
import { PGlite } from '@electric-sql/pglite';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';
import { authFixture,migrationSources } from '../tests/avatars-db.mjs';
if(process.argv.length>3 || (process.argv[2] && !['build','probe-before','probe-after'].includes(process.argv[2])))throw new Error('Unsupported isolated test option.');
const probe=process.argv[2]?.startsWith('probe-')??false;
const root=resolve(import.meta.dirname,'..'),work=resolve(root,'.local/fanta-work');mkdirSync(work,{recursive:true});
const inert={...process.env,NEXT_TELEMETRY_DISABLED:'1',APP_ORIGIN:'http://localhost:3000',SUPABASE_URL:'http://127.0.0.1:9',NEXT_PUBLIC_SUPABASE_URL:'http://127.0.0.1:9',SUPABASE_PUBLISHABLE_KEY:'isolated-fanta-placeholder',NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:'isolated-fanta-placeholder',NEXT_PUBLIC_SUPABASE_ANON_KEY:'isolated-fanta-placeholder',SUPABASE_SERVICE_ROLE_KEY:'isolated-unused',SESSION_SECRET:'isolated-unused-at-least-32-bytes',FC_NEXT_WORKSPACE_ROOT:root,FC_NEXT_DIST_DIR:'.next'};
if(process.argv[2]==='build'){
  const source=resolve(work,'app-'+randomUUID());mkdirSync(source,{recursive:true});
  for(const name of ['src','public','package.json','package-lock.json','next.config.ts','tsconfig.json'])cpSync(resolve(root,name),resolve(source,name),{recursive:true});
  symlinkSync(resolve(root,'node_modules'),resolve(source,'node_modules'),'junction');
  const r=spawnSync(process.execPath,[resolve(root,'node_modules/next/dist/bin/next'),'build'],{cwd:source,env:inert,stdio:'inherit',windowsHide:true});
  if(r.status!==0)process.exit(r.status??1);
  writeFileSync(resolve(work,'build.json'),JSON.stringify({source,createdAt:new Date().toISOString()}));process.exit(0);
}
const {source}=JSON.parse(readFileSync(resolve(work,'build.json'),'utf8'));
const db=new PGlite({extensions:{pgcrypto}});const uid=n=>n===1?'c673253e-8eff-47da-a031-f24dfc976202':`96000000-0000-0000-0000-${String(n).padStart(12,'0')}`;
const value=async(sql,args)=>(await db.query(sql,args)).rows[0]?.value;
await db.exec(authFixture);await db.exec(await readFile(new URL('../tests/sql/legacy-fixture.sql',import.meta.url),'utf8'));
for(const m of await migrationSources())await db.exec(m.sql);
for(let n=1;n<=35;n++){
  await db.query('insert into fc_private.auth_bootstrap values($1,clock_timestamp()+interval \'1 hour\')',[`fanta-browser-${n}@example.test`]);
  await db.query('insert into auth.users(id,email,email_confirmed_at)values($1,$2,now())',[uid(n),`fanta-browser-${n}@example.test`]);
  await db.query("select set_config('request.jwt.claim.sub',$1,false)",[uid(n)]);await db.exec('set role authenticated');
  await db.query("select fc_api.create_profile($1,$2,null)",[n===1?'Luca':`Collega ${String(n).padStart(2,'0')}`,n===1?'Garofalo':'Prova']);await db.exec('reset role');
}
for(const n of [1,34])await db.query('call fc_private.set_edition_admin($1,2026,true)',[uid(n)]);
const official=await value("select id as value from fc_private.games where kind='official'");
await db.exec('update fc_private.editions set activated_at=clock_timestamp() where id=2026');
for(let n=1;n<=33;n++)await db.query('insert into fc_private.participations(game_id,edition_id,user_id)values($1,2026,$2)',[official,uid(n)]);
await db.query('select fc_private.execute_secret_draw($1)',[official]);
// Persist an already discovered recipient in the isolated fixture, before its fingerprint.
await db.query('update fc_private.secret_state set unlocked_at=clock_timestamp() where game_id=$1',[official]);
await db.query("select set_config('request.jwt.claim.sub',$1,false)",[uid(1)]);await db.exec('set role authenticated');
await db.query('select fc_api.reveal_my_secret()');await db.exec('reset role');
const fingerprint=async()=>{const out={};for(const table of ['profiles','participations','edition_admins','editions','secret_assignments','secret_roster','secret_reveals'])out[table]=await value(`select md5(coalesce(string_agg(to_jsonb(t)::text,'' order by to_jsonb(t)::text),'')) as value from fc_private.${table} t`);out.legacy=await value("select md5(string_agg(to_jsonb(t)::text,'' order by to_jsonb(t)::text)) as value from public.gifts t");return out;};
const before=await fingerprint(),tokens=new Map(),refreshes=new Map();let queue=Promise.resolve(),failNext=false;
const who={admin:1,otheradmin:34,user:35};
async function session(n){const access_token=await new SignJWT({role:'authenticated',email:`fanta-browser-${n}@example.test`}).setSubject(uid(n)).setIssuedAt().setExpirationTime('1h').setProtectedHeader({alg:'HS256'}).sign(new TextEncoder().encode('isolated-fanta-browser-token-never-production'));const refresh_token=randomUUID();tokens.set(access_token,n);refreshes.set(refresh_token,n);return{access_token,refresh_token,expires_in:3600,token_type:'bearer',user:user(n)};}
function user(n){return{id:uid(n),email:`fanta-browser-${n}@example.test`,email_confirmed_at:'2026-12-09T00:00:00Z',role:'authenticated',aud:'authenticated',created_at:'2026-12-09T00:00:00Z'};}
const allowed=new Set(['edition_status','my_account','my_simulations','my_pending_simulation_invitation','my_secret','my_secret_home','available_avatars','set_avatar','admin_participants','admin_registration','secret_admin_status','gift_delivery_status','set_gift_delivery','fanta_list','fanta_create','fanta_detail','fanta_command','fanta_delete']);
const gateway=createServer(async(req,res)=>{
  const respond=(status,json)=>{res.writeHead(status,{'content-type':'application/json'});res.end(JSON.stringify(json));};
  try{
    let raw='';for await(const chunk of req)raw+=chunk;const body=raw?JSON.parse(raw):{};const path=new URL(req.url,'http://127.0.0.1').pathname;
    const n=tokens.get(req.headers.authorization?.replace(/^Bearer /,''));
    if(path==='/auth/v1/verify'){const actor=who[body.token_hash];return respond(actor?200:400,actor?await session(actor):{code:'bad_otp'});}
    if(path==='/auth/v1/user')return respond(n?200:401,n?user(n):{code:'bad_jwt'});
    if(path==='/auth/v1/token'){const actor=refreshes.get(body.refresh_token);return respond(actor?200:401,actor?await session(actor):{});}
    const name=path.split('/').at(-1);if(!allowed.has(name))return respond(404,{code:'missing_fixture_rpc'});
    const keys=Object.keys(body);if(!keys.every(k=>/^p_[a-z_]+$/.test(k)))return respond(400,{code:'invalid_fixture_argument'});
    const run=queue.then(async()=>{await db.exec('reset role');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[n?uid(n):'']);await db.exec(`set role ${n?'authenticated':'anon'}`);
      try{if(failNext && name==='fanta_command'){failNext=false;return respond(409,{code:'PT409'});}const data=await value(`select fc_api.${name}(${keys.map((k,i)=>`${k} => $${i+1}`).join(',')}) as value`,keys.map(k=>body[k]));respond(200,data??null);}
      catch(e){respond(e.code==='42501'?403:400,{code:e.code??'fixture_error'});}finally{await db.exec('reset role');}});
    queue=run.catch(()=>{});await run;
  }catch{respond(500,{code:'fixture_failure'});}
});
async function listen(s){s.listen(0,'127.0.0.1');await once(s,'listening');return s.address().port;}
const dbPort=await listen(gateway),reservation=createServer();const port=await listen(reservation);await new Promise(r=>reservation.close(r));const origin=`http://localhost:${port}`;
const app=spawn(process.execPath,[resolve(root,'node_modules/next/dist/bin/next'),'start','-H','localhost','-p',String(port)],{cwd:source,env:{...inert,APP_ORIGIN:origin,SUPABASE_URL:`http://127.0.0.1:${dbPort}`,NEXT_PUBLIC_SUPABASE_URL:`http://127.0.0.1:${dbPort}`},windowsHide:true,stdio:['ignore','pipe','pipe']});
let logs='',browser,checks=0;const errors=[];const eq=(a,b,label)=>{assert.deepEqual(a,b,label);checks++;};app.stdout.on('data',v=>logs=(logs+v).slice(-2000));app.stderr.on('data',v=>logs=(logs+v).slice(-2000));
try{
  let ready=false;for(let i=0;i<80;i++){try{if((await fetch(origin+'/login')).status===200){ready=true;break;}}catch{}await delay(250);}assert.ok(ready,logs);
  browser=await chromium.launch({channel:process.platform==='win32'?'msedge':undefined,headless:true,args:['--no-proxy-server']});
  async function context(actor){const c=await browser.newContext({reducedMotion:'reduce',hasTouch:true,timezoneId:'Europe/Rome'});await c.route('**/*',route=>['localhost','127.0.0.1'].includes(new URL(route.request().url()).hostname)?route.continue():route.abort());const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));
    if(actor){await p.goto(origin+'/auth/confirm?token_hash='+actor+'&type=email');await p.getByRole('button',{name:'Conferma e accedi'}).click();await expect(p).toHaveURL(origin+'/profilo');await expect(p.getByRole('main')).toBeVisible();checks++;}return{c,p};}
  const owner=await context('admin'),other=await context('otheradmin'),ordinary=await context('user'),anon=await context();let revealPosts=0;
  owner.p.on('request',req=>{if(req.method()==='POST'&&new URL(req.url()).pathname==='/api/secret-santa')revealPosts++;});
  for(const width of probe?[390]:[320,390,1280]){
    const p=owner.p;await p.setViewportSize({width,height:900});await p.goto(origin+'/admin/fanta');await p.getByLabel('Nome simulazione').fill('Prova '+width);await p.getByRole('button',{name:'Crea simulazione Fanta'}).click();await expect(p.getByRole('tab',{name:'Squadre',exact:true})).toBeVisible();
    const game=p.url().split('/').at(-1);const api='/api/admin/fanta/'+game;
    if(probe){
      await p.goto(origin+'/profilo/squadra');await p.emulateMedia({reducedMotion:'no-preference'});
      await p.route('**'+api,async route=>{if(route.request().method()!=='PATCH')return route.continue();const response=await route.fetch();await delay(1200);await route.fulfill({response});});
      await p.getByRole('button',{name:'Aggiungi Collega 02 Prova'}).scrollIntoViewIfNeeded();
      await p.evaluate(()=>{window.selectionProbe={start:performance.now(),selected:null,flight:null};new MutationObserver(()=>{const t=performance.now()-window.selectionProbe.start;if(window.selectionProbe.selected===null&&document.querySelector('button[aria-label="Rimuovi Collega 02 Prova"]'))window.selectionProbe.selected=t;if(window.selectionProbe.flight===null&&document.querySelector('img[class*="flying-portrait"]'))window.selectionProbe.flight=t;}).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['aria-label']});});
      await p.evaluate(()=>{window.selectionProbe.painted=[];function sample(){const img=document.querySelector('img[class*="flying-portrait"]'),animation=img?.getAnimations()[0];if(img?.complete&&img.naturalWidth>0&&animation?.playState==='running'){const box=img.getBoundingClientRect();if(box.bottom>0&&box.top<innerHeight)window.selectionProbe.painted.push({elapsed:performance.now()-window.selectionProbe.start,animationMs:Number(animation.currentTime)});}if(performance.now()-window.selectionProbe.start<5000)requestAnimationFrame(sample);}requestAnimationFrame(sample);});
      await p.getByRole('button',{name:'Aggiungi Collega 02 Prova'}).tap();await delay(100);
      const secondEnabled=await p.getByRole('button',{name:'Aggiungi Collega 03 Prova'}).isEnabled();
      if(process.argv[2]==='probe-after'){
        eq(secondEnabled,true,'second touch stays available during the first save');
        await p.getByRole('button',{name:'Aggiungi Collega 03 Prova'}).tap();await p.getByRole('button',{name:'Aggiungi Collega 04 Prova'}).tap();
        await expect(p.getByRole('button',{name:'Rimuovi Collega 04 Prova'})).toBeVisible();checks++;
      }
      await expect(p.getByRole('button',{name:'Rimuovi Collega 02 Prova'})).toBeEnabled();await expect(p.getByRole('main')).toHaveAttribute('aria-busy','false');await delay(550);
      const timing=await p.evaluate(()=>window.selectionProbe);const result={injectedResponseDelayMs:1200,selectionMs:timing.selected,flightMs:timing.flight,secondEnabledAfter100ms:secondEnabled};
      result.decodedFlightFrames=timing.painted.length;result.firstDecodedAnimationMs=timing.painted[0]?.animationMs;result.lastDecodedAnimationMs=timing.painted.at(-1)?.animationMs;
      if(process.argv[2]==='probe-after'){eq(timing.painted.length>=8,true,'flight has decoded pixels across multiple frames');eq(timing.painted[0].animationMs<100,true,'flight is visible from its initial frames');eq(timing.painted.some(frame=>frame.animationMs>400),true,'flight remains visible through its final frames');}
      if(process.argv[2]==='probe-after'){eq(timing.selected<600,true,'selection feedback arrives before the delayed save');eq(timing.flight<600,true,'flight starts before the delayed save');}
      writeFileSync(resolve(work,`selection-${process.argv[2]}.json`),JSON.stringify(result,null,2));console.log(JSON.stringify(result));
      const current=await(await owner.c.request.get(origin+api)).json();if(process.argv[2]==='probe-after')eq(current.teams.find(t=>t.ownerId===current.participants.find(p=>p.firstName==='Luca').id).members.length,3,'all fast touches persist');eq((await owner.c.request.delete(origin+api,{data:{revision:current.revision,confirmation:'Prova '+width}})).status(),200,'probe trial cleanup');continue;
    }
    for(const [ctx,status] of [[other,403],[ordinary,403],[anon,401]]){eq((await ctx.c.request.get(origin+api)).status(),status,'private API authorization');}
    eq(await (await other.c.request.get(origin+'/api/admin/fanta')).json(),[],'other admin list is empty');

    await expect(p.getByRole('checkbox')).toHaveCount(32);checks++;
    await expect(p.getByRole('checkbox',{name:'Luca Garofalo',exact:true})).toHaveCount(0);checks++;
    await expect(p.locator('[data-team-album]')).toHaveCount(0);checks++;
    for(const ctx of [other,ordinary]){
      await ctx.p.goto(origin+'/profilo/squadra');eq(new URL(ctx.p.url()).pathname,'/profilo','preview restricted to verified Luca admin');
      await expect(ctx.p.getByRole('link',{name:'La tua squadra',exact:true})).toHaveCount(0);checks++;
      await expect(ctx.p.locator('[data-profile-team-header]')).toHaveCount(0);await expect(ctx.p.getByRole('banner')).toHaveCount(1);checks++;
      await expect(ctx.p.locator('[data-gift-delivery-countdown]')).toHaveCount(0);checks++;
    }
    await other.p.goto(origin+'/admin');await expect(other.p.locator('[data-delivery-preview-editor]')).toHaveCount(0);checks++;
    await anon.p.goto(origin+'/profilo/squadra');eq(new URL(anon.p.url()).pathname,'/login','preview requires login');
    async function profileHero(empty,suffix){
      const wrapper=p.locator('[data-profile-team-header]'),nav=wrapper.locator(':scope > header'),formation=wrapper.locator('[data-profile-formation]');
      await expect(wrapper).toHaveCount(1);await expect(p.getByRole('banner')).toHaveCount(1);checks++;
      await expect(nav.getByText('Luca',{exact:true})).toBeVisible();await expect(nav.getByText('Garofalo',{exact:true})).toBeVisible();checks++;
      await expect(p.getByRole('button',{name:'Cambia avatar',exact:true})).toHaveCount(1);await expect(nav.getByRole('button',{name:'Cambia avatar',exact:true})).toBeVisible();checks++;
      await expect(p.getByRole('main').getByText('fanta-browser-1@example.test',{exact:true})).toHaveCount(0);checks++;
      await expect(p.getByRole('heading',{name:'Il tuo profilo',exact:true})).toHaveCount(0);await expect(p.getByText('Fanta Claus · 2026',{exact:true})).toHaveCount(0);checks++;
      await expect(p.getByRole('heading',{name:'Luca Garofalo',exact:true})).toHaveCount(0);checks++;
      await expect(formation.locator('[data-empty="true"]')).toHaveCount(empty?7:0);checks++;
      if(!empty){await expect(formation.locator('[data-cast-id]')).toHaveCount(7);checks++;}
      const action=wrapper.getByRole('link',{name:empty?'Crea squadra':'Modifica squadra',exact:true});await expect(action).toBeVisible();checks++;
      eq(await nav.evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(185, 28, 28)','profile navbar uses the hero red');
      eq(await formation.evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(185, 28, 28)','profile formation is opaque red');
      const navBox=await nav.boundingBox(),heroBox=await formation.boundingBox(),actionBox=await action.boundingBox();
      eq(actionBox.height>=44,true,'profile action has a full touch target');
      eq(Math.round(heroBox.y-navBox.y-navBox.height),0,'navbar and hero join without a strip');
      eq(Math.round(actionBox.x+actionBox.width/2-heroBox.x-heroBox.width/2),0,'profile action is centered inside the red hero');
      eq(await action.evaluate(el=>getComputedStyle(el).backgroundImage.includes('linear-gradient')),true,'profile action uses the themed gradient');
      const documentBottom=await wrapper.evaluate(el=>el.getBoundingClientRect().bottom+scrollY);
      await p.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));
      await expect.poll(()=>wrapper.evaluate((el,original)=>scrollY>0&&Math.abs(el.getBoundingClientRect().bottom+scrollY-original)<2,documentBottom)).toBe(true);checks++;
      const scrolled=await wrapper.boundingBox();eq(Math.round(scrolled.x),0,'profile hero starts at viewport left');eq(Math.round(scrolled.width),width,'profile hero fills viewport');
      eq(await wrapper.evaluate(el=>getComputedStyle(el).position),'relative','profile hero scrolls with the page');
      await p.screenshot({path:resolve(work,`Profilo-scroll-${suffix}-${width}.png`)});
      eq(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'profile has no horizontal overflow');
      await p.evaluate(()=>window.scrollTo(0,0));
      if(width<900&&suffix==='vuota'){
        await p.getByRole('button',{name:'Apri menu'}).click();const menu=p.getByRole('navigation',{name:'Menu'});await expect(menu).toBeVisible();
        await expect(menu.getByRole('link',{name:'Profilo',exact:true})).toBeVisible();checks++;
        eq(await menu.getByRole('link',{name:'Home',exact:true}).evaluate(el=>getComputedStyle(el).color==='rgb(255, 247, 247)'),false,'drawer keeps readable text on its light background');
        await p.getByRole('button',{name:'Chiudi menu'}).click();await expect(menu).toHaveCount(0);await expect(p.locator('.MuiDrawer-root')).toHaveCount(0);
      }
      await p.screenshot({path:resolve(work,`Profilo-hero-${suffix}-${width}.png`)});
    }
    await p.goto(origin+'/profilo');await profileHero(true,'vuota');
    await expect(p.locator('[data-delivery-game]')).toHaveAttribute('data-delivery-game',official);checks++;
    await expect(p.getByLabel('Scadenza non impostata')).toBeVisible();checks++;
    await p.locator('[data-gift-delivery-countdown]').screenshot({path:resolve(work,`Consegna-vuota-${width}.png`)});
    await p.goto(origin+'/admin');const preview=p.locator('[data-delivery-preview-editor]');await expect(preview).toHaveAttribute('data-delivery-preview-editor',official);checks++;
    const example=new Date(Date.now()+86400000+3*3600000),localExample=new Date(example.getTime()-example.getTimezoneOffset()*60000).toISOString().slice(0,16);
    await expect(preview.getByLabel('Termine consegna regalo (ora del dispositivo)')).toBeEnabled();await preview.getByLabel('Termine consegna regalo (ora del dispositivo)').fill(localExample);await preview.getByRole('button',{name:'Salva scadenza'}).click();await expect(preview.getByRole('status')).toContainText('Scadenza salvata.');checks++;
    const secondDevice=await context('admin');await secondDevice.p.setViewportSize({width:390,height:900});await expect(secondDevice.p.locator('[data-gift-delivery-countdown] time')).toHaveAttribute('datetime',new Date(localExample).toISOString());checks++;eq(await secondDevice.p.evaluate(()=>localStorage.getItem('fc-gift-delivery-preview-v1:'+document.querySelector('[data-delivery-game]').getAttribute('data-delivery-game'))),null,'second device sees real saved deadline without local preview data');await secondDevice.c.close();
    for(const [ctx,http]of [[other,403],[ordinary,403],[anon,401]]){eq((await ctx.c.request.get(origin+'/api/admin/secret-santa/delivery')).status(),http,'delivery configuration remains private');}
    await p.goto(origin+'/profilo');await expect(p.locator('[data-gift-delivery-countdown] time')).toHaveAttribute('datetime',new Date(localExample).toISOString());checks++;
    await expect.poll(()=>p.locator('[data-gift-delivery-countdown] dd').first().textContent()).toBe('01');checks++;
    const countdownBox=await p.locator('[data-gift-delivery-countdown]').boundingBox();
    const envelopeBox=await p.locator('[data-letter-state="closed"]').boundingBox();eq(countdownBox.y+countdownBox.height<=envelopeBox.y,true,'delivery countdown sits above the letter');
    eq(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'delivery countdown fits mobile and desktop');
    await p.locator('[data-gift-delivery-countdown]').screenshot({path:resolve(work,`Consegna-attiva-${width}.png`)});
    const letter=p.getByRole('region',{name:'Secret Santa',exact:true});
    await expect(letter.locator('[data-letter-state="closed"]')).toBeVisible();await expect(letter.getByRole('heading')).toHaveCount(0);checks++;
    const closedArt=letter.locator('[class*="recipientLetter"]');
    const small=await closedArt.boundingBox();const oldWidth=Math.min(width<600?width-82:470,360);
    eq(Math.abs(small.width/oldWidth-.8)<.005,true,'profile letter is 20 percent narrower at '+width);
    eq(Math.abs(await closedArt.locator('[class*="back"]').evaluate(el=>el.getBoundingClientRect().height)/oldWidth-.8*2/3)<.005,true,'envelope keeps its proportions at '+width);
    eq(await letter.getByRole('button',{name:'Apri lettera'}).evaluate(el=>el.getBoundingClientRect().height>=44),true,'letter control keeps a full touch target');
    await letter.getByRole('button',{name:'Apri lettera',exact:true}).focus();await p.keyboard.press('Enter');
    await expect(letter.locator('[data-letter-state="open"]')).toBeVisible();await expect(letter.getByRole('heading')).toBeVisible();checks++;
    await p.getByRole('link',{name:'Crea squadra',exact:true}).click();await expect(p).toHaveURL(origin+'/profilo/squadra');
    await p.goBack();await expect(p).toHaveURL(origin+'/profilo');await expect(letter.locator('[data-letter-state="closed"]')).toBeVisible();checks++;
    await letter.getByRole('button',{name:'Apri lettera',exact:true}).click();await expect(letter.getByRole('heading')).toBeVisible();
    await p.reload();await expect(letter.locator('[data-letter-state="closed"]')).toBeVisible();await expect(letter.getByRole('heading')).toHaveCount(0);checks++;
    eq(revealPosts,0,'opening a previously discovered letter never repeats the reveal mutation');
    await letter.getByRole('button',{name:'Apri lettera',exact:true}).scrollIntoViewIfNeeded();await p.screenshot({path:resolve(work,`Profilo-lettera-chiusa-${width}.png`)});
    await p.evaluate(()=>window.scrollTo(0,0));
    if(width===390){
      const avatar=p.getByRole('button',{name:'Cambia avatar',exact:true});await avatar.focus();await p.keyboard.press('Enter');
      const dialog=p.getByRole('dialog',{name:'Cambia avatar',exact:true});await expect(dialog).toBeVisible();checks++;
      await expect(dialog.getByRole('radio').first()).toBeVisible();checks++;
      eq(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'avatar dialog fits mobile');
      await dialog.getByRole('button',{name:'Annulla',exact:true}).click();await expect(p.locator('.MuiDialog-root')).toHaveCount(0);
      await expect(avatar).toBeFocused();checks++;
      const originalSrc=await avatar.locator('img').getAttribute('src');await avatar.click();await expect(dialog.getByRole('radio',{checked:true})).toBeVisible();
      const originalId=await dialog.getByRole('radio',{checked:true}).inputValue();await dialog.locator('input[type="radio"]:enabled:not(:checked)').first().check();
      await dialog.getByRole('button',{name:'Salva avatar',exact:true}).click();await expect(p.locator('.MuiDialog-root')).toHaveCount(0);
      await expect(avatar.locator('img')).not.toHaveAttribute('src',originalSrc);checks++;
      const updatedSrc=await avatar.locator('img').getAttribute('src');await p.reload();await expect(avatar.locator('img')).toHaveAttribute('src',updatedSrc);checks++;
      await avatar.click();await dialog.getByRole('radio',{name:`Avatar ${originalId}`,exact:true}).check();await dialog.getByRole('button',{name:'Salva avatar',exact:true}).click();await expect(p.locator('.MuiDialog-root')).toHaveCount(0);
      await expect(avatar.locator('img')).toHaveAttribute('src',originalSrc);checks++;
    }
    await p.getByRole('link',{name:'Crea squadra',exact:true}).focus();
    await p.keyboard.press('Shift+Tab');await p.keyboard.press('Tab');await expect(p.getByRole('link',{name:'Crea squadra',exact:true})).toBeFocused();checks++;
    eq(await p.getByRole('link',{name:'Crea squadra',exact:true}).evaluate(el=>getComputedStyle(el).outlineColor),'rgb(255, 247, 247)','keyboard focus is visible against the red hero');
    await p.keyboard.press('Enter');
    await expect(p).toHaveURL(origin+'/profilo/squadra');
    eq(new URL(p.url()).pathname,'/profilo/squadra','profile opens full-screen preview');
    await expect(p.getByRole('link',{name:'Fanta Claus, home',exact:true})).toHaveCount(0);checks++;
    await expect(p.getByRole('combobox',{name:/Squadra di/})).toHaveCount(0);checks++;
    await expect(p.getByRole('link',{name:'Torna al profilo'})).toBeVisible();checks++;
    await expect(p.locator('button[data-team-member]')).toHaveCount(32);checks++;
    await expect(p.getByRole('button',{name:'Scegli capitano',exact:true})).toBeDisabled();checks++;
    await expect(p.getByRole('heading',{name:'La tua squadra',exact:true})).toBeHidden();checks++;
    await p.screenshot({path:resolve(work,`Album-vuoto-${width}.png`)});
    failNext=true;await p.getByRole('button',{name:'Aggiungi Collega 02 Prova'}).click();await expect(p.getByText('Lo stato e cambiato. Aggiorna e riprova.'.replace(' e ',' \u00e8 '))).toBeVisible();checks++;
    await expect(p.getByRole('button',{name:'Aggiungi Collega 03 Prova'})).toBeDisabled();checks++;
    await p.getByRole('button',{name:'Aggiorna',exact:true}).click();await expect(p.getByRole('button',{name:'Aggiungi Collega 02 Prova'})).toBeEnabled();checks++;
    for(let n=2;n<=8;n++){
      const card=p.getByRole('button',{name:`Aggiungi Collega ${String(n).padStart(2,'0')} Prova`});
      if(width===390&&n===2){
        await p.emulateMedia({reducedMotion:'no-preference'});await card.tap();
        await expect(p.locator('img[class*="flying-portrait"]')).toHaveCount(1);checks++;
        await expect(p.locator('img[class*="flying-portrait"]')).toHaveCount(0);checks++;
        await p.emulateMedia({reducedMotion:'reduce'});
      }else if(width===390&&(n===3||n===4)){
        await card.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
        const from=await card.boundingBox(),to=await p.getByRole('region',{name:'Formazione della squadra'}).boundingBox();
        if(n===3){
          await p.mouse.move(from.x+from.width/2,from.y+40);await p.mouse.down();await p.mouse.move(from.x+from.width/2+20,from.y+40);
          await p.mouse.move(to.x+to.width/2,to.y+60,{steps:10});await p.mouse.up();
        }else{
          const cdp=await p.context().newCDPSession(p);
          await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:from.x+from.width/2,y:from.y+40}]});await delay(420);
          await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:to.x+to.width/2,y:to.y+60}]});
          await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();
        }
      }else await card.click();
      await expect(p.getByRole('button',{name:`Rimuovi Collega ${String(n).padStart(2,'0')} Prova`})).toBeEnabled();checks++;
      if(width===390&&n===2){
        await p.getByRole('link',{name:'Torna al profilo'}).click();await expect(p).toHaveURL(origin+'/profilo');await profileHero(true,'parziale');
        await p.getByRole('link',{name:'Crea squadra',exact:true}).click();await expect(p.getByRole('button',{name:'Rimuovi Collega 02 Prova'})).toBeEnabled();checks++;
      }
    }
    await expect(p.getByRole('button',{name:'Aggiungi Collega 09 Prova'})).toBeDisabled();checks++;
    await p.getByRole('button',{name:'Scegli capitano',exact:true}).click();await expect(p.getByRole('button',{name:'Conferma squadra',exact:true})).toBeDisabled();checks++;
    for(const n of [2,3,2]){
      await p.getByRole('button',{name:`Nomina capitano Collega 0${n} Prova`}).focus();await p.keyboard.press('Enter');
      await expect(p.getByRole('button',{name:`Capitano attuale: Collega 0${n} Prova`})).toBeEnabled();checks++;
    }
    await p.getByRole('button',{name:'Conferma squadra',exact:true}).click();await expect(p).toHaveURL(origin+'/profilo');await expect(p.getByRole('link',{name:'Modifica squadra',exact:true})).toBeVisible();checks++;
    await p.getByRole('link',{name:'Modifica squadra',exact:true}).click();await expect(p.getByRole('heading',{name:'Scegli 7 colleghi.',exact:true})).toBeVisible();await expect(p.getByRole('button',{name:'Modifica squadra',exact:true})).toHaveCount(0);checks++;
    const heading=p.getByRole('heading',{name:'La tua squadra',exact:true});
    eq(await heading.evaluate(el=>el.getBoundingClientRect().right<=el.parentElement.querySelector('[class*="deadline"]').getBoundingClientRect().left),true,'title and countdown fit beside profile back link');
    await p.getByRole('button',{name:'Rimuovi Collega 03 Prova'}).click();
    await expect(p.getByRole('button',{name:'Aggiungi Collega 03 Prova'})).toBeEnabled();await expect(p.getByRole('button',{name:'Modifica capitano',exact:true})).toBeDisabled();checks++;
    await p.getByRole('button',{name:'Aggiungi Collega 03 Prova'}).click();await expect(p.getByRole('button',{name:'Modifica capitano',exact:true})).toBeEnabled();
    await p.reload();await expect(p.getByRole('button',{name:'Modifica capitano',exact:true})).toBeEnabled();await expect(p.locator('[data-captain="true"]')).toContainText('Collega 02');checks++;
    await p.getByRole('button',{name:'Modifica capitano',exact:true}).click();await p.getByRole('button',{name:'Torna alla selezione dei colleghi'}).click();await p.evaluate(()=>window.scrollBy(0,200));
    const banner=p.getByRole('region',{name:'Formazione della squadra'});
    await expect.poll(()=>banner.evaluate(el=>Math.round(el.getBoundingClientRect().top))).toBe(0);checks++;
    const box=await banner.boundingBox();eq(Math.round(box.x),0,'hero reaches left viewport edge');eq(Math.round(box.width),width,'hero fills viewport width');
    eq(await p.evaluate(()=>[2,innerWidth-2].every(x=>document.elementFromPoint(x,2)?.closest('section')?.getAttribute('aria-label')==='Formazione della squadra')),true,'no navbar or transparent strip at top edges');
    await p.locator('button[data-team-member] img').evaluateAll(imgs=>imgs.forEach(img=>{img.loading='eager';}));
    await expect.poll(()=>p.locator('button[data-team-member] img').evaluateAll(imgs=>imgs.length===32&&imgs.every(img=>img.complete&&img.naturalWidth>0))).toBe(true);checks++;
    await p.screenshot({path:resolve(work,`Album-mobile-${width}.png`)});
    await p.getByRole('link',{name:'Torna al profilo'}).click();await expect(p).toHaveURL(origin+'/profilo');await expect(p.getByRole('main')).toBeVisible();checks++;
    await profileHero(false,'completa');
    await p.getByRole('link',{name:'Modifica squadra',exact:true}).click();await expect(p.getByRole('button',{name:'Modifica capitano',exact:true})).toBeEnabled();checks++;
    if(width===390){await p.getByRole('button',{name:'Modifica capitano',exact:true}).click();await p.getByRole('link',{name:'Torna al profilo'}).click();await p.getByRole('link',{name:'Modifica squadra',exact:true}).click();await expect(p.getByRole('heading',{name:'Scegli 7 colleghi.',exact:true})).toBeVisible();await expect(p.locator('button[data-team-member]')).toHaveCount(32);checks++;}
    await p.goto(origin+'/admin');await expect(p.getByLabel('Termine consegna regalo (ora del dispositivo)')).toBeEnabled();await p.getByLabel('Termine consegna regalo (ora del dispositivo)').fill('');await p.getByRole('button',{name:'Salva scadenza'}).click();await expect(p.getByText('Scadenza salvata.')).toBeVisible();
    await p.goto(origin+'/admin/fanta/'+game);await expect(p.getByRole('button',{name:'Aggiorna',exact:true}).first()).toBeEnabled();
    await expect(p.getByRole('checkbox',{name:'Collega 02 Prova',exact:true})).toBeChecked();checks++;
    await p.getByRole('checkbox',{name:'Collega 03 Prova',exact:true}).click();await expect(p.getByRole('checkbox',{name:'Collega 03 Prova',exact:true})).not.toBeChecked();await expect(p.locator('[role=status]').first()).toHaveText('Salvato.');
    await p.getByRole('checkbox',{name:'Collega 03 Prova',exact:true}).click();await expect(p.getByRole('checkbox',{name:'Collega 03 Prova',exact:true})).toBeChecked();await expect(p.locator('[role=status]').first()).toHaveText('Salvato.');
    await p.getByRole('combobox',{name:/Squadra di/}).click();await p.getByRole('option',{name:'Collega 02 Prova'}).click();await expect(p.locator('[role="listbox"]')).toHaveCount(0);
    await expect(p.getByRole('checkbox',{name:'Collega 02 Prova',exact:true})).toHaveCount(0);await expect(p.getByRole('checkbox',{name:'Luca Garofalo',exact:true})).not.toBeChecked();checks++;
    await p.getByRole('combobox',{name:/Squadra di/}).click();await p.getByRole('option',{name:'Luca Garofalo'}).click();await expect(p.locator('[role="listbox"]')).toHaveCount(0);
    await p.getByRole('tab',{name:'Squadre',exact:true}).focus();await p.keyboard.press('ArrowRight');await p.keyboard.press('Enter');await expect(p.getByRole('tab',{name:'Regali fatti'})).toHaveAttribute('aria-selected','true');checks++;
    await p.getByRole('tab',{name:'Categorie',exact:true}).click();await expect(p.getByRole('tab',{name:'Categorie',exact:true})).toHaveAttribute('aria-selected','true');
    for(const [label,pts] of [['Dieci',10],['Cinque',5],['Meno cinque',-5],['Meno due',-2]]){const f=p.getByLabel('Nuova categoria').locator('xpath=ancestor::form');await f.getByLabel('Nuova categoria').fill(label);await f.getByLabel('Punti').fill(String(pts));await f.getByRole('button',{name:'Aggiungi categoria'}).click();await expect(p.locator('[role=status]').first()).toHaveText('Salvato.');}
    await p.getByRole('tab',{name:'Regali fatti'}).click();await p.getByRole('combobox',{name:'Regalo fatto da'}).click();await p.getByRole('option',{name:'Collega 02 Prova'}).click();await expect(p.locator('[role=\"listbox\"]')).toHaveCount(0);
    await p.getByRole('checkbox',{name:'Dieci · 10',exact:true}).check();await p.getByRole('checkbox',{name:'Cinque · 5',exact:true}).check();await p.getByRole('button',{name:'Salva regalo fatto'}).click();await expect(p.locator('[role=status]').first()).toHaveText('Salvato.');
    let result=await (await owner.c.request.get(origin+api)).json();const first=result.participants.find(x=>x.firstName==='Luca').id;eq(result.scores.teams.find(x=>x.ownerId===first).points,15,'UI saves maximum +10 and captain x1.5');
    await p.getByRole('combobox',{name:'Regalo fatto da'}).click();await p.getByRole('option',{name:'Collega 03 Prova'}).click();await expect(p.locator('[role=\"listbox\"]')).toHaveCount(0);await p.getByRole('checkbox',{name:'Meno cinque · -5',exact:true}).check();await p.getByRole('checkbox',{name:'Meno due · -2',exact:true}).check();await p.getByLabel('Bonus / malus').fill('-2');await p.getByRole('button',{name:'Salva regalo fatto'}).click();await expect(p.locator('[role=status]').first()).toHaveText('Salvato.');
    result=await (await owner.c.request.get(origin+api)).json();eq(result.scores.teams.find(x=>x.ownerId===first).points,11,'negative-only MAX follows giver, not receiver');
    for(const tab of ['Squadre','Regali fatti','Categorie','Votazioni','Classifica','Calendario']){await p.getByRole('tab',{name:tab,exact:true}).click();await expect(p.getByRole('tab',{name:tab,exact:true})).toHaveAttribute('aria-selected','true');if(tab==='Squadre'){await p.getByRole('combobox',{name:'Squadra di'}).click();await p.getByRole('option',{name:'Luca Garofalo'}).click();await expect(p.locator('[role=\"listbox\"]')).toHaveCount(0);}eq(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`no overflow ${tab} at ${width}`);await p.screenshot({path:resolve(work,`${tab.replaceAll(' ','-')}-${width}.png`),fullPage:false});}
    await p.getByRole('tab',{name:'Votazioni'}).click();const awardForm=p.getByRole('form',{name:'Pacco migliore',exact:true});await awardForm.getByLabel('Nome').fill('Fiocco d’oro');await awardForm.getByLabel('Punti').fill('7');await awardForm.getByRole('button',{name:'Salva',exact:true}).click();await expect(p.getByRole('combobox',{name:'Fiocco d’oro'})).toBeVisible();checks++;
    await p.getByRole('button',{name:'Chiudi squadre',exact:true}).click();await expect(p.locator('[role=status]').first()).toHaveText('Salvato.');
    await p.getByRole('tab',{name:'Squadre',exact:true}).click();await expect(p.getByRole('tab',{name:'Squadre',exact:true})).toHaveAttribute('aria-selected','true');await expect(p.getByRole('checkbox',{name:'Collega 02 Prova',exact:true})).toBeDisabled();checks++;await p.goto(origin+'/profilo/squadra');await expect(p.getByRole('button',{name:'Rimuovi Collega 02 Prova'})).toBeDisabled();checks++;await p.goto(origin+'/admin/fanta/'+game);await expect(p.getByRole('button',{name:'Aggiorna',exact:true}).first()).toBeEnabled();
    await p.getByRole('button',{name:'Genera voti',exact:true}).click();await expect(p.locator('[role=status]').first()).toHaveText('Salvato.');
    result=await (await owner.c.request.get(origin+api)).json();eq(result.votes.length,99,'33 enrolled voters x3 awards');
    await p.getByRole('button',{name:'Chiudi votazioni',exact:true}).click();await expect(p.locator('[role=status]').first()).toHaveText('Salvato.');await p.getByRole('tab',{name:'Classifica',exact:true}).click();await expect(p.getByRole('tab',{name:'Classifica',exact:true})).toHaveAttribute('aria-selected','true');await p.getByRole('button',{name:'Pubblica classifica simulata'}).click();await expect(p.getByText('Classifica pubblicata',{exact:true})).toBeVisible();checks++;
    await p.reload();await expect(p.getByRole('button',{name:'Aggiorna',exact:true}).first()).toBeEnabled();await p.getByRole('tab',{name:'Classifica',exact:true}).click();await expect(p.getByRole('tab',{name:'Classifica',exact:true})).toHaveAttribute('aria-selected','true');await expect(p.getByRole('button',{name:'Pubblica classifica simulata'})).toBeDisabled();checks++;
    await p.getByRole('button',{name:'Elimina simulazione',exact:true}).click();await p.getByLabel('Conferma nome simulazione').fill('Prova '+width);await p.getByRole('button',{name:'Conferma eliminazione'}).click();await expect(p.getByRole('heading',{name:'Simulazioni Fanta',exact:true})).toBeVisible();checks++;
  }
  await queue;await db.exec('reset role');eq(await fingerprint(),before,'existing official and historical data preserved');eq(await value('select count(*)::int as value from fc_private.fanta_config'),0,'all browser trials cleaned');eq(errors,[],'no browser exceptions');
  if(!probe){
  const sourceFiles=spawnSync('git',['ls-files','--cached','--others','--exclude-standard','src','public','package.json','package-lock.json','next.config.ts','tsconfig.json'],{cwd:root,encoding:'utf8'}).stdout.trim().split(/\r?\n/);
  const manifest=sourceFiles.map(file=>{const bytes=readFileSync(resolve(source,file));assert.equal(createHash('sha1').update(bytes).digest('hex'),createHash('sha1').update(readFileSync(resolve(root,file))).digest('hex'),'Reviewed source matches workspace: '+file);return{file,sha:createHash('sha1').update(bytes).digest('hex'),size:bytes.length};});
  writeFileSync(resolve(work,'manifest.json'),JSON.stringify({source,files:manifest},null,2));writeFileSync(resolve(work,'browser-result.json'),JSON.stringify({ok:true,checks,scope:'Next production, Route Handlers, PostgreSQL/PGlite; Auth gateway fixture; 33 enrolled people; no external access'},null,2));console.log(JSON.stringify({ok:true,checks,source}));
  }
}finally{await browser?.close();app.kill();await new Promise(r=>gateway.close(r));await db.close();}
