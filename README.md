# Fanta Claus 2026

Next.js, React, TypeScript, Material UI e Supabase. Collaudo locale con Magic Link, profili, iscrizioni e simulazioni amministrative indipendenti. Le regole di Secret Santa, squadre, regali, voti e punteggi arriveranno nei blocchi B07–B09.

Servono Node 24/npm 11. Su un nuovo checkout installare le dipendenze con `npm ci`.

Per usare **Supabase online**, completare `.env.local` con le tre variabili di [.env.example](.env.example): `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` (chiave pubblica del progetto) e `APP_ORIGIN=http://localhost:3000`. Il file reale è ignorato da Git; non serve la service role. Poi:

```powershell
npm run check:supabase
npm run dev
```

`check:supabase` esegue solo GET: controlla Auth, conferma email, risposta dell'edizione 2026 e rifiuto anonimo delle letture personali/admin. Non applica migrazioni, non crea account e non invia email. Il database online deve già avere il modello 2026 e lo schema `fc_api` esposto: le sole credenziali del vecchio progetto 2025 non dimostrano questi prerequisiti. SMTP, template email, callback e primo admin sono descritti nella [guida cloud/Vercel](docs/IDENTITY_EDITION_RUNBOOK.md#supabase-online-e-vercel--30-novembre-2026).

Stato del progetto online al 30 novembre: bootstrap 2026 applicato dopo autorizzazione, storico conservato con accessi applicativi ritirati, ufficiale inattiva/iscrizioni chiuse. Diagnostica e home/API contro il cloud superate. Su questa macchina Fanta Claus è già attivo su **http://localhost:3003** e `.env.local` usa la stessa origine; le porte 3000/3001 ospitano altri progetti. Usare la porta effettiva anche nelle callback Auth. Primo admin, consegna email e Vercel restano da completare; non riapplicare automaticamente le quattro migrazioni locali al cloud, la cui cronologia contiene un bootstrap consolidato.

Su **Vercel**, impostare le stesse variabili nell'ambiente Production, con `APP_ORIGIN` uguale al dominio HTTPS definitivo; usare Node 24, build `npm run build` e framework Next.js. `.env.local` non viene caricato dal repository sul deployment. Le preview richiedono un database di collaudo distinto e callback dedicate. Nessuna migrazione o attivazione avviene durante la build.

L'alternativa **locale con Docker Desktop/Linux containers** rimane disponibile, con Supabase CLI inclusa nel lockfile. `dev:local` seleziona esplicitamente il database Docker anche quando `.env.local` punta al cloud.

Prima preparazione in PowerShell:

```powershell
npm run db:local -- start
npm run db:local -- migrate
npm run local:prepare
npm run dev:local
```

Per gli avvii successivi dello stack Docker basta `npm run dev:local`, senza reset o riapertura automatica delle iscrizioni.

- App: [localhost:3000](http://localhost:3000).
- Email locali: [Mailpit](http://127.0.0.1:54324).
- Admin di collaudo: `admin@example.test`, nessuna password. Richiedere un Magic Link come account esistente, aprire l'email più recente in Mailpit e confermare l'accesso.
- Utenti A/B: registrare dal browser `utente.a@example.test` e `utente.b@example.test`, usando sessioni browser distinte.

La fixture locale dura sette giorni, mantiene inattiva l'ufficiale e non modifica servizi remoti. Dal profilo admin aprire «Amministrazione 2026» → «Gestisci simulazioni».

La [guida Windows completa](docs/IDENTITY_EDITION_RUNBOOK.md) contiene prerequisiti, prove manuali, rinnovo fixture, arresto e risoluzione problemi. [Architettura](docs/ARCHITECTURE.md), [verifiche e limiti](docs/AUDIT_REPORT.md), [roadmap](docs/ROADMAP.md).

Verifiche: `npm run check`, `npm run test:db`, `npm run build:isolated`, `npm run test:smoke`, `npm run test:local`, poi `npm run test:e2e`. **`test:local` ricostruisce soltanto lo stack usa e getta `fanta-claus-test`**, su porte separate; non avviare contemporaneamente le due suite reali.

Arresto: Ctrl+C nel terminale Next, poi `npm run db:local -- stop`. I dati locali vengono conservati. Nessun commit, push, migrazione remota o deployment è implicito negli script.
