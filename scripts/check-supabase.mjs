import nextEnv from '@next/env';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { authConfig, appOrigin } from '../src/lib/supabase/config.ts';
import { parseEdition } from '../src/lib/identity-contracts.ts';

// Only GET requests to known read-only endpoints. No login, email, SQL or migration.
export async function checkSupabase({ fetchImpl = globalThis.fetch, write = console.log } = {}) {
  const { url, key } = authConfig();
  const origin = appOrigin();
  if (/replace-with|your-project-ref/.test(`${url} ${key}`)) {
    throw new Error('Completa SUPABASE_URL e SUPABASE_PUBLISHABLE_KEY in .env.local.');
  }
  write(`Supabase: ${url}; app: ${origin}. Controlli di sola lettura.`);
  const headers = { apikey: key };
  if (key.split('.').length === 3) headers.Authorization = `Bearer ${key}`;

  async function get(path, schema) {
    let response;
    try {
      response = await fetchImpl(`${url}${path}`, {
        method: 'GET', headers: { ...headers, ...(schema ? { 'Accept-Profile': schema } : {}) },
        redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(15000),
      });
    } catch {
      // Never print remote bodies, headers, tokens or a raw network exception.
      throw new Error('Connessione Supabase non riuscita: controlla rete, URL e stato del progetto.');
    }
    let data;
    try { data = await response.json(); } catch { data = null; }
    return { status: response.status, ok: response.ok, data };
  }
  function failure(result, label) {
    if (result.data?.code === 'PGRST106') return new Error('Schema fc_api non esposto nella Data API. Verifica prima le migrazioni e le impostazioni del progetto.');
    if (['PGRST202', '42883', '42P01'].includes(result.data?.code)) return new Error('API 2026 assente o incompleta. Verifica le quattro migrazioni versionate; questo comando non le applica.');
    if (result.status === 401) return new Error(`${label}: chiave pubblica rifiutata. Usa la chiave dello stesso progetto indicato da SUPABASE_URL.`);
    return new Error(`${label}: controllo non superato (HTTP ${result.status}). Verifica configurazione e permessi nel Dashboard.`);
  }

  const settings = await get('/auth/v1/settings');
  if (!settings.ok) throw failure(settings, 'Supabase Auth');
  if (settings.data?.external?.email !== true || settings.data?.mailer_autoconfirm !== false) {
    throw new Error('Auth non compatibile: verifica provider email e conferma email abilitati.');
  }
  write('OK Auth: chiave accettata, provider email e conferma email abilitati.');

  const editionResult = await get('/rest/v1/rpc/edition_status', 'fc_api');
  if (!editionResult.ok) throw failure(editionResult, 'Edizione 2026');
  let edition;
  try { edition = parseEdition(editionResult.data); }
  catch { throw new Error('Risposta edizione incompatibile con il contratto 2026.'); }
  if (edition.localRehearsal && new URL(url).protocol === 'https:') {
    throw new Error('Fixture locale presente sul progetto online: interrompere il collaudo e verificare la configurazione.');
  }
  write(`OK API 2026: ufficiale ${edition.active ? 'attiva' : 'inattiva'}, iscrizioni ${edition.registrationsOpen ? 'aperte' : 'chiuse'}.`);

  for (const rpc of ['my_account', 'list_simulations']) {
    const result = await get(`/rest/v1/rpc/${rpc}`, 'fc_api');
    if (![401, 403].includes(result.status) || result.data?.code !== '42501') {
      if (result.ok) throw new Error(`Accesso anonimo inatteso a ${rpc}: verificare immediatamente grant/RLS.`);
      throw failure(result, `Protezione ${rpc}`);
    }
    write(`OK ${rpc}: accesso anonimo rifiutato.`);
  }
  write('Controlli preliminari superati. SMTP, callback, utenti A/B/admin e integrità 2025 richiedono verifiche separate.');
  return edition;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  nextEnv.loadEnvConfig(resolve(import.meta.dirname, '..'), true, { info() {}, error() {} });
  try { await checkSupabase(); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
