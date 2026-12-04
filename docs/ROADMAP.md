# Fanta Claus — roadmap operativa 2026

**Scadenza online nella home — 4 dicembre 2026, pubblicata e push completato:** al posto del chip aperto compaiono la scadenza effettiva della partita e countdown grande verde; frase di invito rimossa dal benvenuto condiviso. Scadenza/chiusura anticipata nascondono iscrizione e timer, proroghe aggiornate con polling. Migrazione online `20261204152456_registration_deadline_public`, nessun dato o grant modificato. **405 test Vitest, 432 controlli PostgreSQL, 32 browser locali, lint/TypeScript/build isolata e 21 controlli pubblici online** superati; warning lint preesistente. Production **`dpl_CEJJzuKNwUPjmU8YV4A8LtSPV53e` READY** su `fanta-claus.vercel.app`, 238 hash sorgenti verificati. Commit `a67fab6` e push su `codex/b01-b02` includono anche il lavoro precedente già pubblicato, senza merge su main. La home legge e mostra **6 dicembre 2026 alle 23:59** dalla configurazione online: non è una data nel codice. Attivazione/apertura avvenute esternamente all'agente durante il lavoro e conservate. Dettagli nell'audit. Prossimo riscontro: adesioni reali dal portale; sorteggio e sblocco restano operazioni amministrative separate.

**Rifinitura busta — 4 dicembre 2026, pubblicata direttamente:** proporzioni 3:2, pulsazione non lineare con pausa, apertura con sigillo/riflesso/scintille e foglio che si assesta; controlli gialli del gioco. Pacco assente prima della prima scoperta e poi conservato anche a lettera richiusa. Superati **50 test mirati**, **22 UI successive**, lint (warning preesistente), TypeScript, build isolata e **78 controlli browser con fixture a 320/390/1280 px**; schermate e movimento ridotto verificati. Production **`dpl_6TXjSBFekvYhbc5vrfbjMHEjSK1Y` READY** su `fanta-claus.vercel.app`, alias regolare e 237 hash verificati; solo i due file lettera modificati rispetto al rilascio precedente. Smoke home 200/API profilo anonima 401-no-store; profilo autenticato non nuovamente provato online. Nessuna modifica API/DB/dipendenze, commit o push; branch e lavoro precedente conservati. Questa revisione supera la precedente visibilità del pacco soltanto a lettera aperta. Prossimo riscontro: aggiornamento del proprio profilo; dettagli nell'audit.

**Profilo e lettera riapribile — 4 dicembre 2026, pubblicati sulla successiva richiesta dell'utente:** avatar premibile con matita, rimozione informazioni edizione/iscrizioni e nome partita; destinatario in evidenza dentro la busta aperta e comandi di chiusura/riapertura con animazione reversibile, senza nuove rivelazioni server. Conferma di persistenza, iscrizione disponibile e collegamenti con controlli di ruolo conservati. Superati **100 test mirati**, **22 regressioni UI successive**, lint (solo warning preesistente), TypeScript e build isolata; **58 controlli browser con fixture a 320/390/1280 px**, tastiera/movimento ridotto e schermate ispezionate. Vercel Production **`dpl_BdyFgKKdP5obhxCUmsTXjQhVTQZn` READY** su `fanta-claus.vercel.app`, alias senza errori e 237 hash sorgenti verificati; solo i tre file del profilo/lettera differiscono dalla produzione precedente. Smoke pubblico: home 200 e API profilo anonima 401/no-store; profilo autenticato non nuovamente collaudato online. Nessuna nuova dipendenza o modifica API/DB; nessun commit/push. Branch `codex/b01-b02`, modifiche precedenti conservate. La partita unica è una decisione UX registrata, non un nuovo vincolo DB. Prossimo riscontro: aggiornamento del proprio profilo reale. Dettagli e limiti nell'audit.

**Chiusura gestione utenti:** **388/388 test Vitest** nella suite generale, otto regressioni UI rieseguite dopo gli ultimi dettagli di layout/focus; ulteriori **16 controlli browser locali a 320/390/1280 px** con schermate ispezionate. Nuovo build isolato superato. Ultimo Production **`dpl_4VPxZ7q2gNZjk5r57bbDqXMrL21j`**, che supera `dpl_AzcQfFRBVa1wWD4kYEMcPMWXuc5q` citato sotto. API/migrazione conservano i 61 controlli funzionali online; il solo componente Utenti è stato affinato per le etichette a 320 px e il focus dopo le transizioni. Nessuna nuova fixture online dopo la pulizia; verifiche distinte nell'audit.

Ultimo rilascio confermato **READY**, alias corrente senza errori, **237 hash** confrontati e API admin anonima respinta con 401/no-store; TypeScript e diff finali regolari. Nessun blocco pendente per la sezione Utenti.

**Gestione utenti — pubblicata il 4 dicembre 2026:** sezione Utenti con ricerca/paginazione, stati account, ultimo accesso, password, partecipazioni a ufficiale/simulazioni ed eliminazione confermata. Destinatari assenti da UI/payload/RPC; protezione post-sorteggio concordata applicata nel database. Nessuna dipendenza nuova. Superati 41 nuovi test API/UI, 62 controlli DB mirati, 344 regressioni DB esistenti, TypeScript, lint (un warning preesistente) e build isolata. Eseguite prove reali con quattro identità temporanee e una simulazione autorizzate: 61 controlli funzionali, poi corretta una differenza SSR/browser nel fuso dell'ultimo accesso; 20 controlli online finali senza errori React/runtime. Fixture rimosse e 26 tabelle applicative/storiche identiche a prima delle prove. Migrazione `20261204121912_admin_users`; Vercel Production **`dpl_AzcQfFRBVa1wWD4kYEMcPMWXuc5q`** READY sul dominio corrente, 237 hash sorgenti verificati. Branch invariato, lavoro precedente conservato, nessun commit/push. Dettagli dei retry, del test storico intermittente e dei limiti nell'audit. Prossimo riscontro: utilizzo dell'admin da **Admin → Utenti**; nessuna attivazione ufficiale compresa in questo intervento.

**Blue loading e Groovy gift — revisione finale pubblicata del 4 dicembre 2026:** Blue sostituisce Waiting nella stessa posizione; Groovy compare sotto il destinatario dopo la scoperta, anche ai successivi accessi. Stellina sotto il nome rimossa. Frase scelta dall'utente ora tutta verde, con carattere e dimensione uniformi, righe bilanciate e senza ultima parola isolata; questa scelta supera la variante a due livelli. Nessuna nuova card o modifica API/DB/dipendenze. Superati lint (warning preesistente), TypeScript, build isolata, venti regressioni UI dopo l'integrazione e tredici Secret Santa rieseguite sulla versione finale; **78 controlli browser con fixture**, screenshot 320/390/1280 px e `git diff --check`. Pubblicato **`dpl_D2mnrNVq8F2Ad4kPV3Nm9m7YJa6Z`**, READY sul dominio corrente; verificati 229 hash e i due asset pubblici originali. Profilo autenticato online non nuovamente collaudato: lettura dell'endpoint personale rifiutata dal controllo automatico per possibile accesso a dati privati, senza aggiramento. Dettagli nell'audit. Nessun commit/push, branch `codex/b01-b02` e lavoro precedente conservati. Prossimo riscontro: aggiornamento del proprio profilo online.

**Profilo senza card interna — revisione pubblicata del 4 dicembre 2026:** titolo «Secret Santa» e riquadro interno rimossi nel profilo, Waiting ingrandita a 300/360 px e centrata; testo responsive contenuto nella card principale. Overflow a 320 px rilevato e corretto prima del rilascio. Superati lint (warning preesistente), TypeScript, build isolata, 20 regressioni UI e 44 controlli browser con fixture; screenshot 320/390/1280 px. Pubblicato, su autorizzazione esplicita, Vercel **`dpl_9LF5MdNpWxXnKmVA3ejVU4eoQFBD`** READY sul dominio corrente; hash di 226 sorgenti e cinque risposte pubbliche verificati via plugin. Browser online diretto limitato da EACCES; nessuna nuova verifica del profilo autenticato reale. Nessuna modifica DB, commit o push; branch e lavoro precedente conservati. Prossimo riscontro: aggiornamento del proprio profilo online. Questa revisione supera la presentazione della prima Waiting sotto; dettagli nell'audit.

**Waiting nel profilo — 4 dicembre 2026:** verificata localmente la sostituzione della lettera prima dello sblocco con `Waiting.json` in loop e frase scelta dall'utente. Apertura attuale e home conservate, nessuna nuova dipendenza o modifica API/DB. Superati lint (warning preesistente), TypeScript, build isolata, 48 test pertinenti complessivi e 36 controlli browser con fixture UI; screenshot 320/390/1280 px senza overflow. Dettagli dei retry/timeout nell'audit. Nessun rilascio, commit o push; branch e lavoro precedente conservati. Prossimo blocco: pubblicazione quando richiesta e riscontro sul profilo online.

**Tasto pausa rimosso — 4 dicembre 2026:** applicata la richiesta successiva dell'utente, con loop e movimento ridotto conservati. Un solo componente applicativo modificato; lint/TypeScript/build isolata, nove test UI e 14 controlli online superati, schermate mobile/desktop ispezionate. Pubblicato Vercel `dpl_dQxk4zjW7TK2mqMzEhTyMmH7htX8` READY sul dominio corrente. Nessun intervento DB, commit o push. Prossimo riscontro: verifica visiva dell'utente dopo aggiornamento pagina.

**Revisione del benvenuto — 4 dicembre 2026:** Babbo Natale grande e centrato in loop sostituisce la renna, logo rimosso dalla card del benvenuto e titolo natalizio sotto l'animazione. Pausa/ripresa e reduced motion, descrizione/azioni conservate. Vercel `dpl_75g4BACvTX69kqdHrQM5yzqjmvAV` READY sul dominio corrente; lint/TypeScript/build isolata, nove test UI e **31 controlli browser pubblici** superati, schermate 320/390/1280 px ispezionate. Nessuna nuova dipendenza o modifica DB, nessun commit/push. Prossimo riscontro: valutazione visiva dell'utente sulla versione pubblicata. Questa disposizione supera la prima renna sotto.

**Prima Lottie — 4 dicembre 2026:** `Reindeer.json` originale integrato nel benvenuto con player light caricato su richiesta, ciclo singolo e reduced motion. Pubblicato Vercel `dpl_HfdUVvMRhgGvyDxYCNbP57BYwo6u` READY sul dominio corrente; lint/TypeScript/build isolata, nove test UI e 18 controlli browser pubblici superati, screenshot mobile/desktop ispezionati. Nuova sola dipendenza `lottie-web` 5.13.0, audit con segnalazione preesistente cross-spawn/ESLint documentata separatamente. Nessuna modifica DB o agli stati degli iscritti; nessun commit/push. Prossime animazioni quando fornite e concordate dall'utente.

**Home e profilo — 4 dicembre 2026:** implementati accoglienza/iscrizione e stati di attesa, estrazione, disponibilità e regalo da preparare dopo la scoperta personale. Lettera spostata interamente nel profilo, dicitura «Devi fare il regalo a…», animazione originale conservata. Metadati della home senza destinatario e con apertura del solo chiamante, per ufficiale e partite condivise. Online migrazione `20261204090856_secret_santa_home_profile` e Vercel `dpl_2yde7uiqbosEpBUb22mbNaJTKzu3` READY. Superati lint/TypeScript/build isolata, 343 test applicativi, 237+33+74 controlli PostgreSQL/PGlite, bundle di conservazione e **51 controlli HTTPS con due account e una partita separati**, poi rimossi. Mobile/desktop/tastiera/reduced motion verificati; dettagli nell'audit. Nessun commit/push; ufficiale inattiva. Lottie e Fanta Claus successivi come concordato.

**SMTP risolto dall'utente — 4 dicembre 2026:** password della casella corretta, funzionamento della registrazione confermato dall'utente. Quattro account/profili reali e confermati verificati prima del collaudo. Il blocco 535 sotto è storico; reset email reale non nuovamente collaudato dall'agente.

**SMTP OVH — 4 dicembre 2026:** scelta una casella esistente dell'utente; configurazione dichiarata salvata, DNS submission coerente con `ssl0.ovh.net:465`. Partita condivisa nuovamente aperta. Prima nuova prova respinta con SMTP `535 Authentication failed` (Auth 500), da risolvere verificando credenziali e stato della casella. Nessun nuovo account creato; nessun intervento su codice/schema o deployment. Conferma iniziale e recupero restano previsti: flusso pubblico non ancora concluso. Evidenze e procedura aggiornate in audit/runbook.

**Blocco emerso nella prova pubblica — 3 dicembre 2026:** Auth restituisce `over_email_send_rate_limit` (429): quota di invio email del progetto esaurita, confermata dai log. Il precedente collaudo con link generati senza invio non verificava SMTP. Prima di proseguire con i colleghi controllare provider SMTP e quota email nel Dashboard, correggerli e verificare una registrazione/conferma reale. Partita e account conservati; nessuna modifica applicativa o remota per la sola diagnosi. Vedere audit e runbook.

**Partite condivise — 3 dicembre 2026:** implementati link unico, più account reali, iscrizione separata dall'ufficiale, ripresa dopo conferma/profilo e home essenziale senza elenco. Migrazione `20261203151019_shared_simulation_invitations`, con dati preesistenti invariati nella transazione; Vercel `dpl_J9pUjpmWtRtYLkNbjF7AACrJ2qTY` READY su **https://fanta-claus.vercel.app**. Build isolata/lint/TypeScript, 310 regressioni e 22 test nuovi, 237+33+48 controlli PostgreSQL/PGlite e bundle di conservazione superati. **70 controlli sul sito pubblico con Auth e sessioni reali**, quattro account temporanei, ciclo completo fino a rivelazione, nuovo accesso e conservazione tra partite; due adesioni HTTP parallele con una sola membership. Rimossi tutti i cinque account e le due partite di collaudo: conservati un account/profilo e le due prove precedenti. Ricezione email reale non certificata; dettagli nell'audit. Nessun commit/push; ufficiale inattiva e chiusa. Prossimo passo: prova dell'utente con i colleghi. Lottie successive; B08/B09 separati.

**Password online — 3 dicembre 2026:** completata l'estensione B04 autorizzata dall'utente: email/password principale, prima password sullo stesso account, recupero e Magic Link alternativo; sessione valida riutilizzata. Migrazione remota `20261203135630_password_authentication` con conservazione transazionale delle 25 tabelle preesistenti verificate; nessuna credenziale dell'utente o dato di gioco modificato. Vercel Production `dpl_9g5kWqqScFEbPAkyveF1aSewcBnU` READY su https://fanta-claus.vercel.app. Lint/TypeScript/build, 310 test, 270 controlli PostgreSQL/PGlite, bundle cloud, 52 E2E reali isolati e 37 controlli pubblici superati. Resta non eseguita la consegna recovery a una casella reale e il ciclo positivo con account HTTPS personali; nessuna prova manuale intermedia richiesta all'utente. Branch `codex/b01-b02`, senza commit/push. Questa decisione supera il precedente requisito «senza password»; B07 e successivi invariati. Dettagli e limiti nell'audit. Primo utilizzo: scegliere la propria password dal Profilo o dal recupero; non occorre ricreare l'account.

**Avatar esclusivi — 3 dicembre 2026:** completato il sottoblocco di profilo/registrazione sui flussi esistenti: 50 PNG originali, scelta facoltativa e prima libera transazionale, cambio atomico, disponibilità e conflitti, compatibilità account precedenti. Superati lint/TypeScript/build, 278 test applicativi, 236+33 controlli PGlite, 20 controlli PostgreSQL concorrenti e 39 controlli browser con fixture, mobile/tastiera compresi. Su successiva autorizzazione applicata online `20261203114528_exclusive_avatars`, con valori delle 24 tabelle preesistenti invariati; ufficiale e iscrizioni restano inattive/chiuse. Push `879e541` su `codex/b01-b02` e rilascio Production `dpl_2XFfLmDUHL6PtxK7NQ76aCRhWLko` READY su **https://fanta-claus.vercel.app**; 112 controlli pubblici HTTP/asset/browser superati, senza mutazioni di gioco o account. Prossimo sottoblocco: accettazione del cambio dal proprio profilo online e, durante iscrizioni autorizzate, prova A/B reale. Nessuna regola B08/B09 anticipata; nessun merge su `main`.

**Estensione collaudo personale — 3 dicembre 2026:** approvata e implementata la simulazione con creatore reale + 29 fittizi, risultato nel proprio Profilo e ritorno alla gestione dal menu e dal profilo. Migrazione online `20261203094205_simulation_accounts`; 23 tabelle preesistenti (incluse Auth e prova già sorteggiata) confrontate nella transazione e rimaste invariate. Superati lint, TypeScript, **259 test applicativi / 13 file**, regressioni SQL online con account A/B/admin/anonimo e rollback di tutte le fixture, 14 verifiche di layout/focus su componenti MUI con fixture desktop/mobile. Preparata la nuova prova **Prova Secret Santa — io + 29**, ID `0b4fdf1b-4136-4679-84be-e37cb52bb265`, con 30 partecipanti totali e sorteggio non eseguito dall'agente. Versione finale Vercel `dpl_AZtsZpGmpRCHp6ukjed8es1Ei49A`; prossimo passo: chiudere iscrizioni della nuova prova, sorteggiare/sbloccare e verificare dal proprio account. Dettagli delle verifiche e dei limiti nell'audit. Nessun commit/push o attivazione ufficiale.

**B07 pubblicato online — 3 dicembre 2026:** su richiesta esplicita dell'utente, collaudo operativo su **https://fanta-claus.vercel.app** con **Supabase online**, non con fixture Docker. Migrazione cloud `20261203090346_secret_santa_and_scheduler_b07` applicata in un'unica transazione: checksum/count delle 18 tabelle preesistenti invariati. Deployment `dpl_A4UUk24XPvTUcVZoM2C31A4sBZyq` READY sul dominio, env Production verificati. Superati lint, TypeScript, 242 test applicativi, build Vercel e 38 controlli HTTP/browser sul sito pubblico; controlli DB di grant/RLS/identità admin e anonima superati, cron con run riusciti. Un account reale confermato, un profilo e un admin già presenti, preservati. Ufficiale inattiva, iscrizioni chiuse, zero assegnazioni/simulazioni create dalle verifiche. **Prossimo blocco: accesso email reale dell'utente e collaudo B07 nelle simulazioni online.** Nessun commit/push; snapshot pubblicato conservato in `.local/online-release/`. I precedenti snapshot locali sotto non definiscono la destinazione richiesta. Dettagli e limiti nell'audit/runbook.

**Ripristino login locale — 3 dicembre 2026:** riprodotto il form disabilitato con ricaricamenti continui `HMR hash mismatch`; riavviato il solo server personale con nuova cache dev, conservando cache precedente e dati. Superati 45 test auth/sessione e 22 controlli browser, incluso Magic Link reale locale → conferma → profilo admin → logout, desktop/mobile/tastiera e retry dopo errore. Nessuna modifica ai sorgenti o al cloud. Server disponibile su `http://localhost:3000`; causa iniziale dell'incoerenza cache non accertata. Dettagli nell'audit. Restante accettazione B07 invariata.

**Correzione del perimetro grafico — 3 dicembre 2026:** il restyling B07 è stato rifiutato dall'utente. Ripristinati logo, sfondo rosso, palette/font e bottoni originali; nuove schermate riallineate ai componenti e token esistenti. Funzionalità B07 conservate, nessuna modifica al backend o alle sezioni TeamBuilder/voti/classifica. Il riuso dell'identità esistente è ora esplicito nelle specifiche; B10 non è anticipato. Superati lint, TypeScript, build, 242 test applicativi e 44 controlli HTTP/SSR; home personale HTTP 200. Accettazione visiva e browser sempre dell'utente. Evidenze nell'audit.

**Correzione dal collaudo utente — 3 dicembre 2026:** risolto il `GET / 500` della home dovuto al passaggio di Next Link come funzione a MUI attraverso il confine server/client. `LinkButton` mantiene la navigazione nel client; home HTTP 200 sul server dell'utente, build isolata e 40 controlli HTTP/SSR superati. Il test ora copre le varianti anonima/account/admin. Browser sempre affidato all'utente. Per collaudare B07 usare `npm run dev:local`: il normale `dev` legge ancora il database cloud, non migrato per B07. Dettagli nell'audit; nessuna modifica remota.

**Consegna locale B07 — 3 dicembre 2026:** ripresa e conclusa l'implementazione dopo la pausa richiesta dall'utente. Disponibili account/iscrizioni, amministrazione, motore atomico, scheduler pg_cron, sblocco, rivelazione persistita/animata e simulazioni da 30 con lo stesso motore. Verifiche finali superate: **242 test applicativi / 11 file**, lint, TypeScript e build isolata; già superati **236 controlli PostgreSQL/PGlite** e **550 controlli Supabase reali** sull'attuale SQL. Aggiunte regressioni per letture UI tardive, data di programmazione in modifica, errore iniziale e comandi durante salvataggi concorrenti. Audit runtime 0 vulnerabilità; resta il rilievo dev cross-spawn già noto. **Collaudo browser finale affidato all'utente**, ancora da completare: nessun nuovo E2E eseguito alla ripresa. App personale avviata su **http://localhost:3000**, Mailpit su **http://127.0.0.1:54324**, entrambi verificati via HTTP; admin locale `admin@example.test`. Procedura nel [runbook](IDENTITY_EDITION_RUNBOOK.md#b07--collaudo-manuale-secret-santa-3-dicembre-2026). Nessun commit/push/deployment o accesso/migrazione remota; `.env.local` e modifiche preesistenti preservati. B07 implementato e verificato automaticamente sul locale, accettazione browser e rilascio ufficiale ancora pendenti; B08–B11 invariati.

**Esito del 2 dicembre 2026:** pubblicazione Vercel completata sul dominio richiesto. `main` locale/remoto e `codex/b01-b02` a `918afdc`; env Production configurati e riletti senza mostrarne i valori, deployment READY e 34 controlli HTTP/browser superati. Ufficiale inattiva e iscrizioni chiuse confermate prima/dopo le prove; nessuna email, migrazione o mutazione DB durante la verifica. Preflight locale già superato (203 test, 236 controlli DB, lint/tsc/build). Prossimo sottoblocco operativo: nuovo Magic Link reale e completamento profilo/primo admin, poi SMTP e prove cloud A/B/admin. B07–B09 e altri limiti cloud invariati; gli snapshot datati sotto precedono la pubblicazione. Evidenze e avviso dipendenza dev nell'[audit](AUDIT_REPORT.md).

**Aggiornamento operativo 30 novembre 2026:** Supabase online collegato. Inventario reale e prove isolate completati per il bootstrap autorizzato; quattro migrazioni installate in una sola transazione remota. Una ufficiale 2026 inattiva, iscrizioni chiuse, nessuna simulazione o fixture locale creata. Dati delle sette tabelle 2025 conservati e confrontati integralmente tramite conteggi/impronte; accessi applicativi ritirati con RLS/grant. L'utente ha scelto di lasciare lo storico in Supabase; backup/ripristino esterno non certificato. Esposizione `fc_api` salvata dall'utente, diagnostica cloud e home/API Next contro il cloud superate. Template/callback salvati dall'utente; primo Magic Link accettato, un account Auth creato, verifica email e profilo in attesa dell'utente. **Prossimo sottoblocco:** completamento primo admin e SMTP pubblico, quindi prove cloud A/B/admin e simulazioni dal pannello. Configurazione/deployment Vercel e gioco completo restano da completare; ufficiale non attivata. Tre avvisi GraphQL sulle letture personali richiedono revisione e verifica con identità distinte. Cronologia remota consolidata da riallineare prima di futuri push CLI: vedere [runbook](IDENTITY_EDITION_RUNBOOK.md#supabase-online-e-vercel--30-novembre-2026). Gli stati locali storici sotto non certificano il cloud completo; requisiti di gioco e B07–B11 invariati.

Baseline storica: audit del 19 novembre 2026, commit `0b21649`. **Aggiornamento B03+B04+B05, 20 novembre 2026:** nuova architettura 2026 implementata localmente e verificata con 176 test applicativi, 180 controlli PostgreSQL/PGlite e smoke SSR con stub. **B03/B04/B05 implementati, verifica integrale incompleta**; B06–B11 restano previsti. Nessuna modifica o infrastruttura remota, nessuna attivazione ufficiale. B01/B02 conservati con i propri limiti storici. Requisiti/decisioni in [PROJECT_SPEC.md](PROJECT_SPEC.md), esiti in [AUDIT_REPORT.md](AUDIT_REPORT.md), operazioni ancora necessarie nel [runbook](IDENTITY_EDITION_RUNBOOK.md).

**Aggiornamento B06, 20 novembre 2026 (prevale sullo snapshot sopra):** stack Supabase locale reale operativo, stack test separato e gestione amministrativa delle simulazioni implementata. Migrazioni, GoTrue/Mailpit/PostgREST, grant/RLS e concorrenza provati realmente sul locale. I limiti locali B03–B05 sotto sono superati dalle evidenze B06 nell'audit; produzione, baseline completa 2025 e SMTP pubblico restano da verificare. Il collaudo personale è avviabile con `dev:local`; fixture locale esplicita senza attivare l'ufficiale. Base consolidata `7939304`, sole modifiche B06 nel working tree, senza commit o push.

Stati ammessi: **previsto** (da avviare), **in corso** (attività effettivamente avviata), **implementato** (codice presente, verifica incompleta), **verificato** (criteri dimostrati). La nuova numerazione B01–B11 sostituisce quella precedente: schema dati e collaudo diventano blocchi espliciti, regali/voti/punteggi hanno un blocco dedicato, UI e Lottie sono riuniti.

## Sequenza e dipendenze

```mermaid
flowchart TD
  B01[B01 Baseline verificabile] --> B02[B02 Sicurezza e dipendenze]
  B02 --> B03[B03 Schema dati e policy]
  B03 --> B04[B04 Auth Magic Link]
  B04 --> B05[B05 Edizione 2026 e storico]
  B05 --> B06[B06 Collaudo e simulazioni]
  B06 --> B07[B07 Iscrizioni e Secret Santa]
  B07 --> B08[B08 TeamBuilder e regole]
  B08 --> B09[B09 Regali voti e punteggi]
  B09 --> B10[B10 Restyling e Lottie]
  B10 --> B11[B11 Test finali e attivazione]
  B07 -. verifica nelle simulazioni .-> B06
  B08 -. verifica nelle simulazioni .-> B06
  B09 -. verifica nelle simulazioni .-> B06
```

L'ordine indica le dipendenze principali, non un obbligo di completare tutto il tooling prima di proteggere un endpoint. B02a può partire dopo la baseline minima B01a; l'aggiornamento delle dipendenze può avere precedenza se una verifica aggiornata ne dimostra l'urgenza. La ricognizione dello schema e la valutazione dell'isolamento iniziano in B01; la progettazione completa è B03 e il collaudo operativo è B06. Nessuna migrazione va progettata su uno schema soltanto inferito.

B04 realizza identità e profilo; B05 collega la partecipazione all'edizione; B07 applica le iscrizioni e le loro chiusure. I relativi contratti vanno progettati insieme in B03, mantenendo il login degli esistenti dopo la chiusura. B06 prepara isolamento e gestione delle partite di prova, poi acquisisce progressivamente B07–B09: non può certificare voti e classifica prima che siano definite e implementate le regole. Test reali di Auth/DB servono già in B02–B05, senza attendere il pannello simulazioni.

Il TeamBuilder dipende dal sorteggio riuscito, non dallo sblocco del destinatario. D04 e D05/D08 bloccano soltanto le implementazioni che richiedono quelle regole. Analisi UX e raccolta asset possono precedere B10 senza inventare homepage o navigazione. Nessun blocco autorizza implicitamente agenti paralleli, installazioni, accessi remoti o deployment.

## B01 — Baseline e ambiente verificabile

**Priorità:** immediata. **Stato:** implementato; B01a verificato, ricostruzione DB isolata non disponibile. **Dipendenze:** ambito operativo autorizzato; materiale sanificato disponibile per le prove DB.

**Obiettivo:** rendere misurabili i fix senza dati o credenziali di produzione. Riferimenti: AUD-012, AUD-022, Q01–Q06.

**Eseguito:** Node 24.14.0/npm 11.11.1, installazione riproducibile dal lockfile aggiornato, script typecheck/test/check/build isolata/smoke, Vitest con fixture anon/A/B/admin e rete esterna bloccata. 145 test automatici e 33 controlli HTTP con Next compilato/stub locale; lint/tsc/build/audit eseguiti. Nessun CI o DB reale predisposto. **Residuo:** acquisire DDL/grant/RLS e campione 2025 sanificati, ricostruire un DB isolato reale e provare vincoli/policy/recupero. I test fake non soddisfano quel criterio di B01 completo.


- **B01a, primo sottoblocco:** rileggere route privilegiate, chiamanti e sessione; rilevare runtime e dipendenze disponibili; predisporre, nell'ambito autorizzato, baseline riproducibile e test minimi delle guard per anonimo, A, B e admin. Installare dal lock soltanto se autorizzato, senza aggiornamenti incidentali; motivare eventuali strumenti di test.
- Registrare lint, TypeScript e build con esiti distinti, verificando prima eventuali accessi remoti della build. Errori preesistenti e comandi non avviabili restano tali.
- Acquisire da una fonte autorizzata DDL, grant/RLS, vincoli e campione sanificato 2025, senza interrogare implicitamente la produzione. Preparare fixture e DB isolato per le prove pertinenti; non inventare policy mancanti.
- Inventariare configurazioni per soli nomi delle variabili, strumenti, baseline dati e risultati 2025 approvati; valutare il recupero. Definire controlli riproducibili e CI solo nell'ambito concordato, senza deployment automatico.

**Completamento:** comandi e limiti registrati; test minimi di autorizzazione eseguibili senza produzione; disponibilità/assenza di schema e fixture esplicita. B01a può chiudersi con errori preesistenti documentati se consente i test B02a; B01 completo richiede anche la ricostruzione isolata necessaria alle verifiche DB.

## B02 — Correzioni urgenti di sicurezza, integrità e dipendenze

**Priorità:** P0/P1, prima di nuova esposizione pubblica. **Stato:** implementato; verifiche applicative con fixture/stub, garanzie DB incomplete. **Dipendenze:** B01 minimo per i test; schema verificato per interventi DB, D05 per variazioni semantiche dei gifts.

**Obiettivo:** proteggere i flussi 2025 durante la transizione, senza attendere la nuova autenticazione.

**Eseguito:** B02a (guard comune, anteprima/premi protetti, reset disabilitato), B02b applicativo (identità/fasi server, API team, logout comune, difese codici), B02c indipendente dal DB (caricamento/salvataggi/receiver/errori/classifica condivisa), B02d (Next/React e transitive mirate, audit 0). Test rifiuti senza mutazioni nelle fixture, payload manipolati, errori, retry e concorrenza nel processo; formula storica preservata.

**Non chiuso:** Data API/grant/RLS e vincoli reali; atomicità di fase e scrittura e versionamento distribuito; race delete-categoria; snapshot/limite righe classifica; revoca JWT e rate limit multiistanza; E2E browser/DB/hosting; semantica gifts storici D05. Reset rimosso dal codice distruttivo, non sostituito con un nuovo reset. Nessuna modifica schema speculativa. Prima di una release pubblica completare i controlli Q pertinenti e B03/B04/B05: non usare i dati globali attuali come nuova edizione.


- **B02a, primo fix applicativo:** guard server uniforme sulle mutazioni amministrative e sul reset; proteggere awards e anteprima eliminando l'autorità dell'header owner ID. Conservare le letture pubbliche necessarie a home/profilo. AUD-001, AUD-002, AUD-004.
- **B02b:** votante dalla sessione, titolarità e finestre server; protezione squadre e Data API secondo schema/grant/RLS verificati; unificare logout e mitigare i vecchi accessi durante la transizione. AUD-003, AUD-005, AUD-006, AUD-016, AUD-017.
- **B02c:** fermare sovrascritture e false conferme, preservare campi omessi; definire e rendere coerente/atomico il reset oppure disabilitarlo con decisione esplicita. Correggere gli errori di lettura senza cambiare arbitrariamente la formula storica. AUD-008–015, AUD-018, AUD-021. Nessun reset globale per il 2026.
- **B02d:** rivalutare advisory e aggiornamento circoscritto delle dipendenze vulnerabili nell'ambito autorizzato; compatibilità Next/React/MUI/Node, distinzione runtime/tooling e verifica artefatto. Nessun `npm audit fix` automatico o versione scelta dal solo vecchio audit. AUD-007.

**Completamento:** test positivi/negativi anon/A/B/admin per ogni handler protetto; header/body manipolati senza privilegi; richieste fuori fase respinte e nessuna scrittura sui rifiuti; errori/retry/concorrenza coperti. Audit dipendenze aggiornato, segnalazioni critiche/alte risolte o applicabilità valutata con evidenze; lint/tsc/build e regressioni pertinenti registrati. Chiudere problemi soltanto sulla base dei singoli fix verificati.

## B03 — Progettazione e verifica dello schema dati

**Priorità:** alta. **Stato:** implementato e verificato su PostgreSQL/PGlite; Supabase reale e baseline completa da verificare. **Dipendenze:** catalogo legacy completo e dati di riferimento per la produzione; D03 da confermare. D02/D05 restano aperte senza bloccare il nuovo dominio separato.

**Eseguito:** tre migrazioni transazionali, nuovo dominio privato/RPC, RLS forzata/ACL minime/default sicuri, ruoli per edizione senza autoassegnazione, contenitori ufficiale/simulazione e assegnazioni riservate, quarantena delle sette tabelle senza modificare righe. CSV letti e fixture limitata ai fatti disponibili; rollback/ripristino/riapplicazione PGlite e integrità fixture dimostrati. **Residuo bloccante:** inventario completo legacy/oggetti esposti/proprietari, ripristino Supabase e prove Data API/multi-connessione. Le proposte storiche sotto sono ora implementate solo nel perimetro descritto; non sono più una limitazione documentale dell'incarico corrente.

**Obiettivo:** contratti verificabili per identità, profilo, edizione ufficiale e simulazioni, preservando il 2025. Riferimenti: T01/T02/T06, AUD-005, AUD-008, AUD-012, AUD-019, Q01–Q03.

Piano originario conservato per riferimenti; stato attuale e autorizzazione dell'incarico implementativo descritti sopra:

- Distinguere identità Auth, profilo, partecipazione all'edizione e partita di prova/ufficiale. Valutare rappresentazione e ambito dei ruoli, concessione/revoca e più amministratori; non dedurre identità da nome o owner browser.
- Modellare scadenze, chiusura iscrizioni, sorteggio, sblocco e attivazione come condizioni distinte, con invarianti server/DB. Preservare l'accesso degli account esistenti dopo chiusura.
- Valutare scoping di squadre, voti, regali/categorie, configurazioni, risultati e cache; vincoli composti e array/relazioni secondo necessità reali. Non fissare colonne o vincoli che inventino regole 2026 mancanti.
- Progettare transazione e coordinamento del sorteggio, autorizzazioni admin e proiezione del solo destinatario personale; valutare versioni/conflitti per autosave e correzioni admin.
- Definire isolamento tra simulazioni, ufficiale e storico, incluse eliminazioni; migrazione additiva, riconciliazione 2025, backup, rollback/recupero e prove su DB isolato. Nessun collegamento automatico dei vecchi owner alle email.

**Completamento:** schema e policy reali documentati; proposta con alternative e decisioni residue esplicite; matrice permessi/invarianti e piano di migrazione/recupero verificabile. Nel piano originario il blocco era documentale; l'incarico B03–B05 ha autorizzato implementazione e migrazioni locali, senza autorizzare migrazioni remote. Verifiche sullo stack Supabase e sul catalogo completo ancora necessarie.

## B04 — Nuova autenticazione Magic Link e profilo

**Priorità:** alta. **Stato:** implementato, verifiche applicative/SSR con stub; ciclo reale GoTrue/email ancora non verificato. **Dipendenze:** collaudo Supabase locale, configurazione email/URL e conferma D03. Nessun collegamento storico D02 introdotto.

**Eseguito:** Magic Link senza password UI, SSR/proxy/cookie/getUser, callback fisse e conferma esplicita, logout Supabase, profilo e avatar validati, correzione nomi da admin, codici ritirati senza due accessi paralleli. Nuova creazione account e membership separate dall'accesso esistenti; trigger DB evita l'aggiramento della chiusura via Auth diretto. **Residuo bloccante:** GoTrue/Mailpit/PostgREST reali, compatibilità guard identità/hash temporaneo, link/sessioni/browser/cross-device/SMTP pubblico e configurazioni hosting. Suite reale predisposta, tentativo fermato al preflight per CLI/daemon assenti.

**Obiettivo:** Supabase Auth Magic Link email al posto dei codici, senza password. R26-02/R26-06 e T05; il metodo non è più da scegliere.

- Registrazione autonoma senza approvazione né filtro dominio; comunicare che il link WhatsApp aziendale non è un vincolo tecnico di appartenenza.
- Profilo nome, cognome e avatar predefinito; utente modifica solo avatar, admin corregge nome/cognome. Validazioni e permessi server/DB; nessuna promozione autonoma o identità impostata dal browser.
- Verificare sessioni server/client, callback, redirect consentiti, link scaduti/riusati, reinvio, refresh/logout e apertura su browser/dispositivi diversi. Valutare librerie SSR e compatibilità correnti, motivando eventuali dipendenze.
- **Verifica esplicita email:** consegna reale Magic Link, limiti, antispam, tempi e necessità di SMTP per produzione. Confrontare opzioni e costi senza scegliere automaticamente un servizio a pagamento. Nessuna email automatica di gioco.
- Progettare con B05/B07 accesso e nuova iscrizione distinti: non bloccare indiscriminatamente le email Auth alla chiusura. Pianificare dismissione codici/sessioni legacy e associazioni storiche solo se verificate.

**Completamento:** registrazione, login, nuovo accesso e logout reali provati nell'ambiente isolato; callback e consegna email dimostrate; A/B/admin non impersonano altri né alterano ruoli/profili protetti. Test diretti API/Data API; nessuna regressione 2025. Ripetere il test di accesso dopo chiusura con B07, oltre alla verifica iniziale del contratto.

## B05 — Gestione edizione 2026 e conservazione del 2025

**Priorità:** alta. **Stato:** implementato, verificato sulle fixture locali; conservazione/recupero reali da dimostrare. **Dipendenze:** verifiche B03/B04 e backup/ripristino/integrità 2025. Nessuna interpretazione gifts storici richiesta o eseguita.

**Eseguito:** solo 2026 nelle pagine ordinarie, nessuna lista statica autorevole o query legacy dal percorso corrente; scoping tramite partita/edizione/FK e assenza di cache di gioco condivise. Seed inattivo/chiuso; comando admin di attivazione manuale distinto da iscrizioni. Legacy preservato, vecchi handler 410 e sorgenti/test B01+B02 archiviati. **Residuo bloccante:** copia Supabase ripristinata e riconciliata con 2025 reale, test transizioni/isolamento su stack completo e attivazione solo in collaudo. Nessuna attivazione ufficiale o migrazione remota eseguita.

**Obiettivo:** mostrare soltanto il 2026 e predisporre l'attivazione ufficiale manuale dopo collaudo. R26-01, D10, AUD-019.

- Implementare scoping approvato su server, DB, query, configurazioni, cache e operazioni admin. Filtri client non isolano le edizioni.
- Conservare tutti i dati 2025 senza cancellarli o sovrascriverli; migrazione additiva autorizzata, riconciliazione con campioni/risultati approvati e prova di recupero. Nessuna UI storico richiesta.
- Configurare il 2026 senza reset globale e date annuali duplicate nei sorgenti; tempistiche gestite dagli admin. Valori e fuso ufficiale restano da concordare (D06).
- Predisporre il controllo di attivazione manuale admin, inizialmente non attivo; deployment e simulazioni non attivano la partita. Questo blocco non effettua l'attivazione ufficiale.

**Completamento:** app ordinaria espone soltanto il 2026; confronti prima/dopo e recupero dimostrano conservazione 2025; cambi di ID non attraversano edizioni; configurazioni/cache isolate; controllo di attivazione verificato in collaudo.

## B06 — Ambiente di collaudo e simulazioni indipendenti

**Priorità:** fondamentale, prima della partita ufficiale. **Stato:** verificato nel perimetro iniziale B06: stack locale reale, 161 controlli diretti Supabase e 43 E2E browser, oltre alle regressioni; dettagli nell'audit. **Dipendenze:** B03–B05 per identità/scoping. Funzioni simulate estese progressivamente con B07–B09 e relative decisioni.

**Obiettivo:** più partite di prova indipendenti, accessibili soltanto agli amministratori autorizzati. R26-07, T04/T06.

**Realizzato nel perimetro iniziale:** due stack Docker separati (`fanta-claus-local` persistente e `fanta-claus-test` ricostruibile), CLI npm versionata, avvio quotidiano non distruttivo, Magic Link reale/Mailpit e admin partecipante creato dalla procedura privilegiata. Quarta migrazione: simulazioni nominate, più partite persistenti, personaggi senza Auth, configurazione iscrizioni, clock congelato e fasi derivate, versionamento con lock transazionale e cancellazione selettiva confermata. UI MUI collegata all'admin esistente. Fixture locale a scadenza per provare registrazione/profilo/iscrizione con ufficiale inattiva. Le prove dirette comprendono A/B/più admin, RPC manipolate, Data API, ruoli SQL, isolamento, revisione concorrente e conservazione delle sette tabelle legacy di fixture. Nessun servizio cloud o pagamento.

**Residuo intenzionale:** sorteggi, TeamBuilder, voti e classifica nelle simulazioni arriveranno con i servizi di dominio B07–B09. `game_now`, gate iscrizioni e adattatore roster forniscono il contesto comune; non esistono algoritmi alternativi di prova. Prima di B11 completare anche SMTP pubblico, ambiente hosting separato, catalogo/backup/restore/integrità 2025 reale e decisioni funzionali aperte. Il collaudo locale non certifica la migrazione di produzione.

Il piano originario seguente resta il riferimento per l'estensione progressiva:

- Valutare **seconda istanza Supabase e deployment di collaudo separato**, alternative, limiti e costi. Nessuna infrastruttura o servizio a pagamento scelto automaticamente; provisioning solo in un incarico autorizzato.
- Dimostrare isolamento di database, credenziali, callback Auth, configurazioni, job, cache e log rispetto alla produzione. Una preview Vercel con DB ufficiale non soddisfa il requisito.
- Creare più simulazioni con partecipanti fittizi; simulare fasi e scadenze con meccanismo da progettare, senza alterare il tempo ufficiale. Separare i personaggi fittizi dai test Auth reali, senza richiedere implicitamente una casella email per ogni personaggio.
- Ripetere i sorteggi di prova con nuovi esiti casuali validi; aggiungere squadre, voti e classifica man mano che i blocchi sono pronti. Nessuna regola di simulazione amplia i poteri sui sorteggi ufficiali dopo rivelazione.
- Eliminare una singola simulazione con controllo server/DB dell'ambito, senza toccare altre partite, storico o ufficiale; nessun riuso del reset globale.
- Tenere evidenze distinte per simulazioni funzionali e prove reali di Auth, grant/RLS, transazioni, retry e concorrenza sul DB isolato. Identità fittizie e tempo simulato non certificano la sicurezza.

**Completamento iniziale:** accesso admin verificato, più partite isolate creabili/eliminabili, nessun effetto sull'ufficiale. **Completamento complessivo prima di B11:** fasi, scadenze, sorteggio, squadre, voti e classifica simulabili con regole approvate; eliminazioni e richieste manipolate testate; test reali di sicurezza separatamente superati; attivazione ufficiale ancora manuale.

## B07 — Registrazioni, iscrizioni e Secret Santa

**Priorità:** alta, flusso critico. **Stato:** implementato localmente, verifiche applicative/DB superate; collaudo browser finale affidato all'utente e ancora da completare. Nessuna release/attivazione ufficiale. **Dipendenze:** B03–B06 e Auth reale; R26-03/R26-04/R26-06. D09 blocca solo le eccezioni rimandate, non il ciclo ordinario già approvato.

**Obiettivo:** iscritti autorevoli e sorteggio riservato, programmato e atomico.

- Chiusura iscrizioni configurabile; iscritti automaticamente nel Secret Santa e nel catalogo squadre, sostituendo la fonte hardcoded. Login degli esistenti consentito dopo chiusura; nuove iscrizioni vietate dopo sorteggio riuscito.
- Esecuzione dopo chiusura con almeno 2 iscritti. Se insufficienti, nessun risultato parziale; proroga iscrizioni e riprogrammazione da admin. Nessuna riapertura implicita dopo annullamento di un sorteggio riuscito.
- Programmazione admin e anticipo manuale con le stesse precondizioni. **Implementato pg_cron nel database**, ogni minuto, senza endpoint HTTP o upgrade del piano Vercel. Tick effettivo, retry, recupero dei ritardi e concorrenza col manuale verificati sul locale reale; esecuzione al primo minuto utile, nessuna garanzia durante sospensione del database. Installazione e verifica cloud rinviate al futuro rilascio autorizzato.
- Generare e verificare sul server un destinatario per partecipante, destinatari unici, nessuna autoassegnazione; persistere in una transazione con coordinamento e vincoli verificati. Una sequenza di insert Supabase non dimostra atomicità.
- Annullamento/ripetizione prima dello sblocco, sblocco solo manuale. Dopo rivelazione nessun nuovo sorteggio ordinario; nessuna riparazione automatica o procedura straordinaria inventata.
- Endpoint personali dalla sessione, solo proprio destinatario dopo sblocco; admin vede il proprio come partecipante e non quelli altrui. Proteggere RLS/grant, view/RPC, HTML/RSC, rete, cache e log; distinguere admin applicativo da privilegi infrastrutturali.
- Coordinare annullamento sorteggio e finestra TeamBuilder senza inventare la gestione di squadre già composte: se quel caso richiede altre regole, esplicitarle prima di implementarlo.

**Completamento:** test su 0/1/2 e insiemi più grandi, invarianti indipendenti dall'algoritmo, rollback/retry e concorrenza; confini con tempo server. Anon/A/B/admin e job falsificato senza privilegi; nessun destinatario prima dello sblocco, solo il proprio dopo; nessuna mappa altrui in rete/browser/cache/log/Data API. Login esistenti dopo chiusura e blocco nuove iscrizioni dopo successo verificati; programmazione/anticipo, proroga e ripetizione autorizzata provati in collaudo con E2E.

## B08 — TeamBuilder, persistenza e nuove regole

**Priorità:** alta. **Stato:** previsto. **Dipendenze:** B07 per partecipanti/sorteggio, B03–B06; D04 prima delle nuove regole. Punteggi trattati in B09.

**Obiettivo:** squadre persistite con feedback reali. R26-05; AUD-011, AUD-013, AUD-020, AUD-021.

- Disponibilità dopo sorteggio riuscito nella finestra programmata; controlli server/DB oltre alla UI, senza subordinare l'apertura allo sblocco dei destinatari.
- Usare gli iscritti; builder 2025 come riferimento, senza confermare 7 membri, capitano x2 o autoselezione. Definire separatamente le regole mancanti.
- Autosave di ogni modifica più «Salva squadra» per confermare il salvataggio corrente, senza bozze/conferme obbligatorie. Alla scadenza vale l'ultima configurazione persistita; stato locale in attesa distinto dal successo DB.
- Proteggere da sovrascritture, errori iniziali e cache obsolete; decidere controllo versione/serializzazione e conflitti, incluse due tab e correzioni admin. Feedback loading/saving/error/confermato e retry reali.
- Squadre incomplete ammesse con i membri presenti; comportamento senza membri ancora da definire. Dopo chiusura solo admin modifica singole squadre. Un escluso lascia un membro in meno, senza sostituzioni automatiche; il suo Secret Santa resta nella D09.

**Completamento:** regole necessarie approvate; test UI/API/DB positivi e manipolati, prima/esattamente/dopo scadenza, lettura fallita, richieste fuori ordine, più tab e admin post-chiusura. Pulsante/autosave confermano soltanto persistenza reale; squadre parziali ed esclusioni persistono al refresh; E2E in collaudo senza regressione storica.

## B09 — Regali, categorie, votazioni, punteggi e classifica

**Priorità:** alta dopo definizione funzionale. **Stato:** previsto. **Dipendenze:** B03–B08; D05/D06/D07/D08 risolte per l'ambito. Nessuna nuova formula derivata automaticamente dal 2025.

**Obiettivo:** regole approvate e verificabili, separate dal comportamento storico. Riferimenti: AUD-008, AUD-009, AUD-014, AUD-018, AUD-020, AUD-024.

- Definire regali/categorie, destinatario dei punti, voto e finestre/visibilità, classifica finale, ex aequo, pubblicazione e correzioni; chiarire i gifts storici prima di migrare o correggere.
- Esempi indipendenti dal calcolo con donatore/destinatario distinti, bonus/malus e capitano solo se confermato nel 2026; testare ex aequo e squadre incomplete con i membri presenti. Non inventare il trattamento delle squadre vuote.
- Identità dalla sessione, invarianti e tempo server/DB; retry/concorrenza sui voti e feedback reali. Contratti canonici e fallimenti espliciti sulle letture necessarie, senza risultati 200 incompleti.
- Valutare snapshot/congelamento secondo decisioni; misurare completezza query e limiti Data API prima di ottimizzare. Estendere le simulazioni con voti e classifica approvati.

**Completamento:** casi approvati superati da profilo/admin/classifica, fault injection e matrice anon/A/B/admin verificati; E2E votazione→classifica e concorrenza; simulazioni complete e storico riconciliato senza reinterpretazioni arbitrarie.

## B10 — Restyling UI/UX e Lottie

**Priorità:** dopo stabilità dei flussi. **Stato:** previsto. **Dipendenze:** contratti B04–B09 stabili, D11 e UX/UI dettagliate concordate; asset e compatibilità disponibili.

**Obiettivo:** restyling completo responsive, principalmente per smartphone. R26-08/R26-09; AUD-013, AUD-020, AUD-023, AUD-025–027.

- Definire homepage/navigazione prima di implementarle; consolidare token MUI, form, feedback e loading/error/empty, componenti condivisi per duplicazioni reali. Correzioni accessibili necessarie possono accompagnare i blocchi funzionali precedenti.
- Verificare nomi accessibili, tastiera/focus, contrasto, touch e viewport; provare MUI App Router/SSR, CSS e idratazione. Misurare rete, bundle e immagini prima di ottimizzare.
- Inventariare asset Lottie già disponibili, formati/licenze/dimensioni; scegliere un player dopo verifica API, peer dependency, renderer e versioni effettive. Motivare dipendenze e alternative; nessun pacchetto scelto ora.
- Caricamento differito, dimensioni stabili, fallback statico, movimento ridotto, pausa/cleanup ed errori. Animazioni elaborate prevalentemente Lottie; celebrazioni dopo conferma server, mai autorità su persistenza o permessi. Nessuna assegnazione segreta in asset/analytics.

**Completamento:** QA smartphone/desktop, tastiera/screen reader, contrasto e movimento ridotto; compatibilità, prestazioni e fallback Lottie verificati senza errori SSR/idratazione o spostamenti significativi. Flussi critici e test business indipendenti dalle animazioni ancora superati.

## B11 — Test finali e attivazione ufficiale manuale

**Priorità:** obbligatoria. **Stato:** previsto. **Dipendenze:** criteri B01–B10 del perimetro approvato soddisfatti, B06 completo e decisioni necessarie risolte. Eccezioni rimandate esplicitamente fuori perimetro.

**Obiettivo:** candidata verificata sul collaudo isolato, poi attivazione manuale 2026 da parte degli admin.

- Lint, TypeScript, unit/integrazione/E2E pertinenti, build e audit dipendenze aggiornato; versioni nell'artefatto e configurazione Vercel effettiva. Nessuna certificazione dalla sola assenza di advisory.
- **E2E reali critici:** Magic Link/profilo → iscrizione/chiusura → sorteggio programmato o manuale → sblocco personale → squadra/autosave/scadenza → voto/classifica approvati. Provare anche l'attivazione manuale in collaudo e il login dopo chiusura; l'ordine E2E non definisce il calendario ufficiale ancora da configurare.
- Matrici anon/A/B/più admin, privilegi manipolati, RLS/Data API, confini temporali, retry/errori/concorrenza; nessun admin legge assegnazioni altrui. Atomicità e riservatezza verificate anche fuori UI, in log/cache.
- Più simulazioni indipendenti; eliminazione di una senza effetti sulle altre/ufficiale/2025; test Auth/DB reali oltre ai personaggi fittizi. Separazione credenziali, callback, job e deployment; nessuna copia implicita di dati di produzione.
- Consegna Magic Link/SMTP, affidabilità job, conservazione 2025 e recupero backup provati. QA mobile/accessibilità/errori/prestazioni; piano di rollback/recupero e limiti noti documentati.
- Distinguere candidata verificata, eventuale deployment richiesto esplicitamente e attivazione ufficiale manuale dopo collaudo. Nessuna attivazione automatica dalle simulazioni; nessuna email automatica di gioco.

**Completamento:** criteri con evidenze, criticità bloccanti risolte o riclassificate con verifiche reali, candidata e piano operativo approvati; attivazione ufficiale manuale soltanto quando esplicitamente autorizzata. Documentare separatamente «pronta» e «attivata». Questa roadmap non autorizza commit, push, migrazioni remote o deployment.

## Gestione delle sessioni successive

Seguire [AGENTS.md](../AGENTS.md), rileggere i file reali e scegliere un sottoblocco piccolo con criteri dimostrabili. Per implementare usare un branch dedicato concordato; non cambiare branch nella sessione documentale.

Prossimo blocco consigliato: **B07 — Secret Santa**, usando lo stesso contesto di partita/roster e le simulazioni B06, con transazioni e proiezione del solo destinatario personale. In parallelo funzionale (senza implicare agenti delegati) acquisire catalogo completo e provare backup/ripristino 2025 con autorizzazione dedicata; confermare D03 prima di pubblicare. B08/B09 richiedono le decisioni su composizione squadre e punti. Branch mantenuto `codex/b01-b02`, base `7939304`, modifiche B06 non committate; nessun commit/push/deployment.
