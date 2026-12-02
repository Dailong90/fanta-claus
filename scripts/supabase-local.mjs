import { writeFileSync, existsSync } from 'node:fs';
import { localRuntime, root } from './local-runtime.mjs';
import { resolve } from 'node:path';
const command = process.argv[2];
const mode = process.argv[3] ?? 'dev';
if (process.argv.length > 4 || !['start', 'stop', 'status', 'migrate', 'configure', 'rebuild-test'].includes(command)) throw new Error('Comandi: start, stop, status, migrate, configure [dev|test], rebuild-test test. Nessun argomento remoto ammesso.');
const runtime = localRuntime(mode);
try {
  if (command === 'start') runtime.cli(['start', '-x', 'realtime,storage-api,imgproxy,edge-runtime,logflare,vector,supavisor']);
  if (command === 'stop') runtime.cli(['stop']);
  if (command === 'migrate') { runtime.status(); runtime.cli(['migration', 'up']); }
  if (command === 'rebuild-test') {
    if (mode !== 'test') throw new Error('Ricostruzione consentita soltanto allo stack usa e getta test.');
    runtime.status(); runtime.cli(['db', 'reset']);
  }
  if (command === 'configure') {
    const { apiUrl, key, appOrigin } = runtime.status(); const path = resolve(root, '.env.local');
    if (mode !== 'dev') throw new Error('configure soltanto dev. I test ricevono env isolato in memoria.');
    if (existsSync(path)) console.log('.env.local già presente e preservato. dev:local forza sempre la configurazione locale.');
    else writeFileSync(path, `SUPABASE_URL=${apiUrl}\nSUPABASE_PUBLISHABLE_KEY=${key}\nAPP_ORIGIN=${appOrigin}\n`, { flag: 'wx' });
  }
  if (command !== 'stop') { const { apiUrl, mailUrl, appOrigin } = runtime.status(); console.log(`Stack ${runtime.project}: app ${appOrigin}, API ${apiUrl}, email ${mailUrl}. Chiavi omesse.`); }
  else console.log(`Stack ${runtime.project} arrestato; dati conservati.`);
} catch (error) { console.error(error.message); process.exitCode = 1; }
