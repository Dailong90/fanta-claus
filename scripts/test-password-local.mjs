import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium, expect as baseExpect } from '@playwright/test';
import { localRuntime, root } from './local-runtime.mjs';
import { localAuth } from './local-auth.mjs';

// Dedicated disposable Supabase only. Never accepts remote URLs, credentials or account IDs.
if (process.argv.length !== 2) throw new Error('Solo stack fanta-claus-test, senza argomenti.');
const runtime = localRuntime('test');
const expect = baseExpect.configure({ timeout: 45000 });
const out = resolve(root, '.local/password-release'); mkdirSync(out, { recursive: true });
let browser, server, checks = 0;
const equal = (actual, expected, label) => { assert.deepEqual(actual, expected, label); checks++; };
const secret = () => randomBytes(24).toString('base64url');
const tag = randomUUID().slice(0, 8);
const errors = [];
try {
  // Both supported email formats: Supabase's hosted default and the direct-hash template.
  writeFileSync(resolve(runtime.workdir, 'supabase/templates/recovery.html'), '<a href="{{ .ConfirmationURL }}">Default</a><a href="{{ .RedirectTo }}?token_hash={{ .TokenHash }}&amp;type=recovery">Direct</a>');
  console.log('Avvio del solo stack isolato fanta-claus-test; nessun accesso al database online.');
  runtime.cli(['start', '-x', 'realtime,storage-api,imgproxy,edge-runtime,logflare,vector,supavisor']);
  runtime.status(); runtime.cli(['db', 'reset']);
  const endpoints = runtime.status(), auth = localAuth(endpoints), origin = endpoints.appOrigin;
  runtime.sql("insert into fc_private.local_rehearsal values(true,clock_timestamp()+interval '1 hour');update fc_private.game_config set registrations_open=true,registration_closes_at=clock_timestamp()+interval '1 hour';");
  if (!existsSync(resolve(root, '.next/BUILD_ID'))) throw new Error('Esegui prima npm run build:isolated.');
  server = spawn(process.execPath, [resolve(root, 'node_modules/next/dist/bin/next'), 'start', '--hostname', 'localhost', '--port', '3100'], { cwd: root, env: { ...runtime.appEnv(), FC_NEXT_DIST_DIR: '.next', FC_NEXT_WORKSPACE_ROOT: root }, stdio: 'ignore', windowsHide: true });
  let ready = false;
  for (let i = 0; i < 120; i++) {
    if (server.exitCode !== null) throw new Error('Next isolato non avviato sulla porta 3100.');
    try { if ((await fetch(origin + '/api/edition', { signal: AbortSignal.timeout(2000) })).status === 200) { ready = true; break; } } catch {}
    await delay(500);
  }
  assert.ok(ready, 'Next readiness');
  browser = await chromium.launch({ channel: process.platform === 'win32' ? 'msedge' : undefined, headless: true, args: ['--no-proxy-server'] });
  const context = async () => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
    await ctx.route('**/*', route => ['localhost', '127.0.0.1'].includes(new URL(route.request().url()).hostname) ? route.continue() : route.abort());
    const page = await ctx.newPage(); page.setDefaultTimeout(45000); page.on('pageerror', failure => errors.push(failure.message));
    return { ctx, page };
  };
  const a = await context(), b = await context(), admin = await context(), anon = await context();
  const emailA = `password-a-${tag}@example.test`, emailB = `password-b-${tag}@example.test`, emailAdmin = `password-admin-${tag}@example.test`;
  const passwordA = secret(), passwordB = secret(), adminPassword = secret(), recovered = secret();
  const post = (ctx, path, body, method = 'POST') => ctx.request.fetch(origin + path, { method, data: body, headers: { Origin: origin } });
  const emailInput = page => page.getByRole('textbox', { name: /^Email/ });
  async function completeProfile(person, firstName) {
    await expect(person.page.getByRole('heading', { name: 'Il tuo profilo', exact: true })).toBeVisible();
    await person.page.getByRole('textbox', { name: /^Nome/ }).fill(firstName); await person.page.getByRole('textbox', { name: /^Cognome/ }).fill('Fixture');
    await person.page.getByRole('button', { name: 'Salva profilo', exact: true }).click();
    await expect(person.page.getByRole('status')).toContainText('Profilo salvato.'); checks++;
  }
  async function signup(person, email, password) {
    await person.page.goto(origin + '/login?mode=register'); await emailInput(person.page).fill(email); await person.page.getByLabel(/^Password/).fill(password);
    const hash = await auth.requestLink(email, true, async () => {
      const pending = person.page.waitForResponse(response => response.url().endsWith('/api/auth/password'));
      await person.page.getByRole('button', { name: 'Crea account', exact: true }).click(); return { status: (await pending).status() };
    });
    await expect(person.page.getByRole('status')).toContainText('confermare il tuo account'); checks++;
    equal((await post(person.ctx, '/api/auth/password', { email, password, intent: 'login' })).status(), 401, 'unconfirmed password cannot login');
    await person.page.goto(origin + '/auth/confirm?token_hash=' + hash + '&type=email');
    await person.page.getByRole('button', { name: 'Conferma e accedi', exact: true }).click();
    await completeProfile(person, email === emailA ? 'Anna' : 'Bruno');
  }
  async function setPassword(person, value) {
    await person.page.goto(origin + '/auth/password'); await person.page.getByLabel(/^Nuova password/).fill(value); await person.page.getByLabel(/^Conferma password/).fill(value);
    await person.page.getByRole('button', { name: 'Salva password', exact: true }).click(); await expect(person.page.getByRole('status')).toHaveText('Password salvata.'); checks++;
  }
  async function login(person, email, password) {
    await person.page.goto(origin + '/login'); await emailInput(person.page).fill(email); await person.page.getByLabel(/^Password/).fill(password);
    await person.page.getByRole('button', { name: 'Accedi', exact: true }).click(); await expect(person.page.getByRole('heading', { name: 'Il tuo profilo', exact: true })).toBeVisible(); checks++;
  }
  async function exit(person) {
    equal((await post(person.ctx, '/api/logout', {})).status(), 200, 'logout');
    await person.page.goto(origin + '/login');
  }
  await signup(a, emailA, passwordA); await signup(b, emailB, passwordB);
  console.log('Registrazione con password, verifica email e profili A/B superati.');
  const accountA = await (await a.ctx.request.get(origin + '/api/profile')).json(); const accountB = await (await b.ctx.request.get(origin + '/api/profile')).json();
  // An existing Magic Link account can create its first password without recreating its profile.
  const adminHash = await auth.requestLink(emailAdmin, true);
  await admin.page.goto(origin + '/auth/confirm?token_hash=' + adminHash + '&type=email'); await admin.page.getByRole('button', { name: 'Conferma e accedi', exact: true }).click(); await completeProfile(admin, 'Admin');
  const adminAccount = await (await admin.ctx.request.get(origin + '/api/profile')).json(); assert.match(adminAccount.userId, /^[0-9a-f-]{36}$/);
  runtime.sql(`call fc_private.set_edition_admin('${adminAccount.userId}',2026,true);update fc_private.game_config set registrations_open=false,registration_closes_at=null;`);
  await setPassword(admin, adminPassword); await exit(admin); await login(admin, emailAdmin, adminPassword);
  console.log('Prima password di un account Magic Link esistente e nuovo accesso superati.');
  equal((await admin.ctx.request.get(origin + '/api/admin/edition')).status(), 200, 'admin role preserved');
  equal((await post(anon.ctx, '/api/auth/password', { email: `closed-${tag}@example.test`, password: secret(), intent: 'register' })).status(), 403, 'new registration still closed');
  equal((await post(anon.ctx, '/api/auth/password', { email: emailA, password: secret(), intent: 'login' })).status(), 401, 'wrong password');
  equal((await post(anon.ctx, '/api/auth/password', { password: secret() }, 'PATCH')).status(), 401, 'anonymous password update rejected');
  equal((await post(a.ctx, '/api/auth/password', { password: secret(), userId: accountB.userId }, 'PATCH')).status(), 400, 'cannot target B');
  equal((await post(a.ctx, '/api/auth/password', { password: 'short' }, 'PATCH')).status(), 400, 'short password rejected');
  await exit(a); await login(a, emailA, passwordA);
  equal((await a.ctx.request.get(origin + '/api/profile')).status(), 200, 'verified session');
  await a.page.reload(); await expect(a.page.getByText('Anna Fixture', { exact: true })).toBeVisible(); checks++;
  await a.page.goto(origin + '/login'); await expect(a.page).toHaveURL(origin + '/profilo'); checks++;
  const cookies = await a.ctx.cookies(); equal(cookies.some(cookie => cookie.httpOnly && cookie.expires > Date.now() / 1000), true, 'persistent HttpOnly cookies');
  const resumed = await context(); await resumed.ctx.addCookies(cookies); await resumed.page.goto(origin + '/login'); await expect(resumed.page).toHaveURL(origin + '/profilo'); checks++; await resumed.ctx.close();
  const aBefore = await (await a.ctx.request.get(origin + '/api/profile')).json(); equal(aBefore.userId, accountA.userId, 'same account ID after login'); equal(aBefore.profile, accountA.profile, 'profile preserved');
  // Hosted Supabase's default email goes through /verify -> PKCE callback.
  async function recover(person, email, direct) {
    await person.page.goto(origin + '/login?mode=recovery'); await emailInput(person.page).fill(email);
    const before = new Set(((await (await fetch(endpoints.mailUrl + '/api/v1/messages')).json()).messages ?? []).map(message => message.ID));
    await person.page.getByRole('button', { name: 'Invia link per la password', exact: true }).click(); await expect(person.page.getByRole('status')).toContainText('riceverai un link'); checks++;
    let html;
    for (let i = 0; i < 80 && !html; i++) {
      const messages = (await (await fetch(endpoints.mailUrl + '/api/v1/messages')).json()).messages ?? [];
      const message = messages.find(message => !before.has(message.ID) && message.To?.some(to => to.Address === email));
      if (message) html = (await (await fetch(endpoints.mailUrl + '/api/v1/message/' + message.ID)).json()).HTML;
      else await delay(200);
    }
    assert.ok(html, 'recovery email delivered to local Mailpit');
    const links = [...html.matchAll(/href="([^"]+)"/g)].map(match => match[1].replaceAll('&amp;', '&'));
    const link = links.find(link => direct ? link.includes('token_hash=') : link.includes('/auth/v1/verify'));
    assert.ok(link, 'expected email format');
    const target = direct ? await context() : person;
    await target.page.goto(link);
    if (direct) await target.page.getByRole('button', { name: 'Conferma e accedi', exact: true }).click();
    await expect(target.page.getByRole('heading', { name: 'Imposta password', exact: true })).toBeVisible(); checks++;
    return { target, link };
  }
  await exit(a); const defaultRecovery = await recover(a, emailA, false); await setPassword(defaultRecovery.target, recovered);
  console.log('Recupero con template Supabase predefinito e callback PKCE superato.');
  await exit(a); equal((await post(anon.ctx, '/api/auth/password', { email: emailA, password: passwordA, intent: 'login' })).status(), 401, 'old password revoked'); await login(a, emailA, recovered);
  equal((await (await b.ctx.request.get(origin + '/api/profile')).json()).profile, accountB.profile, 'B unchanged');
  const directRecovery = await recover(anon, emailB, true); const recoveredB = secret(); await setPassword(directRecovery.target, recoveredB);
  console.log('Recupero con token monouso da altro browser superato.');
  equal((await post(anon.ctx, '/api/auth/password', { email: emailB, password: passwordB, intent: 'login' })).status(), 401, 'B old password revoked');
  const replay = await context(); await replay.page.goto(directRecovery.link); await replay.page.getByRole('button', { name: 'Conferma e accedi', exact: true }).click(); await expect(replay.page.getByRole('alert').filter({hasText:'già utilizzato'})).toBeVisible(); checks++;
  await directRecovery.target.ctx.close(); await replay.ctx.close();
  await exit(b); await login(b, emailB, recoveredB);
  const magicHash = await auth.requestLink(emailB, false); await exit(b); await b.page.goto(origin + '/auth/confirm?token_hash=' + magicHash + '&type=email'); await b.page.getByRole('button', { name: 'Conferma e accedi', exact: true }).click(); await expect(b.page.getByText('Bruno Fixture', { exact: true })).toBeVisible(); checks++;
  await exit(b); await login(b, emailB, recoveredB); // Magic Link never erases a configured password.
  await anon.page.goto(origin + '/login'); await expect(anon.page.getByRole('button', { name: 'Accedi', exact: true })).toBeEnabled();
  equal(await emailInput(anon.page).getAttribute('autocomplete'), 'username', 'password-manager username');
  equal(await anon.page.getByLabel(/^Password/).getAttribute('autocomplete'), 'current-password', 'password-manager password');
  await emailInput(anon.page).focus(); await anon.page.keyboard.press('Tab'); await expect(anon.page.getByLabel(/^Password/)).toBeFocused(); checks++;
  await anon.page.screenshot({ path: resolve(out, 'login-desktop.png'), fullPage: true });
  await anon.page.setViewportSize({ width: 390, height: 844 });
  equal(await anon.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'mobile no overflow'); await anon.page.screenshot({ path: resolve(out, 'login-mobile.png'), fullPage: true });
  await anon.page.goto(origin + '/login?mode=recovery'); await emailInput(anon.page).fill(`missing-${tag}@example.test`); await anon.page.getByRole('button', { name: 'Invia link per la password', exact: true }).click(); await expect(anon.page.getByRole('status')).toContainText('Se l’indirizzo è abilitato'); checks++;
  const cross = await a.ctx.request.patch(origin + '/api/auth/password', { data: { password: secret() }, headers: { Origin: 'https://evil.test' } }); equal(cross.status(), 403, 'cross-origin change rejected');
  equal(errors, [], 'no browser runtime errors');
  equal(runtime.sql('select count(*) from fc_private.editions where activated_at is not null'), '0', 'official inactive throughout');
  console.log(`Password E2E: ${checks} controlli superati con Next, GoTrue, Mailpit, PostgREST e browser reali. Nessun servizio cloud o account personale coinvolto.`);
} catch (failure) {
  // Assertion diffs can contain cookies/passwords. Report only a sanitized description.
  console.error('Password E2E non superato: ' + String(failure.message).split('\n')[0]);
  console.error(String(failure.stack).split('\n').filter(line=>/test-password-local\.mjs:\d/.test(line)).join('\n'));
  if(browser) for(const [index,ctx] of browser.contexts().entries()) for(const page of ctx.pages()) {
    console.error(JSON.stringify({context:index,path:new URL(page.url()).pathname,headings:await page.getByRole('heading').allTextContents(),alerts:await page.getByRole('alert').allTextContents()}));
    await page.screenshot({path:resolve(out,`failure-${index}.png`),fullPage:true}).catch(()=>{});
  }
  process.exitCode = 1;
} finally {
  if (browser) await browser.close(); if (server && server.exitCode === null) server.kill();
  try { runtime.cli(['stop']); } catch { console.error('Arresto stack test da verificare.'); }
}
