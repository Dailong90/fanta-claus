import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, cpSync, existsSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';

export const root = resolve(import.meta.dirname, '..');
export function localRuntime(mode = 'dev') {
  if (!['dev', 'test'].includes(mode)) throw new Error('Ambiente locale non riconosciuto.');
  const test = mode === 'test';
  const project = test ? 'fanta-claus-test' : 'fanta-claus-local';
  const port = test ? 55321 : 54321;
  const appOrigin = `http://localhost:${test ? 3100 : 3000}`;
  const workdir = resolve(root, '.local', mode);
  mkdirSync(resolve(workdir, 'supabase'), { recursive: true });
  let config = readFileSync(resolve(root, 'supabase/config.toml'), 'utf8');
  if (!config.includes('project_id = "fanta-claus-local"') || /\[remotes\./.test(config) || /env\(/.test(config)) throw new Error('Config locale inattesa: nessuna operazione eseguita.');
  config = config.replace('fanta-claus-local', project);
  if (test) config = config.replaceAll('5432', '5532').replaceAll('localhost:3000', 'localhost:3100').replace('jwt_expiry = 3600','jwt_expiry = 120');
  writeFileSync(resolve(workdir, 'supabase/config.toml'), config);
  cpSync(resolve(root, 'supabase/migrations'), resolve(workdir, 'supabase/migrations'), { recursive: true });
  cpSync(resolve(root, 'supabase/templates'), resolve(workdir, 'supabase/templates'), { recursive: true });
  for (const dir of [workdir,resolve(workdir,'supabase')]) {
    if(readdirSync(dir).some(name=>name.startsWith('.env'))) throw new Error('File env nel workdir locale: operazione rifiutata.');
  }
  for (const path of ['.env', '.env.local', 'supabase/.env', 'supabase/.env.local', 'supabase/config.json', 'supabase/.temp/project-ref']) {
    if (existsSync(resolve(workdir, path))) throw new Error('Workdir locale contaminata da configurazione esterna: intervento manuale richiesto.');
  }
  const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => !/^(SUPABASE_|NEXT_PUBLIC_SUPABASE_|APP_ORIGIN$|PG|DATABASE_|DOCKER_|COMPOSE_)/i.test(name)));
  env.SUPABASE_PROJECT_ID = project;
  env.DO_NOT_TRACK = '1';
  env.DOCKER_HOST = process.platform === 'win32' ? 'npipe:////./pipe/dockerDesktopLinuxEngine' : 'unix:///var/run/docker.sock';
  const redact = text => text.replace(/eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g, '[token omesso]').replace(/sb_(?:secret|publishable)_[A-Za-z0-9_-]+/g, '[chiave omessa]').replace(/postgres(?:ql)?:\/\/\S+/g, '[URL DB omesso]');
  function cli(args) {
    const result = spawnSync(process.execPath, [resolve(root, 'node_modules/supabase/dist/supabase.js'), ...args, '--workdir', workdir], { env, cwd: workdir, encoding: 'utf8', windowsHide: true, maxBuffer: 16 * 1024 * 1024 });
    if (result.error || result.status !== 0) throw new Error(`Supabase locale: ${args[0]} non riuscito. Avvia Docker Desktop (Linux containers).\n${redact((result.stderr || result.error?.message || '').slice(-4500))}`);
    return result.stdout;
  }
  function docker(args, input) {
    const result = spawnSync('docker', args, { env, input, encoding: 'utf8', windowsHide: true, maxBuffer: 16 * 1024 * 1024 });
    if (result.error || result.status !== 0) throw new Error(`Docker locale non disponibile: ${redact((result.stderr || result.error?.message || '').slice(-2000))}`);
    return result.stdout.trim();
  }
  let cachedStatus;
  function status() {
    if (cachedStatus) return cachedStatus;
    const data = JSON.parse(cli(['status', '-o', 'json']));
    const apiUrl = data.API_URL; const mailUrl = data.MAILPIT_URL ?? data.INBUCKET_URL; const key = data.PUBLISHABLE_KEY ?? data.ANON_KEY;
    if (apiUrl !== `http://127.0.0.1:${port}` || mailUrl !== `http://127.0.0.1:${port + 3}` || typeof key !== 'string') throw new Error('Endpoint locali inattesi; operazione rifiutata.');
    cachedStatus = { apiUrl, mailUrl, key, appOrigin }; return cachedStatus;
  }
  function sql(query) {
    status();
    const container = `supabase_db_${project}`;
    const info = JSON.parse(docker(['inspect', container]))[0];
    if (info.Name !== '/' + container || info.Config.Labels?.['com.supabase.cli.project'] !== project) throw new Error('Container non riconosciuto: SQL rifiutato.');
    return docker(['exec', '-i', container, 'psql', '-U', 'postgres', '-d', 'postgres', '-XAt', '-v', 'ON_ERROR_STOP=1'], query);
  }
  function appEnv() {
    const { apiUrl, key } = status();
    return { ...env, NEXT_TELEMETRY_DISABLED: '1', APP_ORIGIN: appOrigin, SUPABASE_URL: apiUrl, SUPABASE_PUBLISHABLE_KEY: key, NEXT_PUBLIC_SUPABASE_URL: apiUrl, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: key, NEXT_PUBLIC_SUPABASE_ANON_KEY: key, SUPABASE_SERVICE_ROLE_KEY: '', SESSION_SECRET: '' };
  }
  return { mode, project, port, workdir, appOrigin, env, cli, sql, status, appEnv, docker };
}
