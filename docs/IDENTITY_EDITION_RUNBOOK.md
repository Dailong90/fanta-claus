# B03–B06 — avvio locale, collaudo e migrazione controllata

**Aggiornamento del 2 dicembre:** richiesta pubblicazione delle modifiche su Vercel per proseguire le prove online. Preflight applicativo superato; commit/push e controllo env/deployment in preparazione. Mantenere Site URL `https://fanta-claus.vercel.app` e callback esatte HTTPS: la precedente proposta di passare temporaneamente Site URL al locale è superata. Prima dell'aggiornamento di main verificare su Vercel Production le tre variabili della tabella sotto. Dopo la release verificare home 2026, `/api/edition`, login e callback, poi richiedere un nuovo Magic Link. Non riutilizzare i link precedenti e non attivare l'ufficiale. Gli snapshot datati sotto conservano la storia delle prove locali/cloud.

## Supabase online e Vercel — 30 novembre 2026

Destinazione richiesta: progetto Supabase online esistente e hosting Vercel. **Collegamento e modello 2026 operativi; home e API verificate contro il cloud.** URL e chiave pubblica sono nel `.env.local` ignorato da Git. Il progetto `fanta-claus` è `ACTIVE_HEALTHY`, PostgreSQL 17.6.1.054. Auth risponde con provider email e conferma abilitati. Dopo il bootstrap autorizzato e il salvataggio manuale degli schemi Data API da parte dell'utente, `npm run check:supabase` supera tutti i controlli preliminari: edizione 2026 inattiva/iscrizioni chiuse, letture personali e amministrative negate all'anonimo.

La verifica HTTP di una copia isolata dell'app compilata in questa sessione restituisce: `/` e `/login` 200, `/api/edition` 200 con contratto valido, `/profilo` anonimo 307 verso `/login`, `/api/admin/simulations` anonima 401. Il processo temporaneo sulla porta 3026 è stato arrestato. Next ha poi rilevato il server personale Fanta Claus già attivo su **http://localhost:3003**, verificato realmente con home e API edizione HTTP 200; non è stato interrotto. Le porte 3000/3001 servono altri progetti. `.env.local` ora usa `APP_ORIGIN=http://localhost:3003`; callback locali da configurare sulla stessa porta. Un tentativo di avvio separato su 3002 è terminato per il lock Next, senza lasciare un secondo server. Il solo salvataggio degli schemi non richiede un riavvio Next; un cambio env sì, se il server non lo ricarica automaticamente.

L'utente ha confermato il salvataggio delle callback locali 3003/Vercel e dei template Confirm signup/Magic Link nel Dashboard. Eseguita una sola richiesta `signInWithOtp` per il primo account indicato, con ritorno a `http://localhost:3003/auth/confirm`: accettata senza errori. Verificati creazione di un account Auth non ancora confermato e consumo dell'autorizzazione monouso DB. Nessun token/link/sessione acquisito o salvato; la conferma email e il profilo spettano al proprietario della casella. Nessun ruolo amministratore ancora assegnato. Dopo verifica email e profilo, l'operatore può usare la procedura privilegiata sotto. Non reinviare automaticamente il link: attendere la prova dell'utente o un errore concreto.

Restano consegna/conferma e accesso email reale, primo admin, prove cloud A/B/admin e simulazioni dal pannello, env/deployment Vercel. Impostazioni salvate dichiarate dall'utente, senza lettura amministrativa indipendente: il plugin non gestisce Auth/SMTP e manca il runtime UI. SMTP pubblico per tutti i partecipanti non certificato dal solo invio accettato alla prima casella. B07–B09 rimangono da implementare.

### Modulo bloccato su «Caricamento…»

Il form resta disabilitato finché React non è avviato nel browser. Il messaggio sulle iscrizioni chiuse non blocca l'accesso degli account esistenti. Se mancano anche la navbar e il pulsante «Invia link di accesso», verificare prima il caricamento JavaScript: ricaricare con Ctrl+Shift+R, poi confrontare lo stesso URL in un browser/sessione pulita. Eventuali estensioni, cache o impostazioni del browser sono ipotesi da verificare, non cause già accertate.

Prova del 2 dicembre sul vero server cloud `localhost:3003`: Edge anonimo con JavaScript attivo abilita Email e invio, senza errori browser o risorse HTTP mancanti. Una richiesta di prova intercettata nel browser conferma il messaggio di successo, senza email o scritture remote. JavaScript disattivato riproduce «Caricamento…», campi disabilitati e navbar assente, come nella segnalazione Firefox. Dopo la richiesta di ricaricamento completo l'utente ha confermato «Ora funziona in Firefox»: blocco del form risolto senza modifiche applicative. Il runtime Firefox Playwright non è installato; nessuna configurazione browser modificata. La causa specifica iniziale non è stata accertata.

### Registro del bootstrap remoto applicato

- Inventario acquisito dal catalogo reale: sette tabelle legacy, 30 colonne, 18 vincoli, 11 indici; nessuna view/RPC/policy/trigger applicativa preesistente. Proprietario `postgres` con BYPASSRLS, non superuser. Riprodotto il DDL rilevato su PGlite con dati fittizi; catena delle quattro migrazioni, conservazione legacy e controlli anonimi superati.
- Dopo conferma esplicita dell'utente, applicata via plugin la migrazione **`20261130164413_bootstrap_2026_identity_editions_simulations`**. Unica transazione: lock delle sette tabelle, conteggi/impronte di tutte le colonne, quattro sorgenti concatenati e confronto integrale prima del commit. Prove isolate del bundle e del rollback su errore superate. Nessuna cancellazione, attivazione o apertura iscrizioni.
- Sorgenti: `202611200001_identity_editions.sql`, `202611200002_quarantine_legacy.sql`, `202611200003_auth_identity_guard.sql`, `202611200004_simulations.sql`. SQL applicato e manifest SHA256 in `.local/cloud-preflight/`, ignorati da Git; sorgenti SQL conservati invariati. **La cronologia cloud contiene un bootstrap consolidato, quella locale quattro versioni: riallinearle con un piano verificato prima di futuri `db push`/`migration up` remoti. Non riapplicare automaticamente i quattro file sul cloud.**
- Conteggi e impronte server prima/dopo invariati: `players` 32, `teams` 31, `gift_categories` 19, `gifts` 32, `gift_assignments` 0, `package_votes` 65, `game_settings` 3. Le righe rimangono in `public`; RLS forzata e grant a PUBLIC/anon/authenticated/service_role revocati. Questo ritira intenzionalmente gli accessi della versione 2025. Nessun contenuto personale esportato. Su scelta dell'utente lo storico è conservato in Supabase: **nessun backup esterno o ripristino dello storico certificato**.
- Stato subito dopo il bootstrap: una ufficiale inattiva, zero simulazioni, zero fixture locali, zero account Auth; RLS forzata sulle tabelle private, nessun PUBLIC EXECUTE, assegnazioni inaccessibili ai ruoli client. Successivamente creato il solo primo account Auth tramite Magic Link, ancora da confermare come descritto sopra. Le verifiche A/B/admin del cloud restano da svolgere con identità reali.
- Data API: l'utente ha salvato solo `fc_api` tra gli schemi esposti; `fc_private` e `public` esclusi. Il tentativo SQL di configurare `authenticator` era stato rifiutato perché ruolo riservato, senza modificare impostazioni o registrare una seconda migrazione. Diagnostica Data API successiva superata.
- Advisor dopo la migrazione: eliminati i sette rilievi critici RLS del legacy. Restano tre avvisi `pg_graphql_authenticated_table_exposed` su letture personali di `profiles`, `participations`, `edition_admins`, protette da policy di titolarità. Richiedono revisione e prove cloud con utenti distinti; non sono una certificazione di assenza di divulgazioni. [Riferimento del controllo](https://supabase.com/docs/guides/database/database-linter?lint=0027_pg_graphql_authenticated_table_exposed).

Le sezioni B03–B06 successive sono snapshot locali precedenti. La procedura generale di backup/produzione resta un riferimento per interventi futuri; il bootstrap sopra è stato autorizzato con conservazione in posto e limite di recupero esplicito.

### App locale con database cloud

1. Nel Dashboard del progetto recuperare Project URL e **publishable key**, oppure la vecchia chiave `anon`. Completare `SUPABASE_URL` e `SUPABASE_PUBLISHABLE_KEY` in `.env.local`; `APP_ORIGIN` deve coincidere con l'origin Next. Su questa macchina attualmente è `http://localhost:3003`, perché le porte precedenti sono occupate. Non usare `service_role`, `sb_secret_` o password DB. Non copiare credenziali nella documentazione o in chat.
2. Eseguire `npm run check:supabase`. Il comando carica gli env di sviluppo con le stesse precedenze di Next ed esegue esclusivamente GET con timeout e redirect disabilitati. Verifica Auth/provider email/conferma email, il contratto `fc_api.edition_status` e il rifiuto anonimo di `my_account` e `list_simulations`. Non stampa chiavi, payload remoti o errori di rete grezzi. Un esito positivo è un controllo preliminare, non una certificazione di RLS, SMTP o di tutte le migrazioni.
3. Avviare **`npm run dev`**. `npm run dev:local` continua a forzare Docker e non va usato per il cloud. Riavviare Next dopo cambi agli env. `npm run db:local -- configure` non sovrascrive un file già presente.
4. Sul progetto attuale il bootstrap è già installato: non riapplicare le migrazioni. Per nuovi interventi usare inventario aggiornato, piano verificato e autorizzazione; considerare la cronologia consolidata descritta sopra.
5. Nel Dashboard Data API mantenere esposto soltanto **`fc_api`**, con `fc_private` e `public` esclusi. Grant e funzioni provengono dalle migrazioni validate: non copiare grant generici indiscriminati da esempi.
6. In Auth, conferma email attiva e template **Magic Link e Confirm signup** corrispondenti a `supabase/templates/magic-link.html`; autorizzare `http://localhost:3003/auth/confirm` e `http://localhost:3003/auth/callback` per il server attuale. Il Site URL richiesto per la nuova versione è `https://fanta-claus.vercel.app`; includere le due callback HTTPS della tabella sotto. L'avvio Next non cambia impostazioni nel Dashboard.
7. Collaudare SMTP e consegna reale. Senza SMTP personalizzato il servizio predefinito Supabase limita i destinatari ai membri del team del progetto; non basta per l'accesso di tutti i partecipanti. Le caselle `example.test` e Mailpit valgono solo sul locale. Preparare primo account/admin con la procedura privilegiata descritta sotto; `local:prepare` non è un comando cloud.

Non eseguire `test:local`, `test:supabase` o `test:e2e` sul progetto remoto: sono suite con fixture, reset e rimozioni progettate per i container verificati. Le prove cloud richiedono account di test concordati, casi A/B/admin e dati limitati alle simulazioni autorizzate. La richiesta di provare il collegamento online non attiva l'ufficiale e non dimostra l'isolamento dall'eventuale produzione 2025.

### Configurazione Vercel

| Impostazione | Valore richiesto |
| --- | --- |
| Framework / runtime | Next.js; Node 24 come da `package.json` |
| Installazione / build | Lockfile npm; installazione riproducibile `npm ci`, build `npm run build` |
| `SUPABASE_URL` | Project URL del progetto cloud verificato |
| `SUPABASE_PUBLISHABLE_KEY` | Publishable key dello stesso progetto, solo env server |
| `APP_ORIGIN` | `https://fanta-claus.vercel.app` in Production; `http://localhost:3003` sul server di sviluppo attuale |
| Supabase Auth | Site URL `https://fanta-claus.vercel.app`; redirect esatti `https://fanta-claus.vercel.app/auth/confirm` e `https://fanta-claus.vercel.app/auth/callback`, oltre alle due callback localhost per lo sviluppo autorizzato |
| Preview | Progetto Supabase di collaudo distinto, env separati e callback esplicite; nessun wildcard indiscriminato sul progetto ufficiale |

Il dominio Vercel è stato comunicato dall'utente; configurazione del progetto e callback remote restano da verificare. Le tre variabili devono essere impostate nelle configurazioni Vercel: il `.env.local` locale è escluso da Git. Non sono necessarie variabili `NEXT_PUBLIC_*`, `SESSION_SECRET` o service role nel percorso 2026. Nessuna migrazione deve essere aggiunta alla build o al normale avvio. Configurare gli env prima di un deployment richiesto esplicitamente; mantenere l'attivazione ufficiale come azione manuale successiva al collaudo.

Riferimenti verificati: [schemi Data API](https://supabase.com/docs/guides/api/using-custom-schemas), [sicurezza Data API](https://supabase.com/docs/guides/api/securing-your-api), [template email](https://supabase.com/docs/guides/auth/auth-email-templates), [redirect](https://supabase.com/docs/guides/auth/redirect-urls), [limiti SMTP](https://supabase.com/docs/guides/auth/auth-smtp), [env Vercel](https://vercel.com/docs/environment-variables), [Node 24 su Vercel](https://vercel.com/changelog/node-js-24-lts-is-now-generally-available-for-builds-and-functions).

## Avvio pratico Windows / PowerShell — B06, 20 novembre 2026

La web app è utilizzabile sullo stack locale reale. Le istruzioni B03–B05 più sotto conservano il contesto di migrazione; le precedenti assenze di Docker/CLI e di collaudo locale sono superate da questa sezione. La produzione rimane esclusa. Regole definitive di gioco, hosting e recupero 2025 reale non sono certificati dal collaudo locale.

### Prerequisiti e prima configurazione

- Node 24 e npm 11, dipendenze da `package-lock.json` (`npm ci` su un nuovo checkout).
- Docker Desktop avviato, modalità **Linux containers**, backend WSL2 funzionante. Verificare `docker version`: deve comparire anche **Server**. Su questo computer sono presenti Desktop 4.72.0 / Engine 29.4.2; non è stata necessaria un'installazione di sistema.
- CLI Supabase 3.2.0 inclusa nelle devDependencies: nessuna installazione globale, token cloud o login Supabase necessari. Playwright 1.65.1 usa Edge installato su Windows per gli E2E.

Da `C:\Users\Iquadro\Documents\fanta-claus`:

```powershell
# Se Docker Desktop non è già in esecuzione:
Start-Process -FilePath 'C:\Program Files\Docker\Docker\Docker Desktop.exe' -WindowStyle Hidden
docker version

# Prima preparazione: non cancella dati locali preesistenti.
npm run db:local -- start
npm run db:local -- migrate
npm run local:prepare
npm run dev:local
```

Attendere «Ready». Per gli avvii quotidiani basta **`npm run dev:local`**: avvia stack, applica eventuali migrazioni pendenti e lancia Next. Non esegue reset, non ricrea utenti, non apre iscrizioni e non attiva l'ufficiale.

| Servizio di collaudo personale | URL verificato / porta |
| --- | --- |
| Web app | **http://localhost:3000** |
| Email Mailpit | **http://127.0.0.1:54324** |
| Supabase Studio | http://127.0.0.1:54323 |
| Auth / Data API | http://127.0.0.1:54321 |
| PostgreSQL | 127.0.0.1:54322; nessuna credenziale da copiare nel codice |

Usare `localhost:3000` nel browser, come nelle callback configurate. `dev:local` legge la chiave pubblica dal solo stack riconosciuto e la passa a Next in memoria. Se serve anche un `.env.local` per `npm run dev`, usare `npm run db:local -- configure`: crea il file solo se assente, senza stampare chiavi. Il percorso raccomandato resta `dev:local`, che forza tutte le variabili Supabase usate dall'app sul locale. Non copiare env di produzione.

### Admin, utente A e utente B reali

`local:prepare` crea/verifica **admin@example.test** con un vero Magic Link nel Mailpit locale, crea il profilo «Admin Collaudo», assegna il ruolo tramite la procedura privilegiata `fc_private.set_edition_admin` e lo iscrive alla fixture locale. Chiude la sessione tecnica; non salva token o password. Non esiste una password dell'admin.

1. Aprire l'app → «Accedi con la tua email». Lasciare «Ho già un account», inserire `admin@example.test`, premere «Invia link di accesso».
2. Aprire Mailpit, scegliere l'email **più recente** per quell'indirizzo, aprire il link e premere «Conferma e accedi». Un GET da solo non consuma il link.
3. Dal profilo aprire «Amministrazione 2026», poi «Gestisci simulazioni». Navbar e profilo offrono l'accesso all'admin; non servono URL nascosti.
4. Per A e B usare due profili browser distinti o sessioni private separate. Dal form scegliere «Crea un nuovo account» con `utente.a@example.test` e `utente.b@example.test`. Non serve possedere queste caselle: le email vengono intercettate da Mailpit, senza consegna pubblica.
5. Per ciascuno aprire il link, inserire nome/cognome, scegliere l'avatar e salvare. Al primo salvataggio nome/cognome diventano modificabili soltanto dall'admin. Cambiare avatar, ricaricare e verificarne la persistenza.
6. L'account non iscrive automaticamente: provare separatamente «Iscriviti al 2026». Verificare refresh, navigazione, «Esci» e nuovo Magic Link. A/B non vedono la gestione amministrativa e sono respinti anche dalle API dirette.

La fixture apre account/iscrizioni **solo nel database locale** per sette giorni e lascia `editions.activated_at` nullo. L'interfaccia mostra «Collaudo locale». Non premere né invocare l'attivazione ufficiale. Per rinnovare o riaprire la finestra locale eseguire esplicitamente `npm run local:prepare`: conserva account, profili, simulazioni e storico, ma rinnova la scadenza e riapre le iscrizioni di prova. Il comando rifiuta un database con ufficiale attiva o iscrizioni già bloccate definitivamente. Il flag privilegiato non è popolato dalle migrazioni e non ha API/grant client. Non è un bypass della verifica email o dei ruoli.

L'admin può chiudere le iscrizioni dal pannello. A/B continuano a richiedere Magic Link; nuovi account e nuove membership vengono rifiutati. Un account creato prima della chiusura può completare il profilo, senza ottenere automaticamente una membership tardiva.

### Prova delle simulazioni

1. «Gestisci simulazioni» → assegnare un nome e creare «Prova A».
2. Nel dettaglio impostare «Congela tempo della simulazione», scegliere data/ora di prova e una chiusura iscrizioni successiva (per esempio un'ora dopo), selezionare «Iscrizioni aperte» e salvare. Gli input usano l'ora del dispositivo; il riepilogo autorevole è UTC dal database.
3. Aggiungere almeno due partecipanti fittizi con nome/cognome/avatar. Modificare e rimuovere un personaggio, ricaricare e verificare i dati persistiti. Non vengono creati account Auth e questi personaggi non possono accedere.
4. «Avanza di un'ora/un giorno» congela il nuovo tempo soltanto per questa simulazione. Alla scadenza, inclusa, nuove aggiunte vengono rifiutate. Si possono modificare i dati di profilo fittizio; nuove fasi, sorteggio e blocchi permanenti arriveranno con B07.
5. «Usa orologio reale» ripristina il tempo DB solo per quella prova. «Ricarica stato» aggiorna anche la fase con clock reale; il riepilogo mostra l'istante della lettura, non un countdown autonomo del browser.
6. Tornare all'elenco, creare «Prova B», riaprire A e verificarne l'indipendenza. Eliminare A con la conferma del suo nome; B, account reali e ufficiale rimangono invariati. La cancellazione è definitiva per la singola fixture selezionata.
7. Con due schede sulla stessa simulazione, salvare da entrambe: la versione superata riceve un errore di conflitto e richiede «Ricarica stato». Il rifiuto non sovrascrive il salvataggio vincente.

Sono testabili adesso: Auth/email locale, profilo/avatar, account distinti, iscrizione/chiusura, autorizzazioni admin, correzione nomi dei partecipanti, simulazioni e tempo controllato. Sorteggio/destinatario, TeamBuilder, regali, voti, punti e classifica 2026 richiedono B07–B09; nessun pulsante ne dichiara un successo simulato.

### Test riproducibili e arresto

```powershell
npm run lint
npm run typecheck
npm test
npm run test:db          # PostgreSQL/PGlite, primitive Auth dichiaratamente fixture
npm run build:isolated
npm run test:smoke       # HTTP/SSR con stub, distinto dai test reali
npm run test:local       # DISTRUTTIVO solo per fanta-claus-test, mai per fanta-claus-local
npm run test:e2e         # Playwright/Edge + stack test reale, dopo test:local
npm audit --package-lock-only --ignore-scripts
git diff --check

# Nel terminale Next: Ctrl+C, poi:
npm run db:local -- stop
npm run db:local -- stop test   # facoltativo, se usato per test automatici
```

Lo stack usa e getta usa API 55321, PostgreSQL 55322, Studio 55323, Mailpit 55324 e Next 3100; ha JWT di 120 secondi per provare il refresh dopo scadenza reale. L'E2E attende anche i 30 secondi di tolleranza temporale del gateway: il percorso completo impiega alcuni minuti. `test:local` ricostruisce il suo schema, verifica le sette fixture legacy e l'intera catena migrazioni, poi esegue Auth/Data API/RLS/concorrenza reali. `test:e2e` prepara la propria fixture e una copia isolata dei sorgenti in `.local/e2e-app/<UUID>`, senza file env; avvia/arresta il proprio Next e conserva screenshot in `.local/e2e`. Non salva trace contenenti token. Non eseguire le due suite reali contemporaneamente perché condividono lo stack test. Il collaudo personale su 3000 resta separato.

`test:supabase` è la sola suite diretta, utilizzabile sullo stack test appena ricostruito/inattivo/senza profili; dopo E2E usare `test:local` per la ricostruzione. La ricostruzione manuale `npm run db:local -- rebuild-test test` è esplicita e limitata al test; nessun reset è offerto sullo stack personale. Stop conserva i volumi e le simulazioni del collaudo.

### Problemi noti e rimedi

- **Docker Server assente / named pipe non trovata:** avviare Desktop, attendere il motore Linux e ripetere `docker version`. Gli script Windows usano la pipe locale `dockerDesktopLinuxEngine`, senza rispettare endpoint Docker remoti ambientali. Un'installazione diversa richiede adeguare/verificare esplicitamente questo prerequisito.
- **Prima partenza lenta:** la CLI scarica le immagini. Il wrapper omette l'output che può contenere chiavi; il termine del comando o l'errore sanificato indicano l'esito. Non interrompere/resettere dati per la sola attesa.
- **Porte occupate:** liberare 3000/54320–54324 o 3100/55320–55324. Non cambiare solo la porta Next: callback e controllo degli endpoint devono coincidere.
- **Iscrizioni chiuse:** rinnovare esplicitamente `local:prepare`; l'avvio quotidiano non riapre la fixture. Per account esistenti usare «Ho già un account».
- **Email/link non utilizzabile:** scegliere l'email più recente nel Mailpit dello stack giusto; un link consumato/scaduto richiede un nuovo invio. Verificare `localhost` e la porta della callback.
- **Conflitto simulazione:** ricaricare lo stato e ripetere la modifica sulla versione corrente. Non insistere con lo stesso payload o identificativo di un'altra partita.
- **Edge assente negli E2E Windows:** installare/abilitare Edge oppure predisporre Chromium Playwright e scegliere esplicitamente il relativo browser nel runner; nessun download browser implicito durante il test. Il browser è stato effettivamente disponibile in questa sessione.
- **GoTrue diretto a iscrizioni chiuse:** la versione locale restituisce anche HTTP 500/codice numerico 500 per il trigger di rifiuto; i test verificano comunque zero account inseriti. L'API applicativa anticipa questo caso con 403 e messaggio comprensibile.

Nessuna migrazione o prova distruttiva usa la produzione. Conservazione 2025 reale, catalogo completo, SMTP pubblico, configurazioni Vercel e backup/restore del servizio ospitato restano verifiche separate.

## Riferimento migrazione B03–B05 (snapshot precedente)

Riferimento aggiornato al 20 novembre 2026. **Nessuna operazione remota eseguita. Non è un'autorizzazione a migrare o pubblicare.** Le migrazioni sono provate con PGlite e stack Supabase locale completo; SMTP pubblico, hosting e recupero dei dati 2025 reali richiedono ancora collaudo. Lo stato conclusivo dei comandi è in [AUDIT_REPORT.md](AUDIT_REPORT.md).

## Fonti e limiti della baseline

Letti entrambi i CSV in `docs/db-audit`: colonne/default/nullabilità e vincoli/indici/grant/RLS delle sette tabelle. Gli indici indicano lo schema `public`. Confermati PK, FK e UNIQUE riportati nei CSV, inclusi `gifts_santa_owner_unique`, conflitto votante/tipo e `gift_assignments(giver_id text, category_id text)` senza FK documentata. Non si trasforma `gift_assignments` nel nuovo sorteggio.

Mancano DDL completo, proprietari, ACL di schema/colonne/sequenze, grant ereditati, definizioni delle policy, trigger ordinari/event trigger, view/RPC, estensioni/versioni complete, ruoli/default privilege di tutti i proprietari e campione dati/risultati 2025 approvato. I CSV non dimostrano l'assenza di questi oggetti. I nomi dei due schemi esposti non sono stati forniti; il secondo nome resta da rilevare nelle impostazioni Data API. `tests/sql/legacy-fixture.sql` ricostruisce soltanto le informazioni disponibili, con dati fittizi: **non è una baseline di produzione**. `supabase/inspect/preflight.sql` prepara un inventario di catalogo senza righe utente né corpi di funzioni; eventuale esecuzione remota richiederà autorizzazione e sanificazione dell'output.

## Modello e confini implementati

- `auth.users`: identità UUID/email verificata, gestita da Supabase Auth. Nessun collegamento al vecchio owner ID, nemmeno per nome uguale.
- `fc_private.profiles`: nome/cognome inizializzati una sola volta dopo verifica email; solo avatar modificabile dall'utente. Identificativi ammessi: `santa`, `reindeer`, `elf`, `snowman`. Nessun URL arbitrario.
- `editions`, `games`, `game_config`: edizione, partita ufficiale/simulazione e configurazione distinte; una sola ufficiale per anno. Il seed crea soltanto il 2026, **inattivo**, iscrizioni chiuse e nessuna scadenza presunta. B06 aggiunge metadata, API e personaggi fittizi alle simulazioni, con il ciclo di preparazione/iscrizione; le altre meccaniche arriveranno con B07–B09.
- `participations`: membership per UUID/partita/edizione con FK composte; una partecipazione 2027 o a una simulazione non vale per l'ufficiale 2026. Registrare un account non iscrive automaticamente all'edizione: prima profilo, poi conferma esplicita di partecipazione.
- `edition_admins`: **proposta tecnica conservativa D03 implementata per edizione**, senza ruolo globale. Due o più admin possono iscriversi come tutti. Concessione/revoca soltanto da operatore DB, mai registrazione/metadata/API. Un admin 2026 corregge nomi solo di partecipanti all'ufficiale 2026. Il profilo personale è condiviso tra future edizioni: la correzione riguarda quel profilo, senza alterare dati di gioco o storico 2025. Confermare D03 prima della pubblicazione.
- `secret_assignments`: contenitore vuoto riservato a B07; FK su partecipazioni della stessa partita/edizione, unicità donatore/destinatario e divieto di autoassegnazione. **Nessun grant o endpoint di lettura/scrittura**, anche per admin applicativi. Sorteggio, rivelazione e poteri successivi non implementati.
- `auth_bootstrap`: autorizzazione infrastrutturale monouso e a scadenza per creare il primo account a iscrizioni chiuse. Non assegna ruolo, non iscrive alla partita e non è una lista di approvazione della registrazione ordinaria.

Tutte le undici tabelle private hanno RLS abilitata e forzata. `authenticated` legge direttamente solo il proprio profilo, le proprie membership e i propri ruoli; non ha DML diretto. Anonimo e service role non hanno grant sul nuovo dominio. Nessun client service role nel percorso 2026. `fc_api` espone soltanto RPC con proiezioni minime; i server client usano chiave pubblica e sessione utente, quindi la stessa autorizzazione DB vale anche per chiamate dirette.

Le RPC `SECURITY DEFINER` hanno `search_path=''`, riferimenti qualificati, identità da `auth.uid()` più email confermata letta in `auth.users`, controllo ruolo DB e input/vincoli. Nessun ID di edizione/partita selezionabile nelle RPC ordinarie. Le funzioni nuove non sono eseguibili da `PUBLIC`; per quelle amministrative il grant ad `authenticated` consente soltanto di raggiungere la verifica interna del ruolo.

Il proprietario delle migrazioni/RPC deve essere un ruolo infrastrutturale verificato con BYPASSRLS (o superuser); altrimenti la migrazione fallisce prima di creare oggetti. RLS forzata non viene aggirata attribuendo nuovi privilegi ai ruoli applicativi. Il ruolo reale di esecuzione sul servizio ospitato va ancora verificato.

**Default privilege:** la revoca per schema da sola non sottrae il default globale PostgreSQL `PUBLIC EXECUTE`. La prima migrazione revoca anche i default globali del ruolo che la esegue, per funzioni e tabelle future; gli oggetti futuri di quel proprietario, in qualunque schema, necessitano di grant espliciti. Non cambia retroattivamente le ACL degli altri oggetti. Altri proprietari e grant/default di schema vanno inventariati e corretti separatamente. Mantenere in hosting solo `fc_api` tra gli schemi applicativi esposti e disabilitare l'esposizione automatica delle nuove tabelle: il file locale non cambia il Dashboard remoto.

## Autenticazione e chiusura iscrizioni

`@supabase/ssr` gestisce PKCE, cookie e refresh con Next 16 App Router. `src/proxy.ts` aggiorna i cookie della richiesta e della risposta; pagine/API verificano `getUser()`, mai il solo oggetto di `getSession()`. Cookie HttpOnly, SameSite=Lax, Secure in produzione, Path=/; client Supabase solo server. Risposte personali e refresh non usano cache condivise. Logout usa `signOut({scope:'local'})`, revoca il refresh della sessione corrente e rimuove anche il vecchio cookie. Come previsto da Supabase, un access JWT già copiato può restare valido fino alla sua scadenza: non è una revoca istantanea di ogni JWT emesso.

- Accesso esistenti: `shouldCreateUser:false`, disponibile anche a iscrizioni chiuse.
- Creazione account: richiesta distinta con `shouldCreateUser:true`, verificata dall'app e dal trigger di INSERT su `auth.users`. Il trigger controlla il gate DB anche per richieste Auth dirette, con lock condiviso sulla configurazione; nessun filtro dominio.
- Profilo: inizializzazione separata, possibile anche dopo chiusura per account già creati; non comporta membership. Un account creato prima ma verificato dopo la scadenza non aggira la chiusura della membership.
- Iscrizione: RPC transazionale con lock sulla configurazione, tempo DB e retry idempotente. Richiede attivazione, apertura, scadenza futura e `enrollment_locked=false`. Membership esistente conservata alla chiusura. B07 dovrà impostare il blocco permanente nella stessa transazione del sorteggio, senza riapertura implicita all'annullamento.

Il template di conferma registrazione e quello Magic Link puntano a `/auth/confirm?token_hash=…&type=email`. La pagina non consuma il link al semplice GET: richiede un clic consapevole, poi POST same-origin; errori scaduto/riusato/invalido consentono un nuovo invio. L'URL viene ripulito dal browser al clic. Il fallback `/auth/callback` scambia solo un codice PKCE con destinazione fissa `/profilo`; nessun `next` arbitrario. Origin di ritorno esclusivamente da `APP_ORIGIN`, non da header forwarded/Host. Impostare no-referrer e non registrare query di callback/token nei log dell'hosting.

**Guard Auth e GoTrue:** la terza migrazione consente l'hash provvisorio di Magic Link prima della verifica, lo elimina alla conferma e impedisce successive impostazioni di password/cambi email o UUID. La transizione è ora compatibile con il ciclo Magic Link reale di GoTrue 2.198.0 locale, oltre ai test PostgreSQL. Non è una certificazione di versioni/configurazioni ospitate diverse. Cambio email/recupero eccezionale restano D01, senza UI alternativa o modifica arbitraria dei campi Auth. Non abilitare altri provider senza un blocco concordato.

## Ambiente locale

Docker/CLI e stack completo sono operativi come descritto nella guida iniziale. I client PostgreSQL usati dalle prove sono quelli del container locale verificato; nessuna installazione nativa è necessaria. PGlite rimane una suite distinta: esegue DDL, ACL, RLS, vincoli e trigger, ma usa fixture Auth e non sostituisce GoTrue/PostgREST né la concorrenza multi-connessione.

Sequenza manuale alternativa all'avvio unico `dev:local` (CLI 3.2.0 inclusa):

```text
npm run db:local -- start
npm run db:local -- migrate
npm run db:local -- configure
npm run dev:local
```

Wrapper con comandi ammessi espliciti, nessun argomento URL/ref/progetto remoto, nessun `link`, `db push` o deployment. `migrate` usa il default locale di CLI v3 in workdir dedicato senza link/env. Reset consentito solo nello stack test separato e con comando esplicito. `configure` verifica il loopback e crea `.env.local` soltanto se assente, senza stampare chiavi. `supabase/config.toml` usa solo `fc_api`, PostgreSQL 17, conferma email attiva, refresh rotation e `[local_smtp]`/Mailpit sulla porta 54324. Nessuna connessione SMTP pubblica.

`test:db` esegue PostgreSQL/PGlite. `test:local` prepara lo stack usa e getta, poi `test:supabase` esegue la suite reale con utenti Auth email di fixture, SQL nel container verificato e Mailpit. Richiede uno stack test inattivo e senza profili, ripristina le impostazioni e rimuove gli UUID creati. L'attivazione esplicita viene provata e poi annullata solo nella fixture usa e getta; l'ufficiale del collaudo personale non viene attivata. Le prove reali e browser sono registrate nell'audit. `test:smoke` conserva lo stub HTTP come regressione distinta.

Variabili 2026: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `APP_ORIGIN`. Compatibilità con `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` e chiave anon preesistente. Nessun segreto necessario alla build isolata; service role e `SESSION_SECRET` appartengono soltanto al codice storico non instradato. La dipendenza SSR 0.12.7 richiede Supabase JS >=2.114: lock aggiornato a 2.119.2; PGlite 0.5.17 è solo tooling di test. Nessun servizio a pagamento introdotto.

## Primo amministratore e attivazione

Procedura soltanto privilegiata, sul collaudo prima e sull'ufficiale solo con autorizzazione separata:

1. Operatore DB registra un'email verificata fuori banda in `fc_private.auth_bootstrap`, normalizzata e con scadenza breve. Nessun ruolo in metadata.
2. Per richiedere il primo Magic Link usare l'endpoint Auth dell'ambiente controllato: la UI di registrazione ordinaria resta chiusa. Il trigger consuma l'autorizzazione monouso. Il proprietario dell'email conferma e completa il profilo; non è ancora un admin o un partecipante.
3. Operatore verifica l'UUID Auth e chiama `fc_private.set_edition_admin` con UUID, edizione e booleano. La procedura non ha EXECUTE per anon/authenticated/service role. Revoca con lo stesso identificativo e booleano falso; le RPC rileggono subito il ruolo.
4. L'admin accede al pannello, che non attiva nulla al caricamento. **Non premere attivazione ufficiale prima del collaudo B06–B11.** Per il solo test isolato si verifica il comando con conferma testuale `ATTIVA 2026`.
5. Attivazione e apertura iscrizioni sono azioni separate. Apertura richiede una data futura scelta esplicitamente; il form indica l'ora del dispositivo, il valore memorizzato è timestamptz e il riepilogo mostra UTC. Date/fuso ufficiale restano D06.

## Protezione legacy e piano di produzione

Migrazioni in ordine: `202611200001_identity_editions.sql` (modello/RPC/guard signup), `202611200002_quarantine_legacy.sql` (solo RLS/ACL sulle sette tabelle esistenti), `202611200003_auth_identity_guard.sql` (guard identità/password). Ogni file usa una transazione. La seconda tollera tabelle assenti in un DB vuoto ma non ne inventa il DDL. Non sposta o aggiorna righe, né cambia PK/FK/formule. Il legacy perde volutamente ogni accesso anon/authenticated/service role, inclusi TRUNCATE e TRIGGER; nessuna policy permissiva aggiunta.

I vecchi handler restituiscono 410, inclusi login con codice, reset, dati/punteggi 2025 e mutazioni. Pagine ordinarie espongono il 2026; squadre/voti/classifica non ereditano regole 2025. I sorgenti B01+B02 sono preservati in `src/legacy2025` e nei componenti/librerie storici non importati dal percorso ordinario; i test storici restano eseguibili. Non ripubblicare le vecchie route dopo la quarantena.

**Prima di considerare pronte le migrazioni di produzione:**

1. Autorizzazione separata; inventario completo sanificato e confronto con CSV. Identificare i due schemi esposti, tutti i proprietari, ACL/default, grant indiretti, view/RPC/event trigger. Un vecchio SECURITY DEFINER ancora eseguibile potrebbe aggirare la RLS sulle tabelle: la sola quarantena non certifica questi oggetti sconosciuti.
2. Backup manuale coerente e prova di ripristino descritti sotto; acquisire campione/riferimenti 2025 approvati, senza reinterpretare santa/receiver o associare nomi ad Auth.
3. Riprodurre su DB isolato reale schema originale, dati sanificati e versioni; eseguire tutte le migrazioni, test Supabase/browser e richieste dirette anon/A/B/più admin. Verificare anche identità/password guard, cookie persistenti/refresh, link cross-device e concorrenti, clock/scadenze, perdita rete e riuso link.
4. Preparare finestra di manutenzione e sospensione delle scritture legacy. Applicazione 2026 e chiusura degli accessi legacy devono essere coordinate; non esiste compatibilità operativa con i vecchi codici dopo la migrazione. Nessuna modifica ora.
5. Solo dopo ulteriore autorizzazione, applicare i file SQL validati, restringere gli schemi Data API a `fc_api`, disattivare autoesposizione e correggere grant degli altri proprietari/oggetti inventariati. Verificare realmente che vecchie chiavi e token non leggano o modifichino le sette tabelle.
6. Vercel: verificare progetto/branch/runtime, impostare le tre variabili per ambiente, progetto Supabase distinto per Preview/collaudo, nessuna credenziale ufficiale nelle preview. Rimuovere le variabili legacy dal nuovo deployment solo dopo l'inventario. Nessuna cache/ISR per dati personali o risposte con Set-Cookie.
7. Supabase Auth: Site URL con origin HTTPS esatto; Redirect URLs soltanto `/auth/confirm` e `/auth/callback` degli ambienti consentiti, niente wildcard indiscriminate; conferma email abilitata, template registrazione e Magic Link aggiornati, niente provider/password UI aggiuntivi. Se si usa temporaneamente il template PKCE standard, RedirectTo deve essere `/auth/callback`; quello versionato usa `/auth/confirm` e funziona anche su altro browser.
8. Configurare SMTP quando scelto dall'utente, con dominio/mittente autorizzati e limiti antispam adeguati; testare la consegna reale con destinatari esterni al team del progetto, spam, link e retry. Nessun provider scelto o attivato qui. L'SMTP predefinito Supabase è ristretto e non soddisfa l'accesso pubblico senza un collaudo/configurazione specifici.
9. Verificare l'inattività dell'ufficiale e l'assenza di iscritti o risultati fittizi. Eventuale pubblicazione e attivazione ufficiale sono autorizzazioni separate, quest'ultima solo manuale dopo collaudo completo.

## Backup manuale Free e recupero

Il piano Free dichiarato non ha backup automatici disponibili. Una copia del solo CSV non include vincoli, grant, trigger, assegnazioni e impostazioni. Eseguire la procedura **solo quando autorizzata**, con credenziali in un profilo PostgreSQL protetto/secret manager, senza passarle nel comando o riportarle nei log.

1. Operatore registra versioni PostgreSQL/Supabase, oggetti gestiti e applicativi, configurazione Auth/Data API/email, proprietari e grant. Bloccare scritture nella finestra concordata; mantenere l'originale consultabile con accesso privilegiato. Conservare snapshot originale delle ACL ma non ripristinare automaticamente i permessi pubblici insicuri.
2. Backup logico manuale con `pg_dump` in formato custom e snapshot coerente, più inventario ruoli senza password (`pg_dumpall --roles-only --no-role-passwords`). Usare un servizio PostgreSQL preconfigurato e protetto, non URL/password nei log. Verificare che il dump includa tutte le sette tabelle, dati, `gift_assignments`, default, indici, FK, trigger, policy e ACL; includere gli oggetti Auth/storage necessari se presenti. Fallimenti o esclusioni degli schemi gestiti devono essere risolti e registrati, non ignorati. Non presumere ripristinabile un dump completo in un nuovo Supabase senza verificare conflitti/versioni degli oggetti gestiti.
3. Stessa finestra/snapshot per un manifest con conteggi e digest canonici ordinati di **tutte le colonne** di ogni tabella (timezone UTC), schema/ACL e vincoli. Esportare anche riferimenti approvati di squadre, voti, risultati e campione con santa diverso dal receiver. Conservare dump/manifest cifrati fuori repository, con checksum del file e accesso limitato; contengono dati personali e vecchi codici.
4. Verificare catalogo del dump con `pg_restore --list`; ripristinare su database isolato compatibile con ruoli/estensioni corretti e `--exit-on-error`. Confrontare digest/conteggi, vincoli, `santa_owner_id`, `receiver_owner_id`, bonus/malus, moltiplicatori, voti, impostazioni e assegnazioni. Riconciliare i risultati 2025 approvati con il calcolo storico preservato.
5. Applicare le nuove migrazioni **sulla copia ripristinata**; ripetere il confronto integrale legacy e le prove RLS/Data API. Riportare durata, anomalie, versioni e risultato di recupero; finché questa prova manca, la migrazione ufficiale non è pronta.

Recupero preferito: sospendere il nuovo servizio, preservare anche i nuovi dati 2026 e ripristinare il backup in una destinazione isolata; verificare e decidere un recupero forward. Non fare restore distruttivo sopra produzione e non ripristinare automaticamente il deployment con codici o grant pubblici vulnerabili. `supabase/rollback/identity-local.sql` è un rollback **solo locale** con guard esplicita: elimina esclusivamente il nuovo dominio e i suoi trigger, lasciando intatti legacy e quarantena; prima esportare eventuali nuovi dati, perché lo schema 2026 viene rimosso. I default sicuri non vengono riaperti. Non è un piano di downgrade automatico di produzione.

PGlite verifica backup/ripristino della propria directory, rollback e riapplicazione senza cambiare i valori legacy fittizi. **Non è stata verificata la procedura pg_dump/pg_restore su Supabase reale né l'integrità dei dati 2025 reali.**

## Fonti tecniche consultate

- [Supabase SSR e Next](https://supabase.com/docs/guides/auth/server-side/creating-a-client): client per richiesta, proxy Next 16, verifica server e cache.
- [Magic Link](https://supabase.com/docs/guides/auth/auth-email-passwordless): `shouldCreateUser`, token hash, URL consentiti.
- [Sorgente GoTrue MagicLink](https://github.com/supabase/auth/blob/master/internal/api/magic_link.go): hash provvisorio durante signup da verificare sulla versione effettiva dello stack.
- [Data API](https://supabase.com/docs/guides/api/securing-your-api): schemi esposti, grant e RLS.
- [CLI v3](https://supabase.com/docs/guides/local-development/cli/migrating-to-v3), [configurazione](https://supabase.com/docs/guides/local-development/cli/config) e [Mailpit](https://supabase.com/docs/guides/auth/testing-auth-flows): target locale, `local_smtp`, conferme locali.
- [SMTP Supabase](https://supabase.com/docs/guides/auth/auth-smtp): servizio predefinito limitato ai destinatari autorizzati, SMTP esterno necessario per il rilascio pubblico richiesto.
