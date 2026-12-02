import { spawn } from 'node:child_process';
import { resolve } from 'node:path';
import { localRuntime, root } from './local-runtime.mjs';
const mode=process.argv[2] ?? 'dev';
if (process.argv.length>3) throw new Error('Uso: dev:local [dev|test].');
try {
  const runtime=localRuntime(mode);
  console.log(`Avvio ${runtime.project}; nessun reset o fixture automatica.`);
  runtime.cli(['start','-x','realtime,storage-api,imgproxy,edge-runtime,logflare,vector,supavisor']);
  runtime.cli(['migration','up']);
  const endpoints=runtime.status();
  console.log(`App: ${endpoints.appOrigin}\nEmail: ${endpoints.mailUrl}\nPrima configurazione facoltativa: npm run local:prepare. Arresta Next con Ctrl+C, poi npm run db:local -- stop.`);
  const child=spawn(process.execPath,[resolve(root,'node_modules/next/dist/bin/next'),'dev','--hostname','localhost','--port',mode==='test'?'3100':'3000'],{ cwd:root,env:{ ...runtime.appEnv(), FC_NEXT_DIST_DIR:mode==='test'?'.next-e2e':'.next-local' },stdio:'inherit',windowsHide:true });
  for (const signal of ['SIGINT','SIGTERM']) process.on(signal,()=>child.kill(signal));
  child.on('exit',code=>{ process.exitCode=code ?? 0; });
} catch(error) { console.error(error.message); process.exitCode=1; }
