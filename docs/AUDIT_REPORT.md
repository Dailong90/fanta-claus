# Fanta Claus — audit tecnico

## Avatar esclusivi: implementazione e migrazione autorizzata — 3 dicembre 2026

Verificati tutti i 50 file originali: numeri 001–050, PNG 128×128, contenuti distinti. Ricostruiti Magic Link → sessione → profilo → iscrizione distinta, RPC e chiamanti nel profilo/admin/Secret Santa. Acquisiti dal catalogo online vincoli, definizioni reali, ACL e policy del profilo: un profilo esistente, quattro ID emoji ammessi, nessuna unicità. Le modifiche locali precedenti sono conservate; i sorgenti preesistenti corrispondono alla copia già pubblicata, non a modifiche estranee da includere incidentalmente.

Implementati catalogo PNG, disponibilità personale, scelta facoltativa/automatica, cambio tramite dialogo e gestione dei conflitti. Migrazione con FK, chiave normalizzata UNIQUE e lock transazionale comune alle due mutazioni. Nomi/cognomi non modificabili dal partecipante. Fittizi separati dal pool reale; compatibilità delle letture esistenti mantenuta. Nessun pacchetto aggiunto/aggiornato, nessun asset rinominato.

**Verifiche isolate superate:** lint, TypeScript, build Next in copia senza env reali; **278 test applicativi / 15 file**, più i 10 test UI pertinenti ripetuti dopo la correzione di scorrimento. **236 controlli PostgreSQL/PGlite preesistenti + 33 nuovi**: alias precedenti, assegnazione manuale e prima libera, conflitto senza profilo parziale, cambio/rilascio/retry, utente B invariato, admin senza scritture dirette, anonimo, esaurimento, recupero dal dump e conservazione delle sette tabelle 2025 di fixture. Provato anche il fallimento atomico della migrazione in presenza di duplicati preesistenti.

**20 controlli con PostgreSQL 16 e connessioni reali:** due richieste in attesa contemporaneamente sullo stesso lock, un solo vincitore manuale, prime due libere distinte per assegnazioni automatiche, cambi concorrenti senza perdita dell'avatar del perdente, ultimo posto senza duplicati e storico invariato. Container temporaneo da immagine già presente, nessuna rete/porta/volume o accesso agli stack personali; rimosso dopo le prove. Non sono prove GoTrue/PostgREST. Prima ripetizione rinviata per un errore temporaneo del servizio di revisione delle autorizzazioni; successivamente eseguita e superata.

**39 controlli browser Edge** sul build Next isolato con façade Auth/RPC di fixture: UI/API reali, registrazione manuale e automatica, profilo aggiornato solo dopo conferma, conflitto e refresh disponibilità, occupati disabilitati, esaurimento/errore/retry, refresh e nuovo login simulato, richieste manipolate e anonime, 390/1280 px senza overflow, immagini caricate, target touch, radio da tastiera, Escape/ripristino focus e azioni del dialogo sempre visibili. Screenshot ispezionati in `.local/avatar-work/`. Le prime prove hanno corretto la configurazione localhost/Origin del test e l'attesa del caricamento differito; non indicano un nuovo difetto Auth applicativo. I test jsdom dei 50 elementi MUI richiedevano più dei 5 secondi iniziali sul sistema condiviso: limite circoscritto a 15 secondi, suite finale superata.

**Database online autorizzato:** l'utente ha richiesto il push per provare online e approvato esplicitamente l'applicazione della migrazione. Preflight aggiornato: un profilo, zero duplicati, nessun catalogo già installato. Applicata `20261203114528_exclusive_avatars` tramite transazione con lock, conteggi e impronte sulle **24 tabelle preesistenti**, includendo Auth, profilo, simulazioni e storico; l'impronta del profilo confronta tutte le colonne originali, escludendo soltanto la nuova colonna generata. Tutti i valori invariati; nessuna fixture o sessione reale creata/acquisita. Catalogo di 50, zero duplicati, RLS/grant e accesso anonimo verificati. Ufficiale inattiva, iscrizioni chiuse e non bloccate come prima. Bundle e guardie provati prima su PGlite isolato. Advisor senza ERROR: nuova tabella intenzionalmente senza policy/grant client; nuova RPC autenticata con guard; avvisi GraphQL/password già noti invariati.

**Push e rilascio conclusi:** commit `879e541183540606c74d7d3bf264fe0f9a16e57b` su `origin/codex/b01-b02`; 121 file includono i 50 asset già forniti e il codice B07 precedentemente pubblicato ma non committato. Confrontati i sorgenti preesistenti con lo snapshot pubblicato e i nuovi sorgenti/asset con il build verificato: nessuna differenza estranea. Nessun merge, force push o aggiornamento di `main`. Vercel Production `dpl_2XFfLmDUHL6PtxK7NQ76aCRhWLko` READY, meta Git sullo stesso SHA e dominio **https://fanta-claus.vercel.app** assegnato, senza errori di alias. Build cloud riuscita. **112 controlli online superati:** home, login, profilo anonimo reindirizzato, API personali/nuova disponibilità negate agli anonimi, ufficiale inattiva/iscrizioni chiuse, tutti i 50 PNG HTTP 200 con SHA256 identico agli originali, browser 390/1280 px senza overflow/errori runtime e focus email. Nessuna email, sessione reale acquisita o mutazione di account/gioco durante le prove pubbliche. Profilo reale e assegnazione precedente ancora invariati dopo il collaudo.

**Limite operativo:** il cambio avatar con vere sessioni HTTPS A/B resta da provare dall'utente. Le prove browser con fixture e quelle SQL concorrenti sono evidenze separate. L'ufficiale non è stata attivata e le iscrizioni non sono state aperte per collaudare la registrazione pubblica.

## Simulazione con account reale e navigazione persistente — 3 dicembre 2026

**Richiesta e comportamento:** l'utente ha approvato il proprio account + 29 fittizi con risultato nel Profilo e richiesto di poter tornare alla gestione dopo aver lasciato la pagina. Aggiunti consenso di partecipazione alla creazione (inizialmente selezionato), membership persistita separata dall'ufficiale, schede personali, link di ritorno e voce Simulazioni nel menu admin. Il client non sceglie l'utente partecipante: nuova RPC parametrizzata soltanto dal nome e identità da sessione verificata. Le simulazioni senza account reale restano disponibili. Nessuna iscrizione retroattiva a sorteggi già eseguiti.

**File applicativi:** route creazione simulazioni; nuova route personale `/api/profile/simulations/[id]/secret-santa`; contratti simulazioni; SimulationList/SimulationEditor; pagina/compilazione del Profilo; MainNavbar. Nuova migrazione sorgente `20261203093246_simulation_accounts.sql`. Test aggiornati di route/UI e nuovi `simulation-accounts-routes.test.ts`, `simulation-accounts-ui.test.tsx`, `simulation-accounts-db.sql`. Nessuna dipendenza aggiunta o modifica ai segreti; lavoro preesistente conservato sul branch `codex/b01-b02`, senza commit/push.

**Database online:** inventario aggiornato di colonne, FK, ACL/RLS e definizioni reali acquisito prima della modifica. Migrazione `20261203094205_simulation_accounts` applicata insieme ai test funzionali in un'unica transazione con lock, conteggi e impronte sulle 23 tabelle preesistenti, inclusi Auth, profilo reale, storico e simulazione già sorteggiata. Nuova tabella senza accesso diretto, RLS forzata. Tutte le fixture di verifica (tre partite e un utente verificato B senza sessioni/password/email) annullate in sotto-transazione; controllata l'assenza dopo il rollback e l'identità delle impronte prima del commit. Ripetute successivamente le regressioni SQL includendo cancellazione selettiva e mancata riapertura di roster sorteggiato, sempre senza fixture persistenti.

Verificati sul DB online: creatore incluso una volta, 29 fittizi/30 totali, rifiuto della seconda generazione e revisione scaduta, stesso motore di sorteggio con destinatari unici e zero autoassegnazioni, retry del comando senza secondo sorteggio, nessun destinatario prima dello sblocco/clic, risultato personale persistito e invariato su lettura/retry, anteprima admin negata per un partecipante reale, utente B escluso da elenco/risultato/rivelazione altrui e dalla creazione admin, anonimo respinto, nessun grant diretto, cancellazione della sola membership senza cancellare il profilo/Auth. Non sono state acquisite sessioni degli account reali.

**Verifiche applicative/UI:** lint, TypeScript e **259 test / 13 file** superati. **14 controlli di layout/focus** con Edge sui componenti renderizzati con MUI reale e fixture dichiarate, desktop 1280 px e mobile 390 px: link di andata/ritorno, generazione 29, assenza di overflow, focus tastiera; screenshot ispezionati in `.local/simulation-accounts-release/ui/`. Queste immagini sono verifiche di componenti con fixture, non una sessione autenticata sul sito pubblico. Nessun redesign o nuova dipendenza. Checklist React applicata: richieste indipendenti in parallelo, contratti validati, stato derivato, chiavi stabili, menu con una sola voce corrente, controlli con etichette e blocco durante persistenza.

**Rilascio e prova operativa:** Vercel Production `dpl_AZtsZpGmpRCHp6ukjed8es1Ei49A` READY e assegnato al dominio, 146 file dal working tree autorizzato, snapshot/manifest in `.local/simulation-accounts-release/`. Build Vercel e **40 controlli HTTP/browser online** superati sulla versione finale, incluse le nuove API personali negate all'anonimo; zero email reali, errori runtime o asset mancanti. `git diff --check` superato con esclusioni globali sostituite soltanto per il comando da un file vuoto temporaneo, poiché il percorso globale non è leggibile nel sandbox; nessuna modifica alla configurazione Git. Preparata tramite funzioni applicative in sessione SQL privilegiata la sola nuova prova **Prova Secret Santa — io + 29** (`0b4fdf1b-4136-4679-84be-e37cb52bb265`), usando l'unico admin reale esistente. Confermati un account reale e 29 fittizi; iscrizioni aperte a scadenza breve, nessun sorteggio o sblocco eseguito dall'agente. La prova precedente e l'ufficiale restano invariate. Prossimo passo: collaudo manuale dell'utente con il proprio accesso HTTPS e rivelazione dal Profilo.

**Limiti:** verifica SQL A/B/admin/anonimo con fixture annullate, non sessioni HTTPS A/B reali; verifica visuale dei nuovi componenti con fixture. Il ciclo autenticato completo dell'utente sul sito rimane la prova manuale richiesta. Advisor senza ERROR: nuova tabella intenzionalmente senza policy/grant client; 25 RPC autenticate con controlli, una lettura pubblica; tre warning GraphQL e protezione password compromesse già esistenti. Conservare schema/membership dopo qualsiasi sorteggio reale di simulazione; non applicare rollback distruttivi o ripristinare il vecchio adattatore roster. Cronologia cloud consolidata diversa dai file locali: nessun `db push` automatico.

## B07 pubblicato su Vercel e Supabase online — 3 dicembre 2026

L'utente ha ribadito la destinazione online delle prove e autorizzato quanto necessario al rilascio. Il precedente ripristino locale sotto risolveva il runtime locale ma non soddisfaceva tale destinazione. Verificati tramite plugin i progetti esistenti Supabase `fanta-claus` (`oxmvhxoozkfqrkvxgtyp`) e Vercel `fanta-claus` (`prj_fe2BS9SXxnIqJICfg1z2ATEBy200`, team `team_8QQfELyE2wtfefROBEgbhZtp`). Prima del rilascio: bootstrap consolidato già presente; un account Auth confermato, un profilo, un admin, nessuna simulazione/assegnazione; ufficiale inattiva e iscrizioni chiuse. Acquisiti catalogo reale, FK, colonne, ACL/policy ed estensioni; pgcrypto installato e pg_cron disponibile/precaricato.

**Database:** applicato il bundle `20261203090346_secret_santa_and_scheduler_b07`, ottenuto dalle due sorgenti versionate senza rieseguire il bootstrap. Una transazione con lock, conteggi e impronte di tutte le righe delle 18 tabelle preesistenti prima/dopo; commit ammesso soltanto con identità delle impronte. Nessuna esportazione di dati personali. Verificate quattro nuove tabelle con RLS forzata e zero grant client, sei RPC nuove, nessun EXECUTE anonimo oltre alla lettura pubblica intenzionale `edition_status`. Prove SQL con `SET LOCAL ROLE`/claim e rollback: letture nuovo modulo con admin esistente riuscite; identità inesistente e anonimo respinti. Queste prove del DB non sostituiscono sessioni HTTPS reali A/B/admin. Job `fanta-claus-secret-santa` ogni minuto, run reali `succeeded`, zero programmazioni/assegnazioni. Ufficiale e dati preesistenti invariati.

**Pubblicazione:** deployment Production `dpl_A4UUk24XPvTUcVZoM2C31A4sBZyq` READY e assegnato a **https://fanta-claus.vercel.app**. Verificati senza mostrarne i valori gli env server Production `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` e `APP_ORIGIN`: progetto online corretto e origin HTTPS del dominio. Inviati 145 file applicativi dal working tree autorizzato; nessun `.env`, credenziale, fixture o migrazione nella build. Nessun commit/push. Snapshot completo, manifest SHA e SQL effettivo in `.local/online-release/`. Primo tentativo API senza tutti i file fallito con `missing_files`, senza creare deployment; corretto il caricamento ed eseguito il rilascio. Build npm/Next su Node 24 superata su Vercel; nessuna installazione locale o modifica dipendenze.

**Verifiche:** lint, TypeScript e **242 test / 11 file** superati; build Production su Vercel completata. **38 controlli HTTP/browser Edge sul sito pubblico** superati: home/logo, navigazione al login, email/invio abilitati, iscrizione chiusa distinta dal login, ricaricamento stabile, focus/invio da tastiera, desktop/mobile 390 px, nessun overflow, menu apribile/chiudibile con Escape, errore 503 e retry intercettati, contratto del form, pagine protette e API nuove negate all'anonimo, ID manipolati, login con payload invalido e Origin esterno respinti, conferma senza token. Zero errori runtime, richieste fallite o asset mancanti. Gli invii validi del form sono stati intercettati: nessuna email reale, creazione account, simulazione o altra mutazione di gioco durante il collaudo. Screenshot ispezionati e conservati nello snapshot di rilascio; diagnostica read-only Supabase superata.

**Limiti e rilievi:** da provare dall'utente la consegna email reale, la sessione HTTPS e il ciclo B07 nelle simulazioni online; nessuna sessione reale acquisita dall'agente. Advisor senza ERROR: tre avvisi GraphQL sulle letture personali già esistenti; segnalazioni di funzioni `SECURITY DEFINER` pubbliche/autenticate corrispondenti alle API intenzionali (1 anonima, 22 autenticate, con controlli d'identità/ruolo); RLS senza policy su 19 tabelle volutamente senza accesso diretto; protezione password compromesse disabilitata già prima del rilascio. Nessun ampliamento dei privilegi per risolvere i warning. Riferimenti: [GraphQL](https://supabase.com/docs/guides/database/database-linter?lint=0027_pg_graphql_authenticated_table_exposed), [funzioni anonime](https://supabase.com/docs/guides/database/database-linter?lint=0028_anon_security_definer_function_executable), [funzioni autenticate](https://supabase.com/docs/guides/database/database-linter?lint=0029_authenticated_security_definer_function_executable), [password](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection). Le cronologie migrazioni locale/cloud restano consolidate diversamente: nessun `db push` automatico. Recupero applicativo: deployment precedente `dpl_6UCYwuaJBjbneRvkcgMjRsizxdrR` disponibile; conservare schema/dati additivi e non usare il rollback totale locale sul cloud. Backup esterno/ripristino 2025 non certificato. Prossimo blocco: collaudo utente direttamente online.

## Login disabilitato — ripristino runtime e prova browser, 3 dicembre 2026

Riprodotto sul server personale il form fermo su «Caricamento…»: Edge pulito riceveva ripetutamente `reloadPage` con `HMR hash mismatch`, interrompendo l'idratazione e le richieste client. Le sole risposte HTTP 200 non rilevavano il guasto. Rilevati due processi Next del repository sulla porta 3000, uno IPv4 avviato con `next dev` e uno IPv6 con `dev:local`; fermato il primo, il ciclo persisteva sul locale. Non è accertato quale evento abbia prodotto l'incoerenza iniziale.

Arrestato anche il server personale locale, archiviata integralmente la sua cache `.next-local` in `.local/next-local-before-login-recovery` e riavviato il solo Next locale sulla porta 3000 con nuova cache e configurazione loopback in memoria. Nessuna modifica applicativa, migrazione, reset, attivazione, pubblicazione o modifica a `.env.local`; dati personali locali conservati. Il server rimane avviato, log in `.local/personal-next.stdout.log` e `.local/personal-next.stderr.log` (quest'ultimo conserva anche il primo tentativo fallito per porta occupata).

**Verifiche finali superate:** 45 test automatici in `identity-routes`, `identity-ui` e `session`; 22 controlli browser Edge sul vero stack personale. Verificati campi abilitati, ricaricamento stabile, desktop/mobile (390 px), assenza di overflow, focus e invio da tastiera, errore 503 intercettato e retry, Magic Link reale per `admin@example.test` ricevuto esclusivamente in Mailpit, GET di conferma senza consumo, conferma esplicita, profilo e API admin autenticati, logout e successivo 401 anonimo. Zero errori runtime e zero ricaricamenti HMR. Script e screenshot diagnostici in `.local/`, ignorati da Git. `git diff --check` superato; lint, TypeScript e build non ripetuti perché non è stato modificato codice. La verifica riguarda il login locale: Firefox dell'utente, cloud e restante collaudo B07 non sono certificati da questa prova.

## B07 — ripristino dell'identità visiva su correzione dell'utente, 3 dicembre 2026

L'utente ha rifiutato il restyling introdotto durante B07 e chiarito che le funzioni mancanti vanno integrate nei componenti esistenti. L'interpretazione precedente del perimetro grafico era errata; PROJECT_SPEC è corretto esplicitamente, senza presentare il restyling come approvato. Confrontati tema/palette/layout correnti, HEAD e home originale 2025; recuperato lo stesso logo locale, senza generare o sostituire asset.

Ripristinati sfondo rosso sfumato, logo centrale della home, palette MUI originale, font sans e pulsanti arrotondati con gradiente giallo/arancio esistente. Navbar riallineata agli stili precedenti; rimossi slogan, riquadro decorativo della home, titoli Georgia e colori autonomi introdotti. Accesso, profilo, admin, simulazioni e rivelazione riusano tema, `EditionFrame`, MUI e `fantaPalette`; le conferme nei portal condividono lo stile delle CTA. Rivelazione animata e garanzie di persistenza/autorizzazione conservate, CSS alimentato dai token originali e CTA MUI. Nessuna modifica alle regole/API/SQL o ai sorgenti di TeamBuilder/voti/classifica; nessun ripristino di regole, identità o dati hardcoded 2025.

Verifica HTTP sul server personale: **home 200**, logo e stili rosso/oro presenti, slogan/font serif assenti e nessun errore di serializzazione. Lo smoke HTTP ora controlla anche questi elementi nei diversi stati di accesso; resta una verifica del rendering, non un'accettazione visiva. Il collaudo browser continua a essere svolto dall'utente. Nessun browser avviato dall'agente, nessuna modifica a `.env.local`, database, pacchetti o lockfile, nessuna operazione Git remota.

Controlli dopo il ripristino conclusi: **242 test applicativi / 11 file**, **44 controlli HTTP/SSR** sul build isolato con stub loopback, lint, TypeScript, build e `git diff --check` superati. Non ripetuti i test DB perché motore, RPC, API e migrazioni sono invariati rispetto al collaudo reale B07 precedente. Nessuna certificazione responsive/visiva attribuita ai controlli HTTP. Branch `codex/b01-b02`, modifiche non committate; lavoro preesistente conservato.

## B07 — correzione rendering home dopo il collaudo utente, 3 dicembre 2026

L'utente ha rilevato pagina bianca e `GET / 500`: la home Server Component passava `component={Link}` al `Button` client MUI. Riprodotto via HTTP sul server personale, con errore «Functions cannot be passed directly». La build precedente non eseguiva questa route dinamica e il controllo della sola API edizione non verificava il rendering della home: la consegna precedente non copriva questo confine.

Correzione: `LinkButton` client importa internamente Next Link e MUI; dalla home riceve soltanto href, contenuto e proprietà visive. Home e recupero account restano server, nessun cambio a contenuti, autenticazione, API o database. Le altre occorrenze `component={Link}` sono interne a componenti client. Sul server dell'utente la home ora restituisce **HTTP 200**, titolo e link presenti, senza errore di serializzazione. Build isolata superata; `test:smoke` esteso e **40 controlli HTTP/SSR superati** con stub loopback, comprese home anonima con iscrizioni aperte/chiuse, account e admin, più login e profilo. Nessuna prova browser eseguita. La build usa una directory ignorata separata dalla cache dev; aggiunte automatiche di Next al tsconfig rimosse, configurazione originale preservata.

Avvio rilevato: `npm run dev` legge il database remoto e `APP_ORIGIN` locale 3003 da `.env.local`; non è lo stack B07 di collaudo. Per B07 usare `npm run dev:local`, che forza Docker e origin 3000 in memoria. Nessuna modifica env, migrazione, account, email o mutazione cloud. Le prove HTTP con stato fittizio sono isolate e non attestano un nuovo collaudo Supabase.

Controlli conclusivi dopo la correzione: lint, TypeScript, **242 test applicativi / 11 file**, build isolata, **40 controlli HTTP/SSR** e `git diff --check` superati. Test DB non ripetuti: nessun cambiamento SQL o backend. Branch `codex/b01-b02` invariato, lavoro preesistente preservato, nessun commit/push/deployment.

## B07 — consegna locale e verifiche finali, 3 dicembre 2026

Implementazione locale del modulo completo Secret Santa; descrizione tecnica in ARCHITECTURE, requisiti aggiornati in PROJECT_SPEC e collaudo nel runbook. Branch invariato `codex/b01-b02`, HEAD `918afdc`; modifiche precedenti preservate. Nessun commit, push, merge, deployment, migrazione o mutazione cloud. Nessun admin ufficiale aggiunto. Due migrazioni nuove applicate soltanto ai container locali verificati; `.env.local` conservato. Dopo la pausa richiesta, l'utente ha autorizzato la ripresa e la conclusione dell'attività: resta valida la sua scelta di eseguire personalmente i test nel browser.

- **Superati:** lint e TypeScript; suite finale completa **242 test / 11 file**; **236 controlli PostgreSQL/PGlite** con pgcrypto (pg_cron escluso da WASM e verificato sul server reale); build Next isolata su loopback con credenziali inerti, comprese tutte le nuove route. Nessuna modifica SQL dopo la suite reale da 550 controlli. Le ultime quattro regressioni applicative provano errore iniziale senza falsa attesa, risposta GET tardiva dopo comando, conservazione della data in modifica/prefill da persistenza e disabilitazione durante il salvataggio della configurazione simulata. Chiavi React per partita/persona impediscono riuso dello stato tra ambiti diversi.
- **Supabase reale: 550 controlli superati**, catena completa/rollback/riapplicazione su `fanta-claus-test`, conservazione integrale delle sette tabelle 2025 di fixture, RLS forzata e ACL sulle 15 tabelle private. GoTrue/Mailpit/PostgREST con A/B/più admin locali; payload manipolati, isolamento, casi 0/1/2/3/30, 30 destinatari distinti senza autoassegnazioni, errore inserimento con rollback, retry idempotente, draw/draw, cancel/unlock e manuale/scheduler concorrenti, sblocco e prima rivelazione persistita, eliminazioni selettive. Installazione e **tick effettivo pg_cron** verificati dal job e dai suoi run; recupero scadenze arretrate e nessun doppio sorteggio. Nessun destinatario estraneo nelle proiezioni personali.
- **Browser E2E non concluso:** primo tentativo fermato da un selettore button per un link; ispezione visiva ha rilevato anche chiavi React duplicate e sezioni ripetute, corrette. Secondo tentativo arrivato a generazione 30 e programmazione persistita, fermato dalla scomparsa del feedback durante un ricaricamento: sincronizzazione e attesa di persistenza corrette. Nessun ciclo browser completo dichiarato superato. Lo script E2E è aggiornato ma non rilanciato dopo la richiesta dell'utente; mobile, tastiera, animazione e nuovo login restano da accettare personalmente. I test componenti verificano persistenza prima dell'animazione, skip, reduced motion e cleanup, senza sostituire la QA browser.
- **Audit npm:** runtime `--omit=dev` 0 vulnerabilità. Audit completo: **1 critical dev**, `cross-spawn@7.0.6`, già segnalata nella preparazione del 2 dicembre; nessun percorso identificato nelle route web. Nessun pacchetto/npm lock aggiornato o fix automatico. Primo tentativo audit limitato dalla rete, ripetizione autorizzata completata. [Advisory primario](https://github.com/advisories/GHSA-ghv9-86vm-4v8m).
- **Predisposizione personale:** `fanta-claus-local` migrato e fixture rinnovata per 7 giorni, ufficiale locale inattiva; admin Mailpit `admin@example.test` già pronto. Nessuna simulazione B07 personale creata dall'agente. Alla consegna `npm run dev:local` è avviato: app localhost:3000 e Mailpit 127.0.0.1:54324 rispondono HTTP 200; API edizione conferma 2026 inattiva, iscrizioni locali aperte e `localRehearsal: true`. Il server cloud preesistente 3003 non fa parte del collaudo B07 ed è preservato.

Residui: collaudo manuale richiesto dall'utente, consegna SMTP pubblica e verifica futura delle migrazioni/job sul cloud, backup/recupero esterno 2025 e limiti cloud precedenti. Programmazione al primo minuto utile e recupero dopo indisponibilità; nessuna garanzia al secondo o durante sospensione del progetto. B08/B09 non implementati; nessuna nuova regola straordinaria D09. La funzionalità è implementata e testata nel perimetro automatico locale, non dichiarata attivata o certificata per l'ufficiale.

Cronologia della pausa: una ripetizione di Vitest era stata interrotta su richiesta di arresto e i due stack dell'agente fermati conservando i dati. Alla ripresa sono stati completati i controlli finali sopra, aggiunte e superate quattro regressioni UI e riavviato soltanto l'ambiente personale per il collaudo dell'utente; nessuna nuova prova browser. `git diff --check` superato. Lo stack test resta arrestato; server cloud preesistente e altri container non modificati.

## Pubblicazione Vercel completata — 2 dicembre 2026

Su richiesta esplicita, `main` aggiornato da `0b21649` a `918afdc` tramite fast-forward, senza nuovi commit o force push; main locale/remoto e branch `codex/b01-b02` allineati. Progetto Vercel `fanta-claus`, team `Luca's projects`, Next.js/Node 24. Configurate esclusivamente in Production `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` e `APP_ORIGIN`: URL/chiave riletti e confrontati con `.env.local`, origin HTTPS verificato; nessun valore esposto, file locale preservato. Le variabili legacy preesistenti non sono state modificate.

Deployment Git `dpl_6UCYwuaJBjbneRvkcgMjRsizxdrR` **READY**, commit `918afdc`, branch `main`, target Production, alias pubblico assegnato senza errori. Build remota superata. **34 controlli HTTP/Edge superati** sul dominio reale: home 2026, contratto edizione, no-store, sessione anonima, quattro letture personali/admin HTTP 401, profilo al login, callback senza codice HTTP 303 verso origin HTTPS, conferma senza token sicura, form login idratato, registrazione disabilitata e mobile 390 px senza overflow. Zero errori browser, richieste fallite o asset mancanti. Invio del form intercettato localmente: nessuna email o mutazione DB. Diagnostica Supabase in sola lettura superata prima della release; API pubblica conferma dopo le prove **ufficiale inattiva, iscrizioni chiuse, nessuna fixture locale**.

Nessuna migrazione o attivazione eseguita. Suite locali già superate sul commit come registrato sotto, non ripetute per modifiche alla sola configurazione hosting. Consegna/conferma Magic Link reale, profilo/primo admin, SMTP e matrice cloud A/B/admin restano da verificare. Le sezioni seguenti descrivono gli snapshot precedenti alla pubblicazione.

## Preparazione pubblicazione Vercel — 2 dicembre 2026

L'utente ha richiesto il push delle modifiche per continuare il collaudo direttamente sul dominio Vercel. Ricognizione Git: `origin/main` è ancora `0b21649` (2025), `origin/codex/b01-b02` e HEAD sono `7939304` (fondazione 2026); fetch eseguito, main è antenato di HEAD. Le modifiche B06/cloud nel working tree sono coerenti con il perimetro richiesto. Piano: commit sul branch attuale e aggiornamento fast-forward di main, senza force push, dopo verifica degli env Production. Collegamento Vercel richiesto dall'utente ma non ancora disponibile; nessun deployment nuovo verificato a questo punto.

Verifiche rieseguite sul contenuto da pubblicare: lint, TypeScript, **203/203 test Vitest**, **236 controlli PostgreSQL/PGlite** e build Next di produzione superati. Il test di transizione precedentemente instabile è passato nella suite completa con un worker, senza cambiare test o comportamento. Build su snapshot `.local/deploy-review` senza file env, con credenziali inerti, senza interferire con il server personale o accedere al database online. Scansione limitata dei 49 file modificati/nuovi: nessun pattern di chiavi Supabase, JWT, chiavi private, password DB in URL o hash email reale; non equivale a una scansione completa della storia Git.

Audit dipendenze: runtime (`--omit=dev`) **0 vulnerabilità**; audit completo segnala `cross-spawn@7.0.6`, dipendenza dev di ESLint, vulnerabile su Windows quando argomenti non fidati sono passati a batch. Nell'ESLint installato è usato per il comando CLI di ispezione configurazione; nessun percorso identificato dalle route web. Aggiornamento dipendenze non incluso né `audit fix` eseguito. [Advisory primario, correzione 7.1.0](https://github.com/advisories/GHSA-ghv9-86vm-4v8m). La gravità del pacchetto è distinta dalla raggiungibilità nel servizio pubblicato.

Diagnosi email: GET locali mostrano la nuova home 2026; il dominio Vercel serve ancora «Entra con il tuo codice» della versione 2025. La callback locale senza codice restituisce 303 verso localhost:3003/login: APP_ORIGIN è corretto anche nel processo Next effettivo. Il link ricevuto dall'utente punta invece alla radice Vercel. SQL conferma email/profilo/ruolo/sessione non completati; nessun token ricevuto è stato consumato o riportato nei file. La proposta di spostare temporaneamente Site URL sul locale è superata dalla richiesta di pubblicare: mantenere dominio HTTPS, verificare template/callback dopo la release, quindi richiedere un link nuovo e completare account/admin. Nessuna attivazione ufficiale autorizzata dalla pubblicazione.

## Diagnostica form accesso — 2 dicembre 2026

Segnalazione: Firefox su `localhost:3003/login` mostra permanentemente «Caricamento…», input disabilitati e navbar assente. Ricostruito il flusso pagina → `MagicLinkForm` → `useHydrated`: l'avviso sulle nuove iscrizioni chiuse consente il login esistente; il blocco visibile precede l'esecuzione React nel browser.

Verificato il server effettivo con Playwright/Edge già installato, sessione anonima: pagina HTTP 200, campo Email abilitato, pulsante «Invia link di accesso», zero errori runtime/richieste fallite/risposte asset HTTP >=400. Seconda prova con invio intercettato nel browser: una richiesta e successo UI, nessuna email inviata né scrittura Supabase. Registrazione nuova correttamente disabilitata. Con JavaScript disattivato si riproducono esattamente loader, campi disabilitati e navbar assente. Queste prove indicano React non avviato nel browser segnalato; non identificano ancora la specifica causa Firefox (configurazione/estensioni/cache restano ipotesi). Firefox Playwright assente, nessuna installazione o modifica alle impostazioni dell'utente. Richiesti ricaricamento completo e confronto in Edge. Nessuna modifica applicativa; aggiornati soltanto audit e istruzioni di diagnosi nel runbook.

Esito utente successivo: «Ora funziona in Firefox» dopo la richiesta di ricaricamento completo. Blocco del modulo risolto senza cambiare codice, database o configurazione del browser. La causa iniziale specifica non è accertata; conferma email e salvataggio del profilo rimangono il passo successivo.

## Collegamento Supabase online e configurazione Vercel — 30 novembre 2026


Ambito: collegamento al progetto cloud indicato dall'utente, inventario reale, bootstrap 2026 autorizzato e verifiche preliminari; istruzioni per Vercel. Modifiche B06 preesistenti conservate sul branch `codex/b01-b02`. Nessuna nuova dipendenza, rigenerazione lockfile, modifica applicativa dei flussi di gioco o cambiamento di regole. Chiave pubblica in `.env.local` ignorato da Git, mai riportata nei log/documenti. `npm run dev` usa gli env cloud; `dev:local` forza Docker. L'utente ha scelto di conservare il 2025 in Supabase e rinviarne l'integrazione nella nuova app.

| Verifica | Esito / limite |
| --- | --- |
| Rete e chiave | HTTPS raggiungibile; richiesta senza credenziali HTTP 401, impostazioni Auth con chiave pubblica HTTP 200. Provider email e conferma email abilitati. Nessuna email o sessione creata. |
| API 2026 online | Errore iniziale `PGRST106` dovuto all'assenza del modello. Dopo bootstrap ed esposizione `fc_api` salvata dall'utente: `npm run check:supabase` superato, edizione 2026 inattiva/iscrizioni chiuse, `my_account` e `list_simulations` negati all'anonimo. Non certifica SMTP o sessioni di utenti reali. |
| Catalogo e rehearsal | Inventario reale: sette tabelle legacy, 30 colonne, 18 vincoli, 11 indici; nessuna funzione/view/policy/trigger applicativa preesistente, otto event trigger della piattaforma. Proprietario postgres BYPASSRLS/non superuser. DDL ricostruito in PGlite con dati fittizi; 15 controlli mirati superati dopo le quattro migrazioni. Bundle atomico e rollback su errore provati separatamente. |
| Migrazione remota | Applicata via `apply_migration` dopo esplicita approvazione del piano: versione `20261130164413`, nome `bootstrap_2026_identity_editions_simulations`. Unica transazione con lock legacy e guard sulle impronte integrali; quattro sorgenti locali conservati. Una ufficiale inattiva, zero simulazioni/fixture locali. La cronologia consolidata va riallineata prima di futuri push CLI. |
| Conservazione 2025 | Conteggi/impronte di tutte le colonne invariati prima/durante/dopo: players 32, teams 31, categorie 19, gifts 32, assignments 0, voti 65, impostazioni 3. Nessuna riga esportata o cancellata. RLS forzata e grant applicativi revocati intenzionalmente. Nessun backup esterno o prova di ripristino dello storico certificati; la conservazione in posto non li sostituisce. |
| Permessi e advisor | Verificati catalogo ACL, RLS privata forzata, nessun PUBLIC EXECUTE, edizione leggibile dall'anonimo, funzioni personali/admin negate e assegnazioni senza grant client. Eliminati sette rilievi critici RLS legacy. Restano tre avvisi GraphQL sulle SELECT personali di profiles/participations/edition_admins: policy di titolarità presenti, prove cloud A/B/admin ancora necessarie. |
| App locale contro cloud | Copia isolata di produzione sulla porta temporanea 3026: home/login/API edizione 200, profilo anonimo 307 al login, API simulazioni anonima 401; processo arrestato. Verificato poi il vero server personale già attivo su `http://localhost:3003`: home e API edizione 200. Porte 3000/3001 occupate da altri progetti; tentativo separato su 3002 terminato per lock Next. `.env.local` allineato a 3003, processo esistente preservato. |
| Primo admin / Auth | Utente ha confermato callback 3003/Vercel e due template nel Dashboard. Una richiesta reale `signInWithOtp` accettata, con ritorno su localhost:3003/auth/confirm; verificati un account Auth non confermato e autorizzazione monouso consumata. Profilo e ruolo assenti; conferma/consegna in attesa del proprietario della casella. Nessun token/link/sessione acquisito o salvato. Impostazioni remote dichiarate dall'utente, non lette tramite plugin; SMTP pubblico non certificato. |
| Vercel | Dominio comunicato dall'utente, home HTTPS HTTP 200; questo non certifica codice, env o release distribuita. Documentati env Production e callback esatti. Nessun accesso al progetto hosting o deployment. |
| Lint / TypeScript / build | Lint e `tsc --noEmit --incremental false` superati. Build Next di produzione superata su snapshot in `.local/cloud-build-review`, con env inerti e nessun env cloud copiato, senza interferire con cache/dev o file del working tree. |
| Test | 13 nuovi casi diagnostici superati nelle suite: sole GET, chiave mancante/privilegiata/placeholder, schema/RPC mancanti, contratto edizione, email non confermata, letture anonime inattese, fixture locale sul cloud, omissione chiavi/payload/errori grezzi. Suite completa: **202 superati / 203**, un fallimento in `profile-transition.test.tsx` sul callback della fixture del profilo storico. Stesso esito anche con un solo worker; il test isolato passa. Instabilità non corretta fuori ambito, suite complessiva non dichiarata superata. |
| PostgreSQL/PGlite | `npm run test:db` rieseguito: **236 controlli superati**. Prove isolate aggiuntive del bootstrap reale sopra distinte dai test Auth/Data API del cloud. |
| Git | `git diff --check` superato; `.env.local` confermato ignorato. Manifest dipendenze ancora coerente con il lockfile; nessun audit/aggiornamento dipendenze richiesto da questo intervento. Avviso preesistente sull'ignore globale non modificato. Nessun commit/push/merge/deployment. |

Nuovi artefatti: diagnostica `scripts/check-supabase.mjs`, relativi test e query read-only `supabase/inspect/cloud-readiness.sql`. Aggiornati esempio env, script npm, README e sezioni pertinenti di specifiche/architettura/runbook/roadmap. Catalogo sanificato, SQL bootstrap e manifest SHA256 in `.local/cloud-preflight`, ignorati da Git. Le suite Docker con reset/fixture non sono state eseguite contro il cloud; nessuna simulazione creata/eliminata o edizione attivata.

Limiti/residui: recupero esterno 2025 non certificato; conferma email e profilo del primo account, attribuzione ruolo admin, SMTP pubblico, simulazioni dal pannello, matrice cloud A/B/admin, revisione dei tre avvisi GraphQL ed env Vercel. [Riferimento degli avvisi GraphQL](https://supabase.com/docs/guides/database/database-linter?lint=0027_pg_graphql_authenticated_table_exposed). Richiesta di prove sul progetto esistente distinta dal collaudo isolato. Secret Santa, squadre, voti e classifica 2026 rimangono B07–B09. Procedura e cronologia nel [runbook](IDENTITY_EDITION_RUNBOOK.md#supabase-online-e-vercel--30-novembre-2026). Le sezioni datate sotto sono snapshot locali precedenti.

## B06 — collaudo reale e simulazioni, 20 novembre 2026

Questa sezione prevale sugli snapshot sottostanti. **B06 iniziale implementato e verificato localmente**, con app effettivamente utilizzabile nel browser e stack Supabase reale. Base `7939304`, branch `codex/b01-b02`, inizialmente pulito. Nessun commit, push, merge, deployment, collegamento o scrittura a produzione. La migrazione del database reale 2025 non è certificata da queste prove.

| Ambito | Evidenze conclusive | Limite |
| --- | --- | --- |
| Runtime locale | Docker Desktop avviato; Supabase CLI npm 3.2.0; PostgreSQL 17.12, GoTrue 2.198.0, PostgREST 16.5, Mailpit 1.31.3. App personale su 3000, stack test separato su API 55321 / app 3100. | Nessun ambiente cloud/Vercel o SMTP pubblico predisposto. |
| Migrazioni e legacy | Quattro migrazioni applicate realmente. `test:local` ricostruisce da zero, esegue rollback locale e riapplica la catena sopra sette tabelle rappresentative; digest integrali invariati dopo quarantena ripetuta e prove Auth/simulazioni. | Fixture derivate dai CSV, non schema/dati completi del 2025. Nessuna attestazione sul DB reale o sul suo recupero. |
| Grant/RLS/definer | Undici tabelle private con RLS forzata; zero DML client per anon/authenticated/service role; grant legacy completamente revocati; default futuri chiusi; nessun PUBLIC EXECUTE. Proprietari definer BYPASSRLS e search_path vuoto verificati nel catalogo reale. SELECT personale provata con UUID Auth reali e ruolo authenticated. | Proprietari, view/RPC/event trigger e schemi esposti del servizio di produzione restano da inventariare. |
| Auth e autorizzazioni | **161 controlli** GoTrue/Mailpit/PostgREST/SQL: creazione/verify/link riusato/scaduto, A/B/più admin, membership distinta, chiusura/accesso esistenti, refresh/logout, metadata auto-promozione, RPC/ID manipolati, revoca ruolo e letture protette. Rifiuti con controlli dello stato persistito. | Consegna esterna, provider SMTP, recupero email D01 e configurazioni hosting non provati. JWT copiati restano validi sino alla scadenza e alla tolleranza del gateway. |
| Simulazioni | Più partite, nomi, configurazioni, personaggi fittizi, tempo congelato, persistenza, confine esatto della scadenza, isolamento da altre partite/edizioni e cancellazione selettiva. Due connessioni RPC concorrenti sulla stessa revisione: un successo, un 409, un solo partecipante persistito. Fingerprint di ufficiale, profili, identità Auth ed edizioni invariato. JWT firmato artificialmente per un personaggio fittizio respinto. | Nessun sorteggio, squadra, voto o risultato 2026 implementato. Il contenitore delle assegnazioni va esteso al roster fittizio in B07. |
| Secret Santa | Nessun endpoint/grant introdotto sulle assegnazioni. Accesso diretto negato anche agli admin, via Data API e SQL con ruolo client. | La riservatezza delle future operazioni B07 richiederà test specifici dei relativi payload e transazioni. |
| Browser reale | **43 controlli E2E Playwright/Edge** con Next e Supabase reali: richiesta email dal form, Mailpit, conferma, profilo/avatar, due utenti, admin, simulazioni, refresh, cancellazione, chiusura, logout e nuovo login. JWT realmente scaduto respinto dopo la tolleranza di PostgREST, sessione SSR rinnovata. Nessun errore runtime/idratazione nel percorso conclusivo. Controllo 390 px senza overflow e screenshot ispezionati. | Nessuna certificazione completa di accessibilità, dispositivi fisici, browser diversi o hosting HTTPS. |
| Regressioni e tooling | **190 test Vitest / 8 file**, **236 controlli PostgreSQL/PGlite**, **29 controlli HTTP/SSR con stub**, lint, TypeScript, build isolata e audit npm (**0 vulnerabilità**) superati. Le suite B01–B05 sono conservate. | Stub e PGlite rimangono evidenze distinte dalle integrazioni reali. Tre binding opzionali extraneous preesistenti, nessun peer invalido. |

### Correzioni emerse durante il collaudo

- Compatibilità CLI v3 verificata sulla versione installata: il vecchio `--local` non è più ammesso. Wrapper con default locale in workdir dedicato, senza env/link remoto; reset limitato al progetto test dal nome/label verificati. Cache e sorgenti E2E separati dal server personale per evitare interferenze di HMR/`next-env`.
- GoTrue restituisce HTTP 500 con codice numerico 500 quando il trigger vieta una nuova registrazione. Asserzione allineata alla risposta reale, mantenendo la verifica di **zero account creati**. L'API Next anticipa il rifiuto con 403.
- PostgreSQL `40001` viene tradotto da PostgREST in 500: il conflitto applicativo usa ora `PT409`, lasciando il rifiuto atomico. Test positivo/negativo e concorrenza ripetuti sullo stack reale.
- I test browser hanno rilevato input/click prima dell'idratazione. I form Auth/profilo/simulazioni sono disabilitati fino all'attivazione React. Stato di creazione ripristinato anche dopo successo e ritorno all'elenco; aggiunte regressioni UI per successo/errore.
- Selettori E2E adeguati agli asterischi MUI e alla navigazione completata; attese proporzionate alla compilazione a freddo. Gli screenshot Playwright non nascondono più il cursore mediante uno stile temporaneo durante l'idratazione. Nessun filtro sopprime errori React reali.
- Il rifiuto di un JWT scaduto è provato oltre i **30 secondi di tolleranza** documentati da PostgREST, non immediatamente dopo `exp`; il refresh SSR è verificato con cookie realmente ruotati.
- Un test storico osservava il callback del builder prima dell'effetto React che lo installa: ora attende la stessa condizione prima di avanzare il tempo simulato. Asserzioni di transizione, risposte obsolete e persistenza conservate.
- Next dev aggiungeva automaticamente un blocco ad AGENTS.md: disabilitato con `agentRules:false` e ripristinato il contenuto originale. Nessuna istruzione dell'utente modificata.

I tentativi falliti e i timeout intermedi non sono conteggiati come controlli superati. Le verifiche conclusive sono quelle della tabella. Le sole nuove dipendenze dirette sono CLI/Playwright di sviluppo; `jose` deduplicato a 6.2.18 compatibile. Nessun `audit fix` o aggiornamento globale eseguito.

### Stato operativo e residui

Guida immediata in [IDENTITY_EDITION_RUNBOOK.md](IDENTITY_EDITION_RUNBOOK.md) e [README](../README.md). `dev:local` avvia senza reset; `local:prepare` crea l'admin locale reale e apre una fixture a scadenza mantenendo inattiva l'ufficiale. Nessun token/password nelle sorgenti, screenshot o trace; file runtime sotto `.local` ignorati. Il collaudo personale è stato ricontrollato via HTTP (200, un admin partecipante, zero edizioni attivate) e con un ulteriore browser reale su **localhost:3000**: richiesta Magic Link dall'app, Mailpit, conferma, profilo, navigazione admin/simulazioni e logout con successivo 401. Al termine app/stack personali restano avviati; il solo stack test è arrestato con volumi conservati.

Controllo Git conclusivo: branch invariato, 25 file modificati e 21 nuovi; `git diff --check` superato. Verificati anche newline/whitespace dei file nuovi, collegamenti Markdown locali e pattern limitati di segreti sui 46 file interessati: zero rilievi. Nessuna scansione completa della storia Git o attestazione universale sui segreti. AGENTS.md non compare nel diff. L'avviso preesistente di lettura dell'ignore globale non impedisce status/diff; nessuna configurazione Git modificata.

Prima della pubblicazione rimangono: catalogo completo e protezioni effettive della produzione, backup/restore e integrità 2025 reali, SMTP pubblico e URL/hosting HTTPS, conferma D03 e decisioni D04–D09 pertinenti. Prossimo blocco applicativo B07; B08/B09 devono integrare i servizi condivisi anche nelle simulazioni. Nessuna attivazione ufficiale è autorizzata da B06.

Fonti primarie verificate per la configurazione: [CLI v3](https://supabase.com/docs/guides/local-development/cli/migrating-to-v3), [config/Mailpit](https://supabase.com/docs/guides/local-development/cli/config), [errori PTxxx](https://docs.postgrest.org/en/stable/references/errors.html), [tolleranza JWT](https://docs.postgrest.org/en/stable/references/auth.html), [Playwright](https://playwright.dev/docs/intro). Versioni e risultati sopra derivano anche dall'esecuzione locale, non soltanto dalla documentazione.

## Aggiornamento B03+B04+B05 — 20 novembre 2026

Prevale sugli snapshot successivi nel file. Nuovo percorso 2026 implementato; **verifica integrale e pubblicazione ancora bloccate dai controlli esterni indicati sotto**. Branch esistente `codex/b01-b02`, lavoro B01+B02 conservato, nessun commit/push/deployment o accesso a produzione. Migrazioni solo su database di test in memoria. Dettagli e procedure nel [runbook](IDENTITY_EDITION_RUNBOOK.md).

| Ambito | Risultato ed evidenza | Limite residuo |
| --- | --- | --- |
| Identità/sessioni (AUD-016/017) | Vecchi codici/cookie non accettati dalle route correnti; Magic Link SSR, getUser server, refresh proxy, logout Supabase, Origin/redirect fissi e no-store. Test handler e HTTP con SDK SSR reale/stub Auth. | GoTrue/email reali non eseguiti; JWT copiati hanno scadenza standard Supabase. SMTP pubblico e hosting da configurare/provare. |
| Grant/RLS (AUD-005/012, Q01/Q02) | Tre migrazioni SQL, otto tabelle private con RLS forzata, grant minimi, RPC controllate, nessuna service role nel percorso 2026. PostgreSQL/PGlite verifica anon/A/B/più admin, negazioni dirette, auto-promozione, profili, Secret Santa negato anche agli admin e default di nuovi oggetti. | Catalogo legacy incompleto; proprietari/grant indiretti, view/RPC/event trigger e nomi dei due schemi esposti non acquisiti. Nessuna Data API remota modificata o certificata. |
| Edizioni/storico (AUD-019, Q03) | App normale solo 2026; vincoli composti, account/membership distinti; nessuna mappatura per nome. Snapshot completo delle sette tabelle fixture identico dopo migrazioni, operazioni, ripristino, rollback e riapplicazione. Endpoint storici 410. | Campione/risultati 2025 approvati e backup/restore Supabase reale mancanti. Nessuna reinterpretazione di santa/receiver, formula, moltiplicatori o assegnazioni. |
| Chiusura/atomicità (AUD-006/011) | Gate di creazione Auth nel DB, join transazionale con row lock e retry, tempo DB, login esistenti separato. Configurazione iniziale inattiva/chiusa; attivazione esplicita distinta dall'apertura. | Concorrenza multi-connessione/multiistanza da provare con Supabase; squadre/voti 2026 non implementati. I lock B02 del legacy non diventano una garanzia distribuita. |
| Profili/admin | Nome/cognome solo alla prima creazione o correzione amministrativa di partecipanti 2026; avatar enum/CHECK. Ruoli per edizione da procedura privilegiata e nessun grant applicativo sulle assegnazioni. Test metadata e payload manipolati. | D03 per-edizione è una scelta tecnica prudente da confermare; recupero/cambio email D01 non implementati. Guard sui campi Auth necessita prova GoTrue reale. |
| Tooling/dipendenze (AUD-007/022) | SSR 0.12.7, Supabase JS 2.119.2 per peer richiesto, PGlite 0.5.17 dev; npm/lock preservati. Audit npm senza fix: 0 vulnerabilità. | Artefatto Vercel/config effettivi non verificati. Nessun servizio a pagamento o SMTP scelto. |

### Evidenze dell'intervento

- **176 test Vitest in 6 file superati**: 145 regressioni B01+B02 conservate sui sorgenti storici, 26 test handler 2026 e 5 test UI 2026. Il test classifica è ora indirizzato alla pagina storica archiviata; non viene rimosso o contato come verifica della classifica 2026 futura. Mock Auth/HTTP dichiarati, rete esterna disabilitata.
- **180 controlli PostgreSQL/PGlite superati**: migrazioni, FK/UNIQUE/CHECK, RLS e ACL reali sul motore PostgreSQL WASM, utenti fixture, più admin/revoca, isolamento, confine temporale, tutti i privilegi diretti (inclusi TRUNCATE/TRIGGER), default privilege, conservazione legacy, copia/ripristino directory e rollback/riapplicazione. Fixture solo per le primitive Auth/gateway; non è una prova GoTrue/PostgREST, né di connessioni concorrenti o dati remoti.
- Lint e TypeScript senza emissione superati; `npm run build:isolated` completata con credenziali inerti/loopback e nessun accesso remoto previsto. Le pagine personali e Auth sono dinamiche. `test:smoke`: **29 controlli HTTP/SSR** sull'app compilata con stub loopback; cookie HttpOnly/Secure/SameSite, persistenza, refresh scaduto, logout, negazioni e nessuna query alle tabelle storiche. Non equivale a consegna email o RLS Data API.
- `npm audit --package-lock-only --ignore-scripts`: **0 vulnerabilità**, senza fix automatici. `npm ls --depth=0` riuscito, peer Supabase soddisfatto; restano i tre binding opzionali extraneous già documentati da B01, non nuove dipendenze fuori lock.
- `npm run test:supabase`: **non eseguito oltre il preflight, exit 1** per CLI/stack assenti. Docker CLI rilevato, daemon non disponibile; client psql/pg_dump e Supabase CLI non presenti. Config locale e suite GoTrue/Mailpit/PostgREST predisposte, nessun collegamento remoto. Consegna email pubblica non testata.
- `git diff --check` superato; verifica conclusiva anche sui nuovi file e link documentali. Nessun commit, reset Git, push, cambio branch o deployment.

Controllo statico dei 55 moduli raggiungibili da pagine/route/layout/proxy: nessun import di archivio 2025, lista statica, JWT legacy o client service role. Un controllo aggiuntivo su tutti i file ha rilevato spazi finali preesistenti in `CategorieRegaliClient.tsx` e `ProfiloClientShell.tsx`: non modificati incidentalmente. Nessun nuovo errore whitespace/link; normalizzata soltanto la copia nuova della home archiviata.

Problemi trovati e corretti durante le verifiche: primo download SSR negato dalla rete sandbox, ripetuto nell'ambito autorizzato; apostrofi JSX; test UI MUI con asterisco `required`; fixture del nuovo endpoint admin inizialmente non allineata al contratto; default `PUBLIC EXECUTE` globale non sottratto dalla sola revoca per schema (aggiunta revoca globale del proprietario); guard password iniziale incompatibile con l'hash temporaneo di Magic Link, corretto dopo lettura del sorgente GoTrue. I tentativi falliti non sono conteggiati come verifiche superate.

### Blocchi ancora necessari prima della pubblicazione

1. Supabase locale reale: migrazioni/versioni/trigger Auth, Magic Link completo via Mailpit, link scaduti/riusati e cross-device, sessioni/refresh/logout e Data API anon/A/B/più admin; concorrenza con chiusura e retry reali. QA browser/mobile/idratazione non svolta.
2. Schema sanificato completo e inventario dei due schemi esposti, grant di tutti i proprietari/ruoli e vecchi oggetti SECURITY DEFINER. Le vulnerabilità legacy dichiarate dall'utente **persistono sulla produzione finché non viene autorizzata e applicata una protezione verificata**.
3. Backup manuale Free e ripristino verificato su copia isolata, manifest integrità di tutte le sette tabelle e riconciliazione 2025 (D02/D05/Q03). La prova PGlite non chiude questo requisito bloccante.
4. SMTP pubblico, URL/template Auth, config Supabase/Vercel distinti dal collaudo, conferma D03 e calendario D06. Nessun deployment o attivazione ufficiale autorizzati in questa sessione. B06–B11 e regole di gioco ancora da realizzare.

## Aggiornamento implementativo B01+B02 — 20 novembre 2026

Questo stato prevale sul registro storico sotto riportato. Branch di lavoro `codex/b01-b02`; nessun accesso a produzione, migrazione, commit, push o deployment. Le posizioni di riga e i comandi dell'audit iniziale restano evidenze della baseline, non del codice modificato.

**Evidenze attuali:** installazione iniziale e finale dal lockfile; lint e TypeScript; build con configurazione inerte; 145 test Vitest con fixture/mocks; 33 controlli HTTP su app compilata e stub PostgREST locale. Audit finale lockfile: **0 vulnerabilità**, contro 18 iniziali (1 critical, 12 high, 4 moderate, 1 low). Nessuna di queste prove certifica PostgreSQL, RLS, grant, trigger o hosting reali.

| ID | Stato attuale | Intervento, evidenza e limite |
| --- | --- | --- |
| AUD-001 | Risolto e verificato nel perimetro applicativo | Guard admin; reset restituisce 410 anche all'admin. Nessuna query distruttiva nel codice. Matrice anon/A/B/admin e smoke HTTP. |
| AUD-002 | Risolto e verificato nel perimetro applicativo | Guard unica da cookie verificato e ruolo DB su tutte le mutazioni; input validati. Rifiuti senza mutazioni nelle fixture. Letture pubbliche necessarie conservate. |
| AUD-003 | Mitigato | Votante esclusivamente dalla sessione; body/query altrui rifiutati, header ignorato; test propri voti e retry. UNIQUE e concorrenza DB non verificati. |
| AUD-004 | Risolto e verificato nel perimetro applicativo | Anteprima esplicita `?preview=1` con guard; awards admin protetti; pubblico con gate comune. Nessun dettaglio nominativo dei votanti nel JSON pubblico, anche dopo pubblicazione. Test payload e HTTP. D07 resta aperta per il 2026. |
| AUD-005 | Mitigato, Q01/Q02 aperte | Eliminato client Supabase browser; team e profilo via server. Le credenziali pubbliche già distribuite e la Data API reale non sono revocate/protette da questo intervento: grant e RLS ancora da verificare. |
| AUD-006 | Mitigato | Fase verificata sul server per team/voti, anche subito prima della scrittura; configurazione assente/invalida sospende le mutazioni. Test prima/esattamente/dopo e pubblicato. Mancano vincoli atomici DB sul tempo di commit. |
| AUD-007 | Risolto nel lockfile verificato | Next 16.4.6, React/DOM 19.2.9, lint allineato e aggiornamenti transitivi mirati compatibili; audit 0, build e test. Artefatto effettivamente pubblicato non verificato né aggiornato. |
| AUD-008 | Aperto | Formula storica conservata su `santa_owner_id`; fixture indipendenti con receiver distinto, malus, capitano e pareggi. Non sostituiscono campioni e risultati 2025 approvati (D05/Q03). |
| AUD-009 | Risolto e verificato con fixture e HTTP | UPDATE dei soli campi presenti; receiver e bonus omessi preservati; null esplicito ammesso. Test modifica categoria/bonus, null e creazione. Nessuna reinterpretazione dei campi. |
| AUD-010 | Risolto per disabilitazione dell'operazione | Rimossi cancellazioni, comando UI e azzeramenti locali incoerenti. Un futuro reset isolato/atomico richiede semantica, DDL e piano di recupero. |
| AUD-011 | Mitigato | Nessun autosave dopo lettura fallita; niente ripristino cache; UI impedisce scritture sovrapposte; versioni team e lock per processo, PATCH gift per campo. Test StrictMode, retry e due richieste concorrenti nel medesimo processo. Nessuna garanzia distribuita tra istanze. |
| AUD-012 | Aperto | Nessun DDL/grant/RLS disponibile; non inventati né migrati. Fixture e stub non sono uno schema Supabase. |
| AUD-013 | Risolto nel perimetro UI/API verificato | Conferma team subordinata a persistenza; gift con stato salvato/errore e rollback; voto aggiornato dopo successo. Test UI positivi/negativi. Restano E2E browser e DB reali. |
| AUD-014 | Risolto nella UI esistente | Opzioni vuote disabilitate: nessuna promessa di cancellazione non implementata. Si può sostituire una scelta. Nuove regole di rimozione rinviate, senza nuovi DELETE speculativi. |
| AUD-015 | Mitigato | Validatori condivisi: oggetti JSON, campi ammessi, tipi, limiti tecnici, numeri finiti, ISO con fuso, riferimenti, team e identità. Payload invalidi testati senza scritture. Vincoli DB ed edizioni restano Q01/B03/B05. |
| AUD-016 | Mitigato | Codice stringa massimo 10 caratteri; limite per codice e globale in memoria, senza fidarsi di header IP. Soglie, ripristino e 429 testati. Limite per processo aggirabile su più istanze; limite globale può penalizzare accessi legittimi sotto attacco. Nessun nuovo archivio sessioni legacy. |
| AUD-017 | Mitigato | Logout comune con cancellazione cookie, stato client da API sessione, sessione rilegge player/ruolo, HS256 esplicito, env validate e server-only. Cookie/token 30 giorni coerenti. Test cookie alterato/scaduto, env e login/logout. Token copiati non revocabili individualmente: migrazione B04 ancora necessaria. |
| AUD-018 | Mitigato | Calcolo unico per classifica/premi, flag e alias comuni; errori di voti/config/dati necessari falliscono esplicitamente. Classifica UI legge un solo risultato e mostra errore distinto. Fault injection e casi numerici indipendenti superati. Letture DB non sono snapshot atomico; completezza sopra limite Data API da verificare. |
| AUD-019 | Aperto | Nessuno scoping annuale inventato; niente reset/migrazioni. Non iniziare il 2026 riusando i conflitti globali prima di B03/B05. |
| AUD-020 | Mitigato | Estratti auth, validatori, settings/fasi, risultati/premi, contratti e VotingPanel; componenti grandi conservati per la parte di presentazione. Nessuna riscrittura del design. |
| AUD-021 | Mitigato | Deadline voti storica unica; clock UI, polling configurazione/pubblicazione, riepilogo ricaricato al lock e dopo ricevute tardive, nessun builder prima della configurazione valida. Date 2026 non scelte. Transizioni reali browser e impostazioni DB concorrenti ancora da collaudare. |
| AUD-022 | Mitigato; tooling verificato | Node/npm dichiarati, script typecheck/test/build isolata e smoke, installazione riproducibile, fixture senza rete esterna. DB isolato reale e CI non predisposti. |
| AUD-023 | Aperto, miglioramento circoscritto | Nomi accessibili per le icone builder toccate. QA tastiera/screen reader/movimento e resto dei controlli rinviati. |
| AUD-024 | Aperto | Eliminati triplo caricamento e calcolo duplicato nella pagina classifica. Mancano misure, paginazione esplicita e verifiche del limite Data API. |
| AUD-025 | Aperto | Rimossi soltanto client browser non più utilizzato e deadline incoerente, durante i fix pertinenti. Nessuna pulizia generale o modifica del README template. |
| AUD-026 | Aperto | Nessun restyling o certificazione MUI/SSR/contrasto. |
| AUD-027 | Aperto | Asset preservati; nessuna misura o ottimizzazione richiesta dal blocco strutturale. |

### Verifiche e limiti dell'intervento

- `npm ci --ignore-scripts --no-audit --cache .npm-cache`: installazione dal lock senza script di dipendenze; cache ignorata da Git. Nessun `audit fix`, `--force` o cambio package manager.
- `npm run lint`, `npm run typecheck`, `npm test`, `npm run build:isolated`, `npm run test:smoke`, audit lockfile e `git diff --check`: esiti conclusivi registrati dopo l'ultima esecuzione. Lint, TypeScript e 145 test in 4 file superati; build isolata e 33 controlli HTTP superati. Audit completo e `--omit=dev`: 0 vulnerabilità. `git diff --check` superato.
- `npm ls --depth=0`: exit 0, nessun peer invalido; segnala come extraneous tre binding opzionali già presenti nel lock (`@emnapi/runtime`, `@img/sharp-wasm32`, `@tybys/wasm-util`) dopo `npm ci`. Nessuna dipendenza estranea al lock introdotta.
- La suite usa anonimo, A, B e admin fittizi. Il fake registra operazioni e contenuto delle tabelle, verifica rifiuti senza cambiamenti, errori iniziali, riferimenti, confini, versioni, retry e formula 2025. Rete esterna disabilitata nei test; smoke vincolato a loopback, con credenziali inerti.
- Problemi emersi e corretti: installazione iniziale non avviabile con cache esterna; peer types Node 20 incompatibili con Vitest 5 (allineati a Node 24); opzione esbuild superata in Vitest 5; regole lint React; timeout di un test MUI durante build concorrente (rerun dedicato superato e timeout UI proporzionato); URL NEXT_PUBLIC incorporato nella build (aggiunto `SUPABASE_URL` server a runtime); test di transizione al lock inizialmente fallito perché i membri visualizzati provenivano dalla classifica precedente (ricaricati anche i punteggi dopo la ricevuta, cancellate risposte superate). Nessuno di questi tentativi falliti è contato come verifica superata.
- Prima di usare la candidata con servizi reali: Q01/Q02/Q03, DB isolato con schema reale, prove multiistanza/transaction/commit oltre scadenza, recupero e riconciliazione 2025. Nessuna verifica manuale su browser reale/mobile, idratazione, screen reader, Vercel o Supabase è dichiarata superata.

## Audit storico del 19 novembre 2026

**Data:** 19 novembre 2026, Europe/Rome. **Baseline:** `main`, commit `0b21649` (16 dicembre 2025). **Ambito:** analisi e documentazione, senza modifiche applicative, installazioni, aggiornamenti, accessi ai dati remoti o deployment.

**Nota di consolidamento requisiti, 19 novembre 2026:** aggiornati [PROJECT_SPEC.md](PROJECT_SPEC.md) e [ROADMAP.md](ROADMAP.md), senza nuovi fix o verifiche applicative. Alla data dello snapshot tutti i **27 problemi AUD-001–027 risultavano aperti**; le evidenze, priorità, limiti e verifiche storiche di questo audit sono preservati. Sono ora approvati Magic Link, poteri admin e riservatezza Secret Santa anche rispetto agli admin applicativi: questo chiarisce requisiti prima aperti, ma non dimostra sicurezza o risolve le verifiche Q. I resoconti di comandi e consegna in fondo si riferiscono all'audit iniziale.

## Valutazione e metodo

MVP leggibile e di dimensioni gestibili, con le funzioni principali del gioco presenti. Non è pronto per una nuova release pubblica: il confine di autorizzazione è discontinuo e alcune operazioni privilegiate sono esposte senza guard. Lo stack può essere mantenuto; servono correzioni mirate e una base di verifica prima delle nuove funzioni.

Letti configurazioni, manifest/lockfile, tutti i file sorgente, route e componenti, documentazione esistente e inventario asset/Git. Il README preesistente è il template create-next-app: preservato, ma non usato come descrizione affidabile del prodotto. Non esistevano AGENTS.md o documenti di progetto nei percorsi verificati.

Classificazione delle evidenze:

- **V — verificato nel codice:** controllo mancante o comportamento direttamente osservabile dai sorgenti; non implica exploit eseguito o conferma sul deployment.
- **R — rischio potenziale:** meccanismo presente, ma effetto dipendente da policy, dati, concorrenza o configurazione non disponibili.
- **Q — verifica incompleta:** informazione esterna mancante; elencata separatamente, senza considerarla un difetto dimostrato del servizio.

Priorità: P0 blocco/rischio grave immediato; P1 da risolvere prima della release; P2 significativo; P3 secondario. Le priorità considerano la release, mentre la sfruttabilità in produzione resta condizionata al deployment effettivo. Nessuna richiesta di prova è stata inviata agli endpoint del gioco.

| Priorità | Problemi | ID |
| --- | ---: | --- |
| P0 | 2 | AUD-001–002 |
| P1 | 10 | AUD-003–012 |
| P2 | 12 | AUD-013–024 |
| P3 | 3 | AUD-025–027 |
| Totale | **27** | Le verifiche Q e i 18 pacchetti npm non si sommano a questo conteggio |

## Registro dei problemi

### AUD-001 — Reset privilegiato senza autenticazione

- **P0 · Security · V. Posizione:** `src/app/api/admin/reset-game/route.ts:15–37`.
- **Problema:** POST esegue cancellazioni con service role senza leggere la sessione o controllare un amministratore. Il `window.confirm` del pannello non protegge l'API.
- **Conseguenza:** se l'handler è pubblicamente servito e configurato, una richiesta anonima può cancellare squadre e voti. Nessuna policy RLS utente compensa la chiamata privilegiata.
- **Soluzione consigliata:** autorizzazione server obbligatoria e rimozione/limitazione dell'operazione distruttiva secondo il requisito concordato; progettare recupero e ambito edizione. Non invocare l'endpoint reale per dimostrare il difetto.
- **Regressione:** alta, coinvolge amministrazione e dati. **Verifiche:** su DB isolato, anonimo/partecipante rifiutati senza query distruttive, admin autorizzato, controlli della richiesta e audit dell'operazione; atomicità in AUD-010.

### AUD-002 — Mutazioni amministrative pubbliche

- **P0 · Security · V. Posizioni:** `api/admin/categories/route.ts:13,35,65`, `api/admin/team-deadline/route.ts:41`, `api/admin/vote-points/route.ts:41`, `api/admin/leaderboard-publish/route.ts:13`, sotto `src/app/`.
- **Problema:** creazione/modifica/cancellazione categorie e modifiche di scadenza, punti e pubblicazione usano service role senza sessione o ruolo.
- **Conseguenza:** alterazione anonima delle regole, dei punteggi derivati e della disponibilità dei risultati. La protezione di `/api/admin/base-data` non si estende a questi handler.
- **Soluzione consigliata:** guard server comune per ogni mutazione, con ruolo dal database e validazione. Definire separatamente le letture pubbliche usate da home/profilo; non bloccarle incidentalmente.
- **Regressione:** alta. **Verifiche:** matrice anonimo/A/B/admin per ogni metodo, body manipolati, mantenimento delle letture pubbliche necessarie e assenza di scritture su rifiuto.

### AUD-003 — Identità del votante controllata dal chiamante

- **P1 · Security · V. Posizione:** `src/app/api/votes/route.ts:19–60,81–106`.
- **Problema:** POST usa `voter_owner_id` nel body e GET usa il parametro omonimo, senza sessione o verifica di titolarità.
- **Conseguenza:** inserimento/sostituzione del voto di altri e lettura dei loro voti; il controllo di non autovoto è relativo all'identità dichiarata dall'attaccante. L'upsert impedisce duplicati solo se il UNIQUE remoto esiste, non impedisce impersonificazione.
- **Soluzione consigliata:** derivare il votante dalla sessione verificata, validare target e appartenenza; non accettare un owner arbitrario come autorità. Verificare UNIQUE e vincoli nel DB.
- **Regressione:** alta. **Verifiche:** utente A non può leggere/scrivere come B; anonimo rifiutato; aggiornamento del proprio voto, ripetizioni concorrenti, target invalido e autovoto.

### AUD-004 — Anteprima risultati e premi aggirabili

- **P1 · Security · V. Posizioni:** `src/app/api/leaderboard/route.ts:106–120,175–176,233–249`; `src/app/api/admin/awards/route.ts:26`; `src/app/classifica/page.tsx:109–139`; `src/app/admin/AdminRegaliClient.tsx:640–649`.
- **Problema:** l'anteprima classifica identifica l'admin da `x-fanta-owner-id`, copiato da localStorage, senza verificare chi invia l'header. L'endpoint admin awards è privo di guard e non rispetta il gate pubblico; la pagina pubblica lo richiede anche quando il risultato sarà nascosto.
- **Conseguenza:** un owner ID admin valido consente di ottenere risultati e dettaglio voti anticipati; i vincitori dei premi sono comunque leggibili senza header.
- **Soluzione consigliata:** sessione server e ruolo per anteprime; vista pubblica da endpoint con gate coerente, proiezione minima dei dati. Non considerare il gate React una protezione.
- **Regressione:** alta. **Verifiche:** non pubblicato con anonimo/A/header falsificato, admin reale, pubblicato/nascosto; ispezionare JSON e RSC oltre alla UI.

### AUD-005 — Scritture squadre anonime rispetto a Supabase Auth; RLS sconosciuta

- **P1 · Security · R/Q. Posizioni:** `src/lib/supabaseClient.ts:2–15`; `src/components/TeamBuilder.tsx:77–81,159–170`; `src/app/profilo/ProfiloClientShell.tsx:354–424`.
- **Problema:** il login applicativo non crea una sessione Supabase Auth; il client pubblico legge players/teams e scrive teams fornendo owner ID. Nessuna policy/grant è versionata.
- **Conseguenza:** se anon può eseguire queste operazioni senza una diversa identità verificata, può manipolare altri owner o righe; se RLS richiede `auth.uid()`, il normale login non la soddisfa e il flusso fallisce. **Non è stato dimostrato che RLS sia disabilitata o aperta.** Anche un'eventuale esposizione di access_code/is_admin via Data API resta da verificare.
- **Soluzione consigliata:** unico modello di identità e autorizzazione coerente tra API e RLS; operazioni critiche server o client autenticato con policy di titolarità, fase e invarianti verificati.
- **Regressione:** alta. **Verifiche:** schema/grant/RLS reali sanificati, prove DB isolate anon/A/B/admin su ogni tabella e colonna, inclusa lettura credenziali e promozione ruolo.

### AUD-006 — Fasi e scadenze non imposte alle votazioni

- **P1 · Security · V; copertura DB Q. Posizioni:** `src/app/api/votes/route.ts:19–60`; `src/app/profilo/ProfiloClientShell.tsx:28,311–352,895–913`; `src/components/TeamBuilder.tsx:150–170`.
- **Problema:** API voti non verifica apertura/chiusura, mentre la UI nasconde il pannello secondo date e orologio locali. Per le squadre il solo controllo visibile è `isLocked` nel browser; il builder viene montato anche mentre la deadline deve ancora essere caricata e può avviare l'autosave prima di conoscerla. Eventuali trigger/policy DB non verificati.
- **Conseguenza:** l'handler consente voti fuori finestra, anche dopo pubblicazione; i risultati sono mutabili. Blocco squadre non certificabile contro richieste dirette.
- **Soluzione consigliata:** tempo server, configurazione per edizione e controlli sulla stessa operazione che persiste; gestire confini e concorrenza con la chiusura.
- **Regressione:** alta. **Verifiche:** prima/esattamente/dopo scadenza, clock browser alterato, richiesta iniziata prima e conclusa dopo, configurazione mancante/invalida e retry.

### AUD-007 — Dipendenze con advisory di sicurezza

- **P1 · Security · V per versioni e audit; R/Q per raggiungibilità. Posizioni:** `package.json:11–28`, `package-lock.json`, `next.config.ts:3`.
- **Problema:** audit lockfile del 19/11/2026 segnala 18 pacchetti, incluso Next 16.0.7 classificato critical. Advisory e condizioni descritti sotto; non equivalgono a 18 exploit dell'app.
- **Conseguenza:** esposizione a bug noti di runtime/toolchain; DoS RSC pertinente all'App Router, altre vulnerabilità dipendono da funzionalità e hosting. Non è dimostrata una RCE sul deployment.
- **Soluzione consigliata:** blocco autorizzato di aggiornamento mirato con matrice di compatibilità Next/React/MUI/Node, nuovo audit e regressione. Nessun `audit fix --force` automatico e nessun aggiornamento effettuato qui.
- **Regressione:** alta, framework e lockfile. **Verifiche:** build, rendering/idratazione, auth/cookie, API e punteggi, advisory runtime/dev separati e verifica artefatto effettivamente deployato.

### AUD-008 — Contratto regalo ricevuto/donato incoerente

- **P1 · Bug · V per incoerenza; correttezza storica Q. Posizioni:** `src/app/api/leaderboard/route.ts:252–254,396–419`; `src/app/page.tsx:312–322`; `src/app/classifica/page.tsx:286`; `src/app/api/admin/gifts/route.ts:90–99`.
- **Problema:** i testi attribuiscono punti ai regali ricevuti, ma il calcolo indicizza il regalo con `santa_owner_id` e non legge il destinatario. Non si può sapere dal repository se i dati 2025 abbiano usato quel campo col significato letterale o come destinatario di fatto.
- **Conseguenza:** rischio di attribuire punti alla persona sbagliata o di migrare dati con significato invertito.
- **Soluzione consigliata:** chiarire D05 su schema e campione sanificato; approvare esempi con due persone distinte prima di correggere o rinominare/migrare. Non invertire autonomamente il calcolo.
- **Regressione:** alta, storico e classifiche. **Verifiche:** donatore diverso dal ricevente, bonus/malus, premio, capitano, risultati 2025 di riferimento approvati.

### AUD-009 — Modifica regalo azzera destinatario esistente

- **P1 · Bug · V per payload; presenza dati interessati Q. Posizioni:** `src/app/admin/AdminRegaliClient.tsx:63–69,251–257,372–379`; `src/app/api/admin/gifts/route.ts:85–99`.
- **Problema:** il client scarta receiver dalla lettura e non lo reinvia; il POST converte l'omissione in null e lo include nell'upsert.
- **Conseguenza:** modificando categoria/bonus, un eventuale receiver non nullo viene sovrascritto. Il campo opzionale del contratto non distingue omissione da cancellazione.
- **Soluzione consigliata:** contratto update esplicito che preservi i campi omessi e distingua reset intenzionale, dopo chiarimento semantico AUD-008.
- **Regressione:** alta. **Verifiche:** riga con receiver esistente, modifica di sola categoria o bonus, destinatario esplicito, null intenzionale e create senza destinatario.

### AUD-010 — Reset non atomico e stato incoerente

- **P1 · Bug · V/R. Posizioni:** `src/app/api/admin/reset-game/route.ts:19–43`; `src/app/admin/AdminRegaliClient.tsx:779–789`; `src/components/TeamBuilder.tsx:96–136,138–191`.
- **Problema:** due delete separati senza rollback; gifts e flag pubblicazione restano, ma UI azzera giftMap; cache locali delle squadre restano valide.
- **Conseguenza:** fallimento a metà produce reset parziale; pannello mostra gifts mancanti inesistenti come problema; una cache locale può ricreare squadre cancellate se il builder torna editabile e l'upsert è permesso. Pubblicazione resta attiva su dati resettati.
- **Soluzione consigliata:** definire prima la semantica del reset, transazione e recupero; coerenza UI/DB, invalidazione cache con versione server/edizione. Evitare reset globale per cambiare anno.
- **Regressione:** alta. **Verifiche:** errore fra cancellazioni, richieste concorrenti, refresh pannello, browser con cache preesistente e classifica già pubblicata; solo ambiente isolato.

### AUD-011 — Autosave può sovrascrivere stato più recente o dati validi

- **P1 · Bug · R. Posizioni:** `src/components/TeamBuilder.tsx:70–136,138–192,334–360`; `src/app/admin/AdminRegaliClient.tsx:396–440`.
- **Problema:** richieste complete non serializzate/versionate; un errore lettura team porta al fallback cache/array vuoto e, terminato loading, a un upsert. Il builder accetta click durante il load. Salvataggi gift chiamati dentro updater React, che deve essere puro.
- **Conseguenza:** risposta fuori ordine, cache vecchia o lettura transitoriamente fallita possono sovrascrivere dati più recenti; replay updater in sviluppo può duplicare side effect.
- **Soluzione consigliata:** separare stato remoto confermato e stato locale in attesa di persistenza, interrompere scritture su errore iniziale, serializzare o usare controllo versione; side effect fuori dagli updater. Definire politica multi-tab. Questa separazione tecnica non introduce un flusso funzionale di bozze o conferme obbligatorie: per il 2026 sono approvati autosave e pulsante di conferma del salvataggio corrente (R26-05).
- **Regressione:** alta. **Verifiche:** rete lenta/fallita, due update fuori ordine, due tab, click durante load, StrictMode e recupero senza ripristino silenzioso di dati vecchi.

### AUD-012 — Schema e garanzie DB non riproducibili

- **P1 · Architecture · V per assenza locale; DB Q. Posizioni:** repository privo di SQL/migrazioni/tipi DB; `src/components/TeamBuilder.tsx:170`, `src/app/api/votes/route.ts:58`, `src/app/api/admin/gifts/route.ts:99`, `src/app/api/admin/categories/route.ts:76–106`.
- **Problema:** codice presume UNIQUE e relazioni senza schema versionato. Integrità di array membri, FK, no-autovoto e race delete-categoria non verificabili.
- **Conseguenza:** ambiente non ricostruibile fedelmente; migrazioni e fix possono rompere dati o contare duplicati/orfani. Non si afferma che i vincoli remoti manchino.
- **Soluzione consigliata:** acquisire DDL/grant/RLS sanificati, verificare dati e vincoli, poi versionare baseline/migrazioni autorizzate; protezioni atomiche nel DB, senza sostituire controlli di servizio.
- **Regressione:** alta per future migrazioni. **Verifiche:** ricostruzione isolata, UNIQUE richiesti, FK/delete behavior, duplicati membri, capitano estraneo, riferimenti inesistenti, concorrenza controllo-utilizzo/delete.

### AUD-013 — Feedback di successo scollegato dalla persistenza

- **P2 · UX · V. Posizioni:** `src/app/profilo/ProfiloClientShell.tsx:474–478,925–950`; `src/app/admin/AdminRegaliClient.tsx:382–393,1610–1622`; `src/app/profilo/ProfiloClientShell.tsx:134–160`.
- **Problema:** “Salva squadra” cambia solo un booleano; “Salvato” gifts deriva da categoria presente, anche dopo errore; voti aggiornati ottimisticamente senza rollback.
- **Conseguenza:** utente crede persistita una scelta respinta o ancora in volo; pulsante visivamente attenuato non usa `disabled` quando canSave=false.
- **Soluzione consigliata:** stato di scrittura confermato, errori visibili e retry; rendere coerente la semantica del pulsante con autosave o salvataggio esplicito concordato.
- **Regressione:** media. **Verifiche:** errore/rete lenta, navigazione immediata, retry, messaggio solo dopo conferma DB, stato disabilitato accessibile.

### AUD-014 — Opzioni di cancellazione selezione non persistono

- **P2 · Bug · V. Posizioni:** `src/app/admin/AdminRegaliClient.tsx:363–368,396–413,1586–1588`; `src/app/profilo/ProfiloClientShell.tsx:134–153,201–203`; `src/app/api/votes/route.ts:24`.
- **Problema:** categoria “Nessuna” svuota UI ma saveGift ritorna senza richiesta; voto “Nessuno selezionato” invia target vuoto che l'API rifiuta. Non esiste un endpoint DELETE per questi casi.
- **Conseguenza:** al refresh ricompare la scelta precedente; una UI apparentemente valida diverge dal server.
- **Soluzione consigliata:** concordare se rimuovere è consentito; implementare operazione esplicita con guard o eliminare l'opzione fuorviante. Non dedurre una regola 2026 dall'opzione esistente.
- **Regressione:** media. **Verifiche:** scelta vuota dopo una persistita, refresh e punteggio conseguente; comportamento in fase chiusa.

### AUD-015 — Validazione runtime incompleta

- **P2 · Security · V. Posizioni:** `src/app/api/admin/categories/route.ts:14–20,36–49`; `admin/team-deadline/route.ts:44–78`; `admin/vote-points/route.ts:53–58`; `admin/gifts/route.ts:69–88`; `votes/route.ts:21–24` (percorsi sotto `src/app/api`).
- **Problema:** cast senza validazione, coercizioni permissive, date arbitrarie e JSON null non gestito uniformemente; punti non limitati né sempre finiti; riferimenti non verificati applicativamente.
- **Conseguenza:** 500 su richieste malformate, configurazioni inutilizzabili, dati inattesi e punteggi errati, condizionati ai vincoli DB.
- **Soluzione consigliata:** schemi runtime/validatori condivisi con limiti concordati, errori 400 coerenti, controlli di riferimenti ed edizione. La scelta di una libreria richiede motivazione, non è automatica.
- **Regressione:** media. **Verifiche:** null, array, tipi errati, stringhe vuote/lunghe, numeri non finiti, ID inesistenti, ISO invalida e proprietà mancanti.

### AUD-016 — Accesso con codice senza difese applicative contro tentativi ripetuti

- **P2 · Security · V per assenza locale; esposizione R/Q. Posizione:** `src/app/api/login/route.ts:15–32`; `src/app/login/page.tsx:165–166`.
- **Problema:** confronto diretto con access_code normalizzato, senza hashing applicativo, limite server di lunghezza o rate limiting/monitoraggio dei tentativi. Codici statici hanno autorità di accesso.
- **Conseguenza:** forza bruta o riuso di un codice conosciuto, a seconda di entropia, distribuzione e protezioni esterne non verificate. Nessun codice reale è stato letto.
- **Soluzione consigliata:** mitigazione mirata durante la transizione e sostituzione con email verificata; verificare limiti infrastrutturali e gestione errori senza enumerazione aggiuntiva.
- **Regressione:** media. **Verifiche:** soglie/ripristino, accessi legittimi, input enorme o non stringa e inventario sicuro della generazione/distribuzione codici.

### AUD-017 — Sessioni, logout e configurazione non governati uniformemente

- **P2 · Security · V/R. Posizioni:** `src/components/MainNavbar/MainNavbar.tsx:57–66`; `src/lib/session.ts:6,13–26,30–45`; `src/lib/supabaseAdmin.ts:3–6`; `src/lib/supabaseClient.ts:4–15`.
- **Problema:** logout navbar non cancella cookie; JWT senza revoca individuale; configurazione a import-time non validata. SESSION_SECRET assente produce un array di byte vuoto, non un errore di configurazione esplicito prima dell'uso crittografico.
- **Conseguenza:** utente apparentemente uscito può tornare al profilo; token sottratto resta valido fino a scadenza; env incomplete causano guasti runtime. Non è dimostrato un bypass crittografico né una chiave esposta.
- **Soluzione consigliata:** logout unificato lato server e modello sessioni coerente con futura auth; validazione env e confine server-only; durata/revoca deliberate.
- **Regressione:** alta sull'accesso. **Verifiche:** logout da entrambi i percorsi, navigazione diretta dopo logout, cookie scaduto/alterato, utente rimosso, env mancanti, scope cookie e protezioni Origin/CSRF.

### AUD-018 — Classifica può restituire un successo incompleto o incoerente

- **P2 · Bug · V/R. Posizioni:** `src/app/api/leaderboard/route.ts:277–298,315–388`; `src/app/api/admin/vote-points/route.ts:23–28`; `src/app/api/awards/route.ts:77–82`; `src/app/api/admin/awards/route.ts:49–54`.
- **Problema:** errore voti omette i bonus ma restituisce classifica 200; errore configurazione usa zeri. Awards accetta un cast VoteType senza controllo runtime, mentre leaderboard normalizza alias; nomi da lista statica invece di players; flag pubblicazione interpretato diversamente.
- **Conseguenza:** punteggi apparentemente definitivi ma incompleti, premi diversi tra viste; tipo inatteso nel DB può causare errore di aggregazione negli awards. Presenza di tali dati legacy non verificata.
- **Soluzione consigliata:** servizio di calcolo deterministico condiviso, contratto canonico e fallimento esplicito sui dati necessari; distinguere configurazione assente da errore. Concordare D08 per snapshot/pubblicazione.
- **Regressione:** alta. **Verifiche:** fault injection per ogni lettura, formati legacy se realmente esistenti, tipo ignoto, pareggi/zeri/malus, coerenza tra profilo, classifica, premi e admin.

### AUD-019 — Dati globali e conflitti non separati per edizione

- **P2 · Architecture · V/R. Posizioni:** `src/components/TeamBuilder.tsx:68,170`; `src/app/api/admin/gifts/route.ts:99`; `src/app/api/votes/route.ts:58`; route game_settings e reset.
- **Problema:** ID e upsert sono globali, senza anno/edizione; impostazioni singleton e reset delle tabelle intere.
- **Conseguenza:** riusare il modello nel 2026 rischia sovrascritture o perdita dello storico; impossibile gestire due edizioni indipendenti con i contratti attuali.
- **Soluzione consigliata:** distinguere identità, partecipazione e dati annuali; migrazione additiva e scoping coerente, dopo inventario DB e decisione su storico.
- **Regressione:** alta. **Verifiche:** stesso utente in due edizioni, vincoli composti, API/RLS/cache isolate, consultazione 2025 invariata e assenza di reset storico.

### AUD-020 — Responsabilità concentrate e contratti duplicati

- **P2 · Maintainability · V. Posizioni:** `src/app/admin/AdminRegaliClient.tsx:153–1721`; `src/app/profilo/ProfiloClientShell.tsx:82–216,237–966`; `src/app/api/leaderboard/route.ts:175–452`; i due endpoint awards.
- **Problema:** componenti gestiscono UI, rete, persistenza e regole; VoteType e contratti punteggi ripetuti; identità/nomi da fonti diverse. Controlli admin non condivisi hanno già divergenze concrete.
- **Conseguenza:** fix di sicurezza o punteggi applicati a un percorso possono lasciare incoerenti gli altri; difficile testare logica isolata. Non sono stati trovati `any` espliciti nei sorgenti, ma createClient non usa tipi DB generati e molti cast danno falsa sicurezza.
- **Soluzione consigliata:** estrazioni solo durante interventi pertinenti: guard auth, contratti validati, calcolo e accesso dati; sezioni UI admin/profilo per responsabilità. Conservare framework e convenzioni utili.
- **Regressione:** media/alta. **Verifiche:** equivalenza dei casi di riferimento prima/dopo, tutti i chiamanti, dipendenze client/server e nessun segreto nel bundle.

### AUD-021 — Date, fasi e riepiloghi possono restare obsoleti

- **P2 · Bug · V/R. Posizioni:** `src/app/page.tsx:10,71–83,307–326`; `src/app/profilo/ProfiloClientShell.tsx:28,387–424`; `src/config/gameConfig.ts:4`.
- **Problema:** home calcola la fase con useMemo dipendente solo da deadlineIso; nessun timer la aggiorna. Riepilogo team caricato prima delle modifiche e non ricaricato al lock. Scadenza voti 2025 duplicata, testi fissi e deadline non usata differente; caricamenti pubblicazione non si aggiornano nella pagina aperta.
- **Conseguenza:** UI invita a un'azione scaduta o mostra una squadra precedente; la data attuale del 2026 non aggiorna da sola regole hardcoded.
- **Soluzione consigliata:** fonte configurazione unica per edizione, tempo autorevole server, aggiornamento UI alle transizioni e invalidazione dati confermati; nessuna nuova data scelta qui.
- **Regressione:** media. **Verifiche:** pagina aperta attraverso i confini, modifica subito prima del lock, pubblicazione/nascondimento, fusi orari differenti, deadline nulla/invalida.

### AUD-022 — Verifica automatica e ambiente non riproducibili completamente

- **P2 · Maintainability · V/Q. Posizioni:** `package.json:5–9,22–28`, `tsconfig.json`, `eslint.config.mjs`; nessun test/workflow rilevato.
- **Problema:** mancano test e script typecheck, dichiarazione runtime e CI; checkout senza dipendenze e env di test. L'assenza di node_modules non è un bug applicativo, ma impedisce la certificazione attuale.
- **Conseguenza:** modifiche critiche senza regressione misurabile; build e lint non certificati, possibili divergenze dal deployment.
- **Soluzione consigliata:** predisporre baseline riproducibile autorizzata, script/CI e test critici prima dei refactor; definire ambiente DB isolato e fixture sanificate.
- **Regressione:** bassa per tooling, media per aggiornamenti connessi. **Verifiche:** clean install autorizzata, tsc/lint/build separati, casi auth/voti/punteggi, comandi eseguibili senza credenziali produzione.

### AUD-023 — Controlli interattivi senza nome accessibile

- **P2 · UX · V per markup; esperienza runtime Q. Posizioni:** `src/components/TeamBuilder.tsx:358–360,421–469`; `src/components/MainNavbar/MainNavbar.tsx:218–227`; `src/app/admin/AdminRegaliClient.tsx:984,1454–1467`.
- **Problema:** pulsanti con sola icona senza aria-label esplicita; card cliccabili senza semantica/tastiera equivalente per l'intera area. Mancano preferenze reduced-motion per animazioni esistenti.
- **Conseguenza:** azioni difficili da distinguere con screen reader; funzionalità accessibile da tastiera solo parzialmente tramite icone non nominate.
- **Soluzione consigliata:** nomi contestuali, controlli semantici con stato selezionato, focus e tastiera; limitare il movimento secondo preferenza. Intervento tecnico distinto dal restyling estetico.
- **Regressione:** bassa/media. **Verifiche:** tastiera, screen reader, focus Drawer/dialog, touch, zoom e movimento ridotto. Non è stata dichiarata conformità WCAG.

### AUD-024 — Letture complete ripetute e nessuna paginazione esplicita

- **P2 · Performance · V per richieste; impatto R/Q. Posizioni:** `src/app/api/leaderboard/route.ts:202–304`; `src/app/api/awards/route.ts:54–57`; `src/app/classifica/page.tsx:60–139`; `src/components/PodiumPublic.tsx:35–61`.
- **Problema:** leaderboard legge intere tabelle con richieste sequenziali; classifica carica tre endpoint con elaborazioni duplicate; podio recupera tutta la leaderboard per mostrarne tre. Nessuna paginazione per voti/squadre/players.
- **Conseguenza:** latenza e dati trasferiti superflui; sopra il limite di righe configurato dalla Data API risultati possono essere troncati. Non è dimostrato un problema di scala con i 32 partecipanti statici.
- **Soluzione consigliata:** misurare, riusare risultati e parallelizzare letture indipendenti; proiezioni minime e paginazione/aggregazione server dove necessarie. Non introdurre cache condivise per dati privati senza separazione identità/edizione.
- **Regressione:** media. **Verifiche:** conteggi rete/query, dataset sopra il limite reale, completezza punteggi, consistenza durante scritture e assenza di dati sensibili in risposte pubbliche.

### AUD-025 — Residui e documentazione template fuorviante

- **P3 · Maintainability · V per riferimenti locali. Posizioni:** `src/components/LeaderboardPublic.tsx:41`; `src/data/giftCategories.ts:11`; `src/config/gameConfig.ts:4`; `src/app/page.module.css`; `README.md:19–21`; SVG template e wall-clock.
- **Problema:** nessun utilizzo rilevato per componenti/config/esempi/CSS elencati; README indica app/page.tsx invece di src e font Geist non configurato. Commenti di layout/navbar discordano sul nascondere la navbar in home.
- **Conseguenza:** modifiche future nella fonte sbagliata e manutenzione inutile; duplicati possono essere riattivati inconsapevolmente.
- **Soluzione consigliata:** pulizia documentata in blocco separato dopo conferma degli usi; README essenziale con rinvii ai documenti. Nessun file cancellato in questa sessione.
- **Regressione:** bassa ma verificare riferimenti dinamici/esterni. **Verifiche:** ricerca import, build e inventario route/asset prima di rimuovere.

### AUD-026 — Tema e CSS non completamente coerenti

- **P3 · UX · V per configurazione; impatto visuale Q. Posizioni:** `src/theme/theme.ts:3,21–28`; `src/components/AppThemeProvider.tsx:7–11`; `src/app/globals.css:40–43`; `src/app/login/page.tsx:108`; `src/app/admin/AdminRegaliClient.tsx:813–815`.
- **Problema:** override CssBaseline senza CssBaseline montato, color-scheme dark globale con tema light, font nominato non caricato e stili/colori ripetuti o ereditati.
- **Conseguenza:** possibili contrasti o controlli browser incoerenti; non misurati e non classificati come errore visuale certo.
- **Soluzione consigliata:** consolidare token e reset durante il blocco UI, verificando prima comportamento MUI/SSR. Nessuna sostituzione del design system necessaria per principio.
- **Regressione:** media visiva. **Verifiche:** dispositivi/temi, contrasto misurato, focus, loading e idratazione/ordine stili.

### AUD-027 — Asset principale sovradimensionato alla sorgente

- **P3 · Performance · V per dimensione; impatto Q. Posizioni:** `public/logo/fantaclaus.png` (1.715.933 byte); `src/components/MainNavbar/MainNavbar.tsx:142–151`; `src/app/page.tsx:214–220`; `src/components/PodiumPublic.tsx:107–113`.
- **Problema:** PNG grande usato per logo piccolo e illustrazione, con priority in più contesti; immagini responsive senza dichiarazione sizes esplicita in questi utilizzi.
- **Conseguenza:** potenziale costo di trasferimento/decodifica e priorità superflua. next/image già ottimizza il file: il peso sorgente non è il peso necessariamente trasferito.
- **Soluzione consigliata:** misurare output effettivo, dimensionare varianti e preload in base all'uso, prima di convertire asset.
- **Regressione:** bassa. **Verifiche:** Network, LCP/CLS, resa su schermi densi e mobile. Nessun benchmark eseguito qui.

## Sicurezza: confini delle conclusioni

La falsificazione dell'header admin, le API senza guard e l'uso dell'identità dal body sono difetti verificati nel sorgente. L'effettiva esposizione pubblica della versione esaminata non è stata verificata. Non sono stati usati endpoint remoti, richieste manipolate reali o dati di partecipanti per dimostrarli.

La service role è referenziata soltanto in un modulo server importato dai Route Handler; non sono emersi valori segreti nel sorgente corrente esaminato. Non è stato effettuato uno scan completo della storia Git, dei bundle prodotti o dei log remoti. La chiave anon pubblica è prevista dallo stack e non costituisce da sola una fuga di segreti.

La pubblicazione rende già pubblici i dettagli nominativi dei voti e, prima della pubblicazione, la leaderboard restituisce composizione e capitano delle squadre. È un comportamento verificato; stabilire se debba essere permesso è D07, non una regola di anonimato inventata dall'audit. Anche l'elenco statico dei partecipanti è distribuito nei componenti client: valutare il perimetro di visibilità approvato.

Non risultano SQL dinamico, eval o rendering HTML da input utente tramite dangerouslySetInnerHTML. Non è una certificazione generale contro injection/XSS: la revisione runtime non è stata eseguita.

## Dipendenze: risultato e applicabilità

`npm audit --package-lock-only --ignore-scripts --json` completato con accesso di rete autorizzato, senza installazioni, fix o cambiamenti al lockfile. Exit 1 **per advisory rilevati**, distinto dal primo tentativo fallito per rete. Risultato npm: **18 pacchetti: 1 critical, 12 high, 4 moderate, 1 low**. Il numero conta pacchetti segnalati, non CVE uniche né vulnerabilità sfruttate. Il suggerimento npm per Next era 16.4.6 al momento del controllo; non costituisce una selezione definitiva di versione.

| Gravità npm | Pacchetti segnalati |
| --- | --- |
| Critical | next |
| High | brace-expansion, browserslist, flatted, js-yaml, minimatch, nanoid, picomatch, postcss, sharp, source-map-js, ws, zod |
| Moderate | @humanfs/node, ajv, baseline-browser-mapping, yaml |
| Low | @babel/core |

Next è una dipendenza diretta; gli altri pacchetti segnalati sono transitivi. Non assumere che ogni high sia esposto al traffico pubblico: alcuni appartengono a lint/build, altri a runtime o dipendenze condivise. Dopo l'aggiornamento autorizzato servirà una nuova analisi del grafo e dell'artefatto.

Fonti primarie consultate:

- Next 16.0.7 include la correzione iniziale React2Shell del dicembre 2025. Non attribuire automaticamente quella RCE a questa versione solo perché `react` è 19.2.0: i pacchetti RSC e il framework hanno distribuzione propria. [Advisory Next originale](https://github.com/vercel/next.js/security/advisories/GHSA-9qr9-h5gf-34mp).
- La versione resta nei range di advisory successivi DoS RSC e source exposure. App Router è presente; source exposure legata a Server Functions non è stata dimostrata, non risultando `use server` nel repository. [Aggiornamento dicembre 2025, con addendum](https://nextjs.org/blog/security-update-2025-12-11).
- Audit segnala anche RCE condizionali Windows hosting, ottimizzazione immagini e Cache Components. Il checkout è Windows, ma non prova che lo sia il server di produzione; non risultano `use cache` o Cache Components configurati. L'uso di next/image è presente, mentre backend immagini e raggiungibilità di input malevoli richiedono verifica. [Aggiornamento upstream ottobre 2026](https://nextjs.org/blog/nextjs-security-update-october-14-2026).
- Sono state consultate anche le ulteriori correzioni di novembre, senza attribuire al progetto funzioni cache/Edge assenti dai sorgenti. [Release sicurezza novembre 2026](https://nextjs.org/blog/november-2026-security-release).

## Verifiche completate, fallite e non eseguibili

| Controllo/comando | Esito | Significato |
| --- | --- | --- |
| `git status --short --branch`, `git branch --show-current`, `git log -1` | Completati | main, inizialmente pulito, commit 0b21649 |
| `git -c core.excludesFile=NUL rev-list --left-right --count HEAD...origin/main` | Completato: 0 / 0 | Allineato al riferimento locale origin/main; nessun fetch effettuato |
| `rg --files --hidden ...`, lettura sorgenti numerata e ricerche riferimenti | Completati | Inventario, flussi e riferimenti riportati; nessuna query remota |
| Parsing JSON manifest/lock con Node; confronto dipendenze root | Superato | Lock v3 valido, root allineata, 447 pacchetti; primo tentativo ConvertFrom-Json PowerShell fallito sulla chiave vuota del lock, risolto con Node |
| `node --version`, `npm --version` | Completati | v24.14.0 / 11.11.1 |
| `npm run lint` | Non avviabile, exit 1 | Binario eslint assente; nessuna diagnosi ESLint sul sorgente |
| `npm run build` | Non avviabile, exit 1 | Binario next assente; build non certificata |
| TypeScript: presenza `node_modules/typescript/bin/tsc` | Non eseguibile | Compiler assente; comando tsc non lanciato, nessuna installazione via npx |
| `npm test -- --runInBand` | Non avviabile, exit 1 | Script test assente; nessuna suite presente, nessun test passato |
| npm audit lockfile, primo tentativo | Fallito per rete | Non era un responso di sicurezza |
| npm audit lockfile, ripetizione autorizzata e riepilogo | Completato, exit npm 1 | 18 pacchetti segnalati; la shell del riepilogo termina 0, il responso npm registrato è 1 |
| `TextEncoder().encode(undefined)` con Node | Completato: 0 byte | Conferma assenza fail-fast su SESSION_SECRET; non prova falsificabilità JWT |
| Risoluzione URL `api/admin/awards` su `/classifica` con Node URL | Completata: `/api/admin/awards` | Il percorso relativo attuale risolve correttamente senza trailing slash; non classificato come 404 dimostrato |
| `git diff --check` | Superato sulla baseline e dopo la documentazione | Nessun errore whitespace nei diff tracciati; nuovi Markdown verificati separatamente |
| QA Markdown finale | Superata | Cinque documenti, riferimenti locali e posizioni nel sorgente controllati, registro di 27 ID coerente |
| Scansione limitata sorgenti tracciati per segreti con Node | Nessuna corrispondenza | Pattern per chiavi private, token JWT letterali, chiavi Supabase segrete e assegnazioni letterali dei due segreti; non copre tutti i formati né la storia |
| `git diff --stat`, `git diff --name-only`, `git status --short --branch --untracked-files=all` | Completati | Nessun file tracciato modificato; soltanto i cinque Markdown nuovi |

Non è stata avviata l'app: mancano dipendenze e configurazione locale. Non eseguiti test E2E, integrazione DB, screenshot mobile, screen reader, Lighthouse o analisi bundle. Questi sono controlli **non completati**, non fallimenti dimostrati dell'applicazione.

## Verifiche esterne ancora necessarie

| ID | Verifica Q | Evidenza richiesta, senza segreti |
| --- | --- | --- |
| Q01 | DDL reale e integrità | Schema sanificato, PK/FK/UNIQUE/CHECK/indici, trigger e comportamenti di cancellazione; dati di prova coerenti |
| Q02 | RLS e grant su tutte le tabelle esposte | Policy e ruoli anon/authenticated, protezione access_code/is_admin, test positivi/negativi separati; eventuali view/RPC |
| Q03 | Significato gift e dati 2025 | Campione sanificato e risultati approvati per D05; corrispondenza tra players e lista statica |
| Q04 | Vercel e versione realmente pubblicata | Progetto/branch/runtime/versioni effettivi, backend immagini, header, protezioni esterne, cache e ambiente preview/produzione |
| Q05 | Configurazione e operatività | Presenza/robustezza/rotazione segreti, policy codici e sessioni, limiti richieste, log sicuri, backup e prova recupero |
| Q06 | Comportamento runtime | Build/lint/tsc con dipendenze autorizzate; auth/API con DB isolato; visuale mobile, accessibilità, idratazione MUI e performance |
| Q07 | Confidenzialità prevista e sua attuazione | Visibilità squadre e dettaglio nominativo voti ancora da definire. Per Secret Santa è ora approvato che neppure gli admin applicativi leggano assegnazioni altrui: verificare realmente questo vincolo e i poteri R26-06 su API/DB/cache/log; nessuna verifica tecnica chiusa |

L'assenza di strumenti o credenziali remoti non è un'autorizzazione a interrogare la produzione. L'audit del database e delle policy resta esplicitamente **non completato**.

## Parti sane e riutilizzabili

- App Router e Route Handler standard, TypeScript strict e alias coerenti: base adeguata, nessun motivo di riscrittura totale.
- Cookie firmato, HttpOnly, SameSite e Secure in produzione: protezioni reali da preservare o migliorare durante la migrazione.
- Guard server di base-data/gifts controlla ruolo nel DB; è un esempio utile per uniformare gli altri endpoint, con test e semantica errori coerenti.
- Query Supabase con selezioni generalmente esplicite e filtri strutturati; nessuna SQL concatenata rilevata.
- Upsert con conflitti dichiarati esprime intenzioni utili di unicità: vanno verificate contro DDL, non eliminate.
- Separazione client pubblico/admin già presente e service role non importata dai componenti browser rilevati.
- Formula capitano e gestione ex aequo premi già identificabili; possono diventare funzioni pure con casi di riferimento prima di cambiarne il contratto.
- MUI, tema/palette, componenti podio e builder, layout responsive e diversi loading/error/empty state sono recuperabili.
- Delete categoria riconosce dipendenze dai gifts e risponde 409: preservarne l'intento, rendendo la garanzia atomica tramite vincoli verificati.
- Lockfile allineato e working tree inizialmente pulito consentono una baseline documentabile. Nessuna dipendenza diretta è risultata palesemente superflua.

## Preparazione 2026 e ordine operativo

Conservare stack, route e componenti utili; correggere prima identità/autorizzazioni e consistenza. Valutare una riprogettazione circoscritta del confine auth/dati, del modello annuale e del servizio di calcolo, non dell'intera UI. Secret Santa richiede un dominio separato dalle righe gifts esistenti: queste non dimostrano né unicità dei destinatari né riservatezza.

Autenticazione email ed edizioni sono prerequisiti per un sorteggio sicuro. Restyling e Lottie sono compatibili con React client, ma non risolvono accesso e integrità e non devono precedere quei blocchi. Decisioni funzionali in [PROJECT_SPEC.md](PROJECT_SPEC.md), dettaglio interventi in [ROADMAP.md](ROADMAP.md).

## Git e consegna documentale

Branch `main`, upstream locale `origin/main`, inizialmente nessuna modifica. Nessun commit, push, merge, fetch o deployment effettuato. Git segnala impossibilità di leggere l'ignore globale fuori workspace. Il tentativo con `-c core.excludesFile=NUL` funziona per rev-list, ma fallisce su status con “cannot use NUL as an exclude file”; i controlli finali con i comandi originali sono riusciti, conservando il solo avviso sull'ignore globale. Nessuna configurazione Git modificata.

Creati soltanto `AGENTS.md`, `docs/PROJECT_SPEC.md`, `docs/ARCHITECTURE.md`, `docs/AUDIT_REPORT.md`, `docs/ROADMAP.md`. README e file applicativi preservati. Stato finale atteso e verificato con untracked completi:

```text
## main...origin/main
?? AGENTS.md
?? docs/ARCHITECTURE.md
?? docs/AUDIT_REPORT.md
?? docs/PROJECT_SPEC.md
?? docs/ROADMAP.md
```

Non sono necessari altri Markdown ora: specifiche, architettura, registro problemi e roadmap coprono i ruoli senza duplicazioni di stato. Eventuali decisioni future possono essere registrate nei documenti pertinenti; aggiungere ADR separati solo quando una decisione complessa lo giustifica.
