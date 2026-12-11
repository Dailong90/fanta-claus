# B03–B07 — avvio locale, collaudo e migrazione controllata

## Countdown condiviso e home dopo la scoperta — 11 dicembre 2026

- Rilascio pubblico richiesto dopo la revisione locale. Migrazione online `20261211120719_participant_gift_delivery.sql`: cambia soltanto la lettura della scadenza ufficiale; scritture e letture simulate conservano il gate admin personale. Rollback: `supabase/rollback/participant-gift-delivery.sql`, senza cancellazione delle date.
- Applicazione con guardie transazionali sui dati di profili, partecipazioni, edizioni, partite/configurazioni, stato/roster/abbinamenti/aperture Secret Santa e scadenze: impronte invariate. Conservate anche funzione di scrittura e guardia admin. Verificata la stessa scadenza reale per ciascuno dei 33 partecipanti, payload senza destinatario e rifiuto anonimo; nessuna operazione di modifica utente durante i controlli.
- Pubblicazione del codice tramite push `main`, senza deploy manuale. Prova dell’utente: nella home titolo originale, scadenza reale, «Vai al profilo» e annuncio con card; nel profilo identità nella navbar, stessa scadenza e lettera personale. Nessuna hero squadre pubblica. Nessuna verifica browser online affidata all’agente.

## Prova Fanta: voti definitivi e categorie, 10 dicembre 2026

- Applicata con autorizzazione esplicita: `20261210221503_fanta_ballots_and_scoring.sql`; rollback: `supabase/rollback/fanta-ballots-and-scoring.sql`. Regole e controlli nuovi limitati all'admin personale anche nel database; altri admin invariati. Nessuna attivazione o scrittura su ufficiale, Secret Santa o storico. Guardie transazionali superate su altre prove, edizione/configurazione ufficiale, iscrizioni e abbinamenti; RLS/grant dei nuovi oggetti verificati.
- Schema online controllato in sola lettura: hash dei cinque corpi funzione uguali alla migrazione base, configurazione con RLS forzata e grant soltanto al proprietario; nuova tabella ancora assente.
- Controlli concordati: 72 test applicativi mirati e 52 PostgreSQL/PGlite, più TypeScript/lint e percorso locale a 320/1440 px. Dopo l'estrazione della card comune, rieseguiti i 25 test UI coinvolti; tastiera, nomi lunghi, riepilogo e ricevuta senza overflow/errori console. Sull'ultimo vincolo di isolamento: 14 test UI admin e 57 controlli DB mirati, TypeScript/lint superati. Nessuna suite generale o browser online. Il vecchio test DB Fanta è stato aggiornato alle nuove regole ma non rieseguito integralmente.
- Prima dell'applicazione remota serve autorizzazione esplicita, come da AGENTS.md. Applicare la migrazione prima del codice che richiede i nuovi campi, quindi push sul branch concordato e rilascio Git/Vercel automatico. Il vecchio client non riconosce la nuova fase `waiting_votes`: durante il breve allineamento schema/codice la prova admin potrebbe non aprirsi. Gli accessi ordinari non leggono questo Fanta privato.
- Configurare il calendario prima di comporre le squadre. Dopo il rilascio: nella propria prova, chiudere squadre, usare «Sblocca votazioni», quindi da Votazioni «Apri anteprima votazione». Tre scelte e una conferma; nessuna modifica dopo persistenza. Le simulazioni conservano l'orologio congelato e la chiusura usa quel tempo.
- Il rollback ripristina il vecchio modello modificabile e il vecchio calcolo; esportare prima le conferme e coordinare il ripristino del codice. Il collaudo completo del percorso ufficiale resta prima dell'apertura pubblica.

## Push Git e pubblicazione manuale — 10 dicembre 2026

Sito: **https://fanta-claus.vercel.app**. Progetto Vercel `fanta-claus`, team `lucas-projects-a0d9b42b`, collegato al repository GitHub `Dailong90/fanta-claus`. Branch di lavoro corrente `codex/b01-b02`, con upstream `origin/codex/b01-b02`.

Il push salva i commit su GitHub e l’integrazione Vercel avvia automaticamente il deployment: sul branch configurato per la produzione aggiorna il sito pubblico, sugli altri normalmente crea una Preview. Non aggiungere un deploy manuale alla sequenza abituale. Il branch di produzione deve essere verificato nelle impostazioni del progetto Vercel; non modificarlo né fare merge per aggirare questa distinzione.

La cartella corrente ha già il remoto e l’upstream configurati; non serve installare la CLI Vercel per fare push. Su un nuovo computer servono Git, l’accesso al repository GitHub e, per lavorare sull’app, Node 24/npm 11. Le variabili del database restano nella configurazione remota e nei file locali ignorati da Git.

**Per ogni aggiornamento:**

```powershell
Set-Location 'C:\Users\Iquadro\Documents\fanta-claus'
git status --short
git diff --stat
```

Controllare l’elenco. Se tutte le modifiche appartengono al lavoro da salvare:

```powershell
git add -A
git diff --cached --stat
git commit -m "Aggiorna il profilo Fanta Claus"
git push origin codex/b01-b02
```

Per includere soltanto alcuni file, sostituire `git add -A` con `git add --` seguito dai loro percorsi. Adattare il messaggio del commit al lavoro effettivo. Fermarsi in caso di errore di commit/push; non usare un force push per superarlo. Controllare il deployment automatico su Vercel e il suo ambiente (Production o Preview), quindi verificare il profilo da telefono sull’URL corrispondente. Una richiesta di sola verifica non autorizza push; per modifiche impattanti concordare i controlli prima di eseguirli e pubblicare. Le migrazioni database restano un’operazione separata e non vengono applicate da questi comandi: non è presente un workflow GitHub e la build applicativa è soltanto `next build`.

**Riallineamento richiesto il 10 dicembre:** Production `dpl_EVSc9uDxsQvaWBLu7p5stTtbDD7g` READY. I 268 sorgenti applicativi del pacchetto pubblicato coincidono con i file locali; il commit richiesto salva questo stato insieme a test, migrazioni sorgente, documentazione e prototipi esistenti. Credenziali e artefatti locali restano esclusi. Nessuna migrazione o scrittura DB fa parte dell’operazione Git; nessun cambio al branch di produzione Vercel è autorizzato dal solo riallineamento.

Riferimenti: [pubblicazione con Vercel CLI](https://vercel.com/docs/deployments), [collegamento del progetto locale](https://vercel.com/docs/cli/link), [integrazione GitHub](https://vercel.com/docs/git/vercel-for-github).

## Card squadra condivise — rilascio del 9 dicembre 2026

Production corrente **`dpl_2Ug4nJoZZhFb14nERZm9An1zxhou` READY**, su **https://fanta-claus.vercel.app**. Tre differenze applicative dal rilascio Fanta sotto: `TeamBuilder`, `FantaEditor` e nuova vista `TeamBuilderCards`; 251 hash sorgenti online confrontati con lo snapshot collaudato. Nessuna migrazione o variazione dei dati/configurazioni. Il recupero applicativo è il precedente deployment `dpl_4evC2dxhT1AxPfGrZm1uX75VdMZg`; non eseguire rollback SQL per questa modifica.

In **Admin → Simulazioni Fanta → prova → Squadre**, aggiungere/rimuovere un collega premendo la sua card: diventa rossa dopo il salvataggio. Sulla card scelta il pulsante regalo nomina il capitano, con nastri dorati e pacco dorato; cambiando o rimuovendo il capitano si aggiornano entrambi. Gli avatar provengono dallo snapshot della prova. **Salva squadra**, sette membri e blocchi di fase restano operativi. Il riscontro autenticato online è dell’utente; il flusso completo è stato collaudato in ambiente isolato con le vere API e PostgreSQL/PGlite. Evidenze e limiti nell’audit.

## Simulazioni Fanta private — rilascio del 9 dicembre 2026

Production `dpl_4evC2dxhT1AxPfGrZm1uX75VdMZg`, su **https://fanta-claus.vercel.app**. Migrazione sorgente `20261209113658_fanta_private_simulations.sql`, applicata come **`20261209122507_fanta_private_simulations`**, con conservazione transazionale delle righe delle 31 tabelle precedenti. Non riapplicare la migrazione né usare `db push` per uniformare le versioni. Evidenze e limiti nell’audit.

1. **Admin → Simulazioni Fanta** (`/admin/fanta`). È pronta **Prova Fanta 2026**, con 33 iscritti copiati e 19 categorie. Le prove sono del solo creatore admin e non compaiono fra le partecipazioni o le simulazioni Secret Santa.
2. Scegliere **Squadra di**, comporre la squadra e il capitano; ogni scelta attende il salvataggio DB. **Salva squadra** conferma la configurazione corrente. **Regali fatti** registra al donatore categorie applicabili e bonus/malus: vale la categoria col massimo numerico.
3. **Categorie** modifica catalogo e punti; **Votazioni** modifica nomi/punti dei tre premi e permette di provare il voto della persona selezionata. I generatori separati riempiono dati di prova soltanto se quel tipo di dato è ancora vuoto, rispettando le fasi.
4. **Calendario** configura le finestre prima dell’inserimento di squadre/voti e avanza il tempo della sola prova. **Chiudi squadre** apre i voti; **Chiudi votazioni** abilita **Pubblica classifica simulata**. La pubblicazione congela le modifiche: per ripetere il ciclo creare una nuova prova.
5. In caso di conflitto/errore, **Aggiorna** rilegge lo stato prima di altre modifiche. Per eliminare una prova servono nome e revisione correnti; nessun reset globale. Non si può attivare il Fanta ufficiale da queste schermate.

Verifiche ripetibili: `npm test`, `npm run test:db`, `npm run test:fanta:browser`; `npm run test:fanta:postgres` richiede il motore Docker locale e l’immagine `postgres:16` già disponibile, senza download/rete/volumi. Il test PostgreSQL rimuove soltanto il container con il proprio identificativo/label verificati. `scripts/prepare-fanta-migration.mjs` prepara il wrapper in `.local/fanta-work/cloud-migration.sql`; `node tests/fanta-db.mjs cloud-wrapper` verifica proprio quel wrapper su un motore isolato. `scripts/prepare-fanta-release.mjs` verifica e prepara esclusivamente i sorgenti corrispondenti al manifest browser e al baseline online, senza `.env` o fixture.

Recupero: ripristinare il deployment precedente `dpl_6LmQdWycB7NULcVS6M3DbFeWWUSi`, che ignora le nuove tabelle. Se occorre anche bloccare le RPC, applicare esplicitamente `supabase/rollback/fanta-private-simulations.sql`: conserva tutti i dati e revoca solo EXECUTE alle cinque nuove RPC authenticated. Recuperare l’accesso soltanto col build corrispondente verificato, ripristinando quei cinque grant; guardie admin/proprietario sempre necessarie. Non eliminare tabelle o dati ufficiali per ritirare la prova.

## Rilascio completato — 7 dicembre 2026

Su richiesta esplicita di pubblicazione/push, applicata soltanto la migrazione profili/lettera: sorgente `20261207092329_admin_profile_completion_letter_status.sql`, versione cloud **`20261207105724_admin_profile_completion_letter_status`**. Non riapplicarla e non sincronizzare l’intera cronologia mediante `db push`. Conteggi/impronte delle 31 tabelle applicative/storiche/Auth invariati nello snapshot transazionale `REPEATABLE READ`; nessun reset o modifica dei dati. Confermati 32 partecipanti ufficiali e configurazione invariata, inclusa la scadenza 7 dicembre alle 15:00 Europe/Rome. Dettagli e limiti nell’audit.

App corrente: **https://fanta-claus.vercel.app**, Production **`dpl_6LmQdWycB7NULcVS6M3DbFeWWUSi` READY**, commit sorgente `482b5312a3a50a63bdcb205044c0fef9d1e83c87`. Verificati 242 hash sorgenti, asset Gift originale e risposte anonime delle nuove API. Nessuna prova che modifichi account o partita reali eseguita. L’admin può usare **Admin → Utenti → Completa profilo**; l’eventuale adesione resta separata in **Partite**. L’indicatore lettera comparirà soltanto per chi ha una lettera nel sorteggio ufficiale corrente. Gift e testi della home compaiono dopo sorteggio/sblocco.

Recupero: ripristinare prima l’app precedente **`dpl_CEJJzuKNwUPjmU8YV4A8LtSPV53e`**, compatibile con le nuove RPC, e solo se necessario applicare in transazione `supabase/rollback/admin-profile-letter-status.sql`. Il rollback rimuove le nuove capacità e conserva profili completati, iscrizioni e rivelazioni; verificato nel DB isolato. Nessuna operazione di recupero è stata eseguita online.

## Profili admin e indicatore lettera — preparazione locale del 7 dicembre 2026

**Procedura di preparazione, precedente al rilascio sopra.** L’autorizzazione esplicita richiesta da `AGENTS.md` è successivamente arrivata. Non occorrono reset, nuove iscrizioni, credenziali degli utenti o modifiche della scadenza.

1. Rileggere schema, grant e definizione corrente di `fc_api.admin_users(text,integer)` sul progetto corretto; le verifiche di questa sessione hanno letto solo metadati sanificati. Conservare il lavoro e il branch esistenti. Non usare `db push` sulla cronologia cloud consolidata.
2. Solo dopo autorizzazione, applicare `supabase/migrations/20261207092329_admin_profile_completion_letter_status.sql` come migrazione singola. Contiene soltanto DDL delle tre funzioni e grant di esecuzione delle due nuove RPC, senza DML. Verificare in transazione conteggi/impronte di dominio, Auth e storico: usare uno snapshot coerente, che non scambi iscrizioni concorrenti di altri utenti per modifiche causate dalla migrazione. Non mostrare dati personali o segreti nei risultati.
3. Pubblicare l’app verificata dopo la migrazione: il server precedente ignora il nuovo campo, mentre il nuovo parser tollera la sua assenza. Nessuna route o fixture di `.local/` deve essere inclusa nel rilascio.
4. Verificare API anonime respinte e `no-store`; collaudi autenticati reali con account temporanei soltanto se espressamente autorizzati. Non completare o iscrivere l’account reale del partecipante senza una richiesta che lo identifichi e fornisca i dati corretti. Dopo il rilascio l’admin usa **Completa profilo**, quindi eventualmente **Partite** per l’adesione separata.
5. Se serve recupero, ripristinare prima l’app precedente, poi eseguire `supabase/rollback/admin-profile-letter-status.sql` in transazione. Il rollback non elimina profili, iscrizioni o rivelazioni. Migrazione e rollback sono stati verificati con un database isolato già popolato.

Verifiche ripetibili: `npm test`, `npm run test:db`, `node tests/admin-users-db.mjs`, `node tests/registration-deadline-db.mjs` e `npm run test:admin-profile:postgres`. L’ultimo comando richiede Docker e un’immagine `postgres:16` già disponibile; crea e rimuove un container identificato, senza rete, volumi, porte pubblicate o accesso ai servizi reali. Build/browser isolati e risultati della sessione sono documentati nell’audit.

## Home e profilo — 4 dicembre 2026

Versione corrente su **https://fanta-claus.vercel.app**, deployment `dpl_2yde7uiqbosEpBUb22mbNaJTKzu3` READY. L'utente conferma risolto SMTP dopo correzione della password; le indicazioni sui blocchi sotto documentano le diagnosi precedenti. Conferma iniziale mantenuta; reset email reale ancora da verificare separatamente.

La home accompagna iscrizione, attesa estrazione e attesa sblocco. Dopo lo sblocco premere **Scopri nel profilo**, quindi **Scopri il destinatario** nella scheda della propria partita: la lettera mostra «Devi fare il regalo a…». Tornando alla home compare il messaggio di preparare il regalo e dell'avvio successivo del Fanta Claus. L'apertura di un partecipante non cambia lo stato degli altri; il nome resta nel profilo. Le partite precedenti rimangono accessibili dalle rispettive schede.

Migrazione sorgente `20261204085339_secret_santa_home_profile.sql`, online `20261204090856_secret_santa_home_profile`. Applicata con controllo transazionale di conteggi/impronte di dominio, storico e Auth invariati; solo definizioni/grant delle due RPC di metadati. Non rieseguire la catena consolidata con `db push`. Per recuperare l'app si può ripristinare il deployment precedente mantenendo le nuove RPC compatibili; nessun reset/rimozione di sorteggi o rivelazioni.

## Prova con colleghi mediante link — 3 dicembre 2026

**Invio email da sbloccare:** il 3 dicembre la registrazione pubblica restituisce `over_email_send_rate_limit`, confermato dai log Auth. Controllare [Authentication → SMTP](https://supabase.com/dashboard/project/oxmvhxoozkfqrkvxgtyp/auth/smtp) e [Authentication → Rate Limits](https://supabase.com/dashboard/project/oxmvhxoozkfqrkvxgtyp/auth/rate-limits). Se è attivo il servizio integrato, configurare un SMTP personalizzato per raggiungere gli indirizzi dei colleghi; se è già personalizzato, verificare quota email Supabase e limiti del provider. Non disabilitare la conferma email. Prima di considerare disponibile il flusso pubblico verificare invio, ricezione e conferma da una casella reale. Non serve ricreare la partita.

**Mittente scelto e verifica del 4 dicembre:** casella esistente dell'utente su OVH, con conferma iniziale e recupero password mantenuti. I DNS pubblici indicano `ssl0.ovh.net:465` per submission. In Supabase: mittente e username uguali all'indirizzo completo della casella, nome «Fanta Claus», host `ssl0.ovh.net`, porta `465` con SSL/TLS, password della casella. Parametri nella [guida OVH MX Plan](https://docs.ovhcloud.com/en/guides/web-cloud/email-and-collaborative-solutions/mx-plan/email-generalities). Inserire la password soltanto nel Dashboard; non chiederla in chat e non salvarla nel repository. Dopo il salvataggio, **Rate Limits → Email** a 100/ora come configurazione proposta per il gruppo, conservando l'intervallo di 60 secondi per indirizzo; i limiti del provider restano indipendenti.

La prima prova dopo la configurazione dichiarata salvata restituisce SMTP **535 Authentication failed**: verificare l'accesso alla webmail OVH con le stesse credenziali, poi username completo e password nei campi SMTP. Se la webmail funziona e l'errore persiste dopo correzione/salvataggio, controllare stato della casella e blocchi di invio nel pannello OVH secondo la [diagnostica ufficiale](https://docs.ovhcloud.com/en/guides/web-cloud/email-and-collaborative-solutions/troubleshooting/diagnostic-advanced); non attribuire automaticamente il problema alla sola password. Configurazione e consegna non ancora certificate: completare registrazione con conferma e recupero password reali prima di chiudere il lavoro. Nessun upgrade Vercel necessario.

1. Accedere come admin sul sito pubblicato e aprire **Simulazioni**. Creare una nuova simulazione; conservare **Partecipo anch’io** per partecipare.
2. Aprire le iscrizioni, impostare la scadenza, salvare. Per colleghi reali lasciare l'orologio reale.
3. **Crea link d’invito**, poi **Copia link**, oppure copia dal campo con la tastiera. Condividere il link; non generare fittizi se la prova usa soltanto persone reali.
4. I colleghi si iscrivono dal link: account, conferma email, profilo, home della partita. Controllare **Partecipanti iscritti** nella gestione.
5. Premere **Ricarica stato** per aggiornare gli iscritti; chiudere le iscrizioni, salvare, sorteggiare e sbloccare. Dalla home **Scopri nel profilo** conduce alla propria lettera; ciascuno vede solo il proprio risultato nel profilo.

Le partite restano in Simulazioni e nel profilo. Dopo uno sblocco creare una nuova partita per una nuova estrazione, riutilizzando gli account. Lottie successive da `public/assets/animation`.

Sorgente `20261203144035_shared_simulation_invitations.sql`, online `20261203151019_shared_simulation_invitations`. Per recupero preferire correzioni in avanti: dopo l'ingresso di più utenti la vecchia PK su `game_id` non può essere ripristinata senza perdere dati. Si possono sospendere le nuove adesioni chiudendo la singola prova. Nessun reset globale. Conferma Auth senza invio e ricezione reale delle email restano evidenze distinte.

## Password e accessi successivi — 3 dicembre 2026

Pubblicazione completata: Vercel Production `dpl_9g5kWqqScFEbPAkyveF1aSewcBnU`, READY su **https://fanta-claus.vercel.app**. Migrazione cloud `20261203135630_password_authentication`, da sorgente `20261203133018_password_authentication.sql`; 25 tabelle preesistenti invariate. Snapshot locale `.local/password-release/`, 207 file verificati, senza commit/push. Evidenze: 310 test, 270 controlli DB, bundle cloud, 52 E2E isolati e 37 controlli pubblici.

L'accesso principale è ora email/password; il Magic Link resta disponibile. Account esistente già collegato: Profilo → «Imposta o cambia password». Account scollegato o password dimenticata: Accedi → «Password dimenticata?» → email → imposta password. La procedura conserva il medesimo account/profilo/ruolo e non iscrive nuovamente al gioco. Non è impostata una password dall'operatore sul conto dell'utente.

Il recupero cloud conserva il template email Supabase già configurato: il callback supporta il flusso PKCE standard nel browser che ha richiesto il recupero. Non serve cambiare callback, credenziali, provider o SMTP per usare questo percorso. Il template recovery diretto versionato è attivo nella configurazione locale; la sua eventuale installazione cloud non è implicita nella migrazione SQL. Non interpretare il test locale Mailpit come prova della consegna del provider pubblico.

Verifiche ripetibili: `npm run build:isolated`, poi `node scripts/test-password-local.mjs` con Docker disponibile. La suite ricostruisce esclusivamente `fanta-claus-test`, avvia la build Next su 3100, prova password/registrazione/recupero/email e sessioni A/B/admin e arresta lo stack test. Non coinvolge `fanta-claus-local`, account personali o cloud. Il template di collaudo contiene entrambe le forme del link per esercitare anche quello predefinito cloud. Nessun token, password o stato autenticato è scritto negli artefatti di verifica.

Migrazione sorgente `20261203133018_password_authentication.sql`: acquisire prima DDL/ACL correnti; la variante di rilascio confronta conteggi/impronte di tutte le tabelle di dominio e storico, incluso `auth.users`, nella stessa transazione. Non eseguire un `db push` globale: le cronologie precedenti cloud/locali sono consolidate diversamente. Nessun dato va cancellato o rigenerato. Recupero del rilascio: ripristinare l'app precedente mantenendo il guard compatibile con le password. Dopo la prima password impostata **non ripristinare il vecchio guard**, che ne cancellerebbe l'hash alle successive operazioni Auth. Nuove versioni SDK richiedono anche la regressione del callback recovery reale.

## Avatar esclusivi — 3 dicembre 2026

Migrazione online autorizzata `20261203114528_exclusive_avatars`, sorgente `20261203105558_exclusive_avatars.sql`. Non rieseguire la catena consolidata con `db push`. Catalogo privato e chiave generata UNIQUE: i quattro ID precedenti restano salvati e riservano il PNG equivalente. Un profilo esistente, dati delle 24 tabelle preesistenti conservati; nessuna iscrizione aperta. Bundle con guardie in `.local/avatar-work/cloud.sql`. Versione disponibile su **https://fanta-claus.vercel.app**: deployment `dpl_2XFfLmDUHL6PtxK7NQ76aCRhWLko`, commit applicativo `879e541` pubblicato dal branch `codex/b01-b02`.

Prova online: accedere al proprio Profilo → **Cambia avatar**, verificare selezione corrente e occupati → scegliere un disponibile → **Salva avatar**. Immagine aggiornata dopo successo, invariata dopo refresh/logout/nuovo accesso; nome e cognome senza campi modificabili. Nei nuovi account, **Automatico** è la scelta iniziale; prima libera assegnata soltanto al salvataggio. Le iscrizioni restano distinte dal profilo e non vanno aperte implicitamente per questa prova. Il catalogo è riservato ai profili reali, i fittizi non lo occupano.

Verifiche ripetibili: `npm test -- --maxWorkers=2`, `npm run test:db`; `npm run test:avatars:postgres` usa un nuovo container PostgreSQL 16 senza rete/porte/volumi da immagine locale già presente, lo verifica tramite etichetta e lo elimina al termine. Non resetta il collaudo personale né usa il cloud. Browser isolato con fixture: screenshot e runner in `.local/avatar-work/`; non sostituisce le sessioni reali HTTPS A/B.

Recupero: prima del commit una qualsiasi violazione delle guardie annulla tutta la transazione. Una migrazione con duplicati fallisce senza riassegnare profili. Dopo nuove assegnazioni numeriche conservare schema/catalogo e correggere l'app in avanti: la vecchia versione accetta soltanto quattro ID e non è un rollback compatibile. Non eliminare profili, non usare il rollback totale identity sul cloud; eventuale ripristino dati richiede procedura e autorizzazione dedicate. Il dump/restore provato riguarda fixture isolate, non certifica un backup di produzione.

## Prova dal proprio account, online — 3 dicembre 2026

Nuova prova già preparata: **[Prova Secret Santa — io + 29](https://fanta-claus.vercel.app/admin/simulazioni/0b4fdf1b-4136-4679-84be-e37cb52bb265)**. Contiene l'account admin reale esistente e 29 fittizi. Iscrizioni impostate aperte con scadenza a un'ora dalla preparazione; nessun sorteggio o sblocco eseguito dall'agente su questa partita.

1. Nella nuova prova, togliere **Iscrizioni aperte** e premere **Salva configurazione**.
2. **Avvia sorteggio → Conferma**: attesi 30 assegnazioni, 30 destinatari distinti, 0 autoassegnazioni.
3. **Sblocca risultati → Conferma**.
4. **Vai al mio profilo**: nella scheda della simulazione, premere **Scopri il destinatario**. Ricaricamento e nuovo accesso devono conservare il destinatario già rivelato.
5. **Gestisci simulazione** riapre la stessa prova. Il menu admin **Simulazioni** riapre sempre l'elenco persistito, indipendentemente dalla pagina di provenienza.

Per ulteriori prove: menu **Simulazioni**, nome e **Partecipo anch’io** selezionato → **Crea simulazione**; aprire le iscrizioni con scadenza futura e generare i **29 partecipanti fittizi**. Togliendo la spunta alla creazione rimane la prova ordinaria con 30 fittizi. La prova precedente `9d108d22-52f6-472b-a074-4657ab7e0dd6` è conservata con i suoi 30 sorteggi; non viene riaperta né modificata. Il proprio profilo nell'ufficiale resta separato dalle schede delle simulazioni.

Migrazione cloud `20261203094205_simulation_accounts`; sorgente versionata `20261203093246_simulation_accounts.sql`. Snapshot e manifest del nuovo rilascio in `.local/simulation-accounts-release/`. Non ripristinare il vecchio `game_roster` o cancellare `simulation_accounts` dopo un sorteggio con account reali: la membership è necessaria a interpretare i destinatari persistiti. Un recupero richiede conservazione di schema/dati e correzione coordinata dell'app; nessun rollback totale locale sul cloud.

## Percorso operativo corrente: online — 3 dicembre 2026

**Aprire https://fanta-claus.vercel.app.** L'utente ha confermato Supabase online per tutte le prove e autorizzato migrazioni/pubblicazione. Le istruzioni Docker e le precedenti consegne locali sotto restano riferimenti storici; non sono l'ambiente da usare per il collaudo richiesto.

- Accesso con la propria email reale già verificata. Sul cloud esistono un account, un profilo e un admin dell'edizione, preservati. Non usare `admin@example.test` o Mailpit: appartengono esclusivamente alle fixture locali.
- Dopo l'accesso, aprire **Amministrazione 2026 → Simulazioni**. Il percorso di prova B07 descritto sotto (crea simulazione, genera 30 fittizi, chiudi iscrizioni, sorteggia, sblocca e apri il profilo fittizio) ora usa il database online. Non attivare l'edizione ufficiale per provare le simulazioni.
- Deployment Production `dpl_A4UUk24XPvTUcVZoM2C31A4sBZyq`, dominio assegnato e verificato; env server dello stesso progetto Supabase e callback origin HTTPS esatto. Le due migrazioni B07 sono applicate come unico bundle cloud `20261203090346_secret_santa_and_scheduler_b07`. Il bootstrap remoto precedente rimane `20261130164413`: non rieseguire in blocco i file locali con CLI.
- Superati 38 controlli HTTP/browser sul sito pubblico, inclusi campi attivi, reload, desktop/mobile/tastiera, errore/retry intercettati e protezioni anonime. Nessuna email reale inviata nella verifica: la consegna alla casella e il completamento della sessione HTTPS sono da provare dall'utente. Nessun token o sessione reale acquisito dall'agente.
- Snapshot dei 145 sorgenti pubblicati, manifest con hash e SQL applicato in `.local/online-release/`. Pubblicazione diretta tramite plugin Vercel dal working tree: Git non è stato committato o pushato. Per un recupero applicativo, il deployment precedente è `dpl_6UCYwuaJBjbneRvkcgMjRsizxdrR`; conservare le nuove tabelle e i dati e non usare il rollback totale `identity-local.sql` sul cloud. Eventuali interventi DB correttivi richiedono inventario aggiornato; non eliminare le assegnazioni dopo il collaudo.

La transazione di rilascio ha verificato l'invarianza di tutte le 18 tabelle preesistenti, compreso lo storico 2025; non è un backup esterno ripristinabile. Ufficiale ancora inattiva, iscrizioni chiuse, nessun sorteggio programmato. Dettagli e rilievi advisor nell'audit.

## B07 — collaudo manuale Secret Santa, 3 dicembre 2026

Il modulo nuovo e le due migrazioni sono soltanto locali. Vercel e il progetto Supabase online conservano il deployment/schema precedenti; non usarli per collaudare B07 prima di una futura migrazione/pubblicazione esplicitamente autorizzata. Il server personale cloud sulla porta 3003 non è il collaudo isolato. `.env.local` è preservato: i comandi sotto forzano il loopback in memoria.

**Comando per B07: `npm run dev:local`.** `npm run dev` segue invece il database configurato in `.env.local`, attualmente remoto. Se è già in esecuzione sulla porta 3000, fermarlo con Ctrl+C prima di avviare lo stack locale. La pagina bianca segnalata nel collaudo è stata corretta nel codice; non occorre cancellare dati o modificare gli env.

Avvio personale persistente (Docker Desktop con Linux containers):

```powershell
npm run db:local -- start dev
npm run db:local -- migrate dev
npm run local:prepare
npm run dev:local
```

App **http://localhost:3000**, email locali **http://127.0.0.1:54324**, Studio locale **http://127.0.0.1:54323**. L'avvio ordinario non cancella dati né attiva l'ufficiale. `local:prepare` abilita la finestra locale e prepara esclusivamente l'admin di fixture `admin@example.test`, con Auth reale; nessun admin remoto aggiunto. Se server/fixture risultano già avviati nella consegna, aprire direttamente app e Mailpit. Il collaudo browser è a carico dell'utente per sua richiesta del 3 dicembre.

**Consegna del 3 dicembre:** ambiente personale già avviato, app/API e Mailpit raggiungibili. Non occorre ripetere la preparazione; aprire direttamente i due indirizzi e seguire il percorso sotto. Se il processo viene arrestato, `npm run dev:local` conserva la partita e la riapre senza reset.

### Accesso, profilo e iscrizione

1. In una finestra privata aprire la home e «Accedi con la tua email». Per l'admin locale usare `admin@example.test`, «Ho già un account», inviare il link. In Mailpit aprire l'ultima email di quella casella e seguire «Conferma e accedi» nello stesso browser. Nessuna password né link/token da copiare nei log.
2. In un altro profilo browser registrare `utente.a@example.test`, aprire la relativa email Mailpit, inserire nome/cognome/avatar e salvare. Verificare che il profilo non equivalga ancora all'iscrizione; premere «Iscriviti al 2026». Ripetere per `utente.b@example.test`.
3. Ricaricare: avatar/iscrizione persistono. Provare cambio avatar; nome/cognome non sono modificabili dall'utente. Dall'admin aggiornare l'elenco e correggere un nome tramite «Modifica».

### Simulazione completa con 30 fittizi

1. Admin → «Gestisci simulazioni» → nome → «Crea simulazione».
2. Configurare una chiusura futura, selezionare «Iscrizioni aperte» e salvare. «Genera 30 partecipanti» crea l'intero roster; verificare lista e totale 30.
3. Deselezionare «Iscrizioni aperte» e salvare. Impostare data/ora futura del sorteggio e «Programma sorteggio», oppure «Avvia sorteggio» e confermare. Per provare davvero il job scegliere un orario prossimo, lasciare il browser chiuso e tornare dopo il primo minuto utile.
4. Verificare 30 assegnazioni, 30 destinatari distinti e zero autoassegnazioni. Prima dello sblocco, «Apri profilo» deve mostrare attesa e nessun destinatario.
5. Prima di sbloccare, provare «Annulla sorteggio» e confermare: assegnazioni eliminate, iscrizioni ancora bloccate. Eseguire di nuovo il sorteggio.
6. «Sblocca risultati» e confermare. «Apri profilo» di un fittizio → «Scopri il destinatario»: apertura del biglietto, nome/cognome/avatar; «Mostra subito» interrompe solo l'animazione. Ricaricare: il nome è già disponibile. Provare altri fittizi, smartphone/tastiera e preferenza movimento ridotto del sistema/browser.
7. Creare una seconda simulazione indipendente. Eliminare la prima con conferma del nome: la seconda, l'ufficiale e lo storico devono restare invariati. L'eliminazione cancella soltanto i dati di quella simulazione.

### Ciclo degli utenti reali, soltanto sul locale

Con gli account A/B iscritti, admin → chiusura iscrizioni → sorteggio → verifica attesa nei profili → sblocco → scoperta personale. Nessuna mappa nel pannello admin; l'admin usa il proprio profilo per il proprio risultato. Provare logout e nuovo Magic Link dopo la chiusura: accesso consentito, stesso destinatario e nessuna animazione obbligatoria. Una nuova registrazione/iscrizione deve essere respinta. Non attivare l'edizione remota.

Il primo sorteggio riuscito blocca definitivamente il roster di quella partita, anche dopo annullamento. `local:prepare` rifiuta di riaprire una partita bloccata. Per ripetere più cicli usare nuove simulazioni; nessun reset del database personale è introdotto.

### Controlli automatici e recupero

`npm run lint`, `npm run typecheck`, `npm test -- --maxWorkers=1`, `npm run test:db`, `npm run build:isolated`. `npm run test:local` ricostruisce esclusivamente **fanta-claus-test** (porte 55321–55324) e verifica anche B07 con Auth, RLS/ACL, concorrenza e cron reali: non eseguirlo sul database personale o cloud. Il runner `npm run test:e2e` è aggiornato ma il collaudo browser finale non viene eseguito dall'agente dopo la richiesta dell'utente.

Job locale: `fanta-claus-secret-santa`, una verifica al minuto. Monitorare i run nello Studio/Cron; l'admin mostra un errore sintetico e il prossimo tentativo resta automatico. I ritardi per sospensione/indisponibilità DB vengono recuperati alla ripresa; non è promessa puntualità al secondo. Nessun segreto cron da configurare su Vercel. Il rollback locale protetto rimuove soltanto questo job; un futuro intervento remoto richiede inventario aggiornato, riallineamento della cronologia cloud già consolidata, backup e autorizzazione dedicata. Non applicare automaticamente tutte le migrazioni locali al progetto online.

Consegna email pubblica/SMTP e applicazione cloud delle nuove migrazioni restano fuori dalle prove locali. Le email di questo collaudo sono intercettate da Mailpit e non raggiungono caselle esterne. Per arrestare Next usare Ctrl+C nel suo terminale; per fermare lo stack personale `npm run db:local -- stop dev` (dati conservati).

**Aggiornamento del 2 dicembre — pubblicazione completata:** `main` locale/remoto e `codex/b01-b02` allineati a `918afdc`, con aggiornamento fast-forward senza nuovi commit. Configurate e rilette le tre variabili soltanto in Vercel Production: `SUPABASE_URL` e `SUPABASE_PUBLISHABLE_KEY` corrispondono a `.env.local`; `APP_ORIGIN` usa il dominio HTTPS. Nessun valore riportato nei log o nei documenti; `.env.local` preservato. Deployment `dpl_6UCYwuaJBjbneRvkcgMjRsizxdrR` **READY**, dominio `https://fanta-claus.vercel.app` assegnato. Superati 34 controlli HTTP/browser Edge: home 2026, API edizione, login idratato, callback HTTPS senza codice, protezioni anonime e mobile; zero errori browser, richieste fallite o asset mancanti. **Ufficiale inattiva, iscrizioni chiuse, fixture assente**, anche dopo le prove. Invio form intercettato nel browser: nessuna email inviata o scrittura DB. Restano nuovo Magic Link reale, conferma/profilo/primo admin, SMTP e prove cloud A/B/admin. Mantenere Site URL e callback esatte HTTPS; non riutilizzare i link precedenti né attivare l'ufficiale. Gli snapshot datati sotto conservano la storia delle prove locali/cloud.

## Supabase online e Vercel — 30 novembre 2026

Destinazione richiesta: progetto Supabase online esistente e hosting Vercel. **Collegamento e modello 2026 operativi; home e API verificate contro il cloud.** URL e chiave pubblica sono nel `.env.local` ignorato da Git. Il progetto `fanta-claus` è `ACTIVE_HEALTHY`, PostgreSQL 17.6.1.054. Auth risponde con provider email e conferma abilitati. Dopo il bootstrap autorizzato e il salvataggio manuale degli schemi Data API da parte dell'utente, `npm run check:supabase` supera tutti i controlli preliminari: edizione 2026 inattiva/iscrizioni chiuse, letture personali e amministrative negate all'anonimo.

La verifica HTTP di una copia isolata dell'app compilata in questa sessione restituisce: `/` e `/login` 200, `/api/edition` 200 con contratto valido, `/profilo` anonimo 307 verso `/login`, `/api/admin/simulations` anonima 401. Il processo temporaneo sulla porta 3026 è stato arrestato. Next ha poi rilevato il server personale Fanta Claus già attivo su **http://localhost:3003**, verificato realmente con home e API edizione HTTP 200; non è stato interrotto. Le porte 3000/3001 servono altri progetti. `.env.local` ora usa `APP_ORIGIN=http://localhost:3003`; callback locali da configurare sulla stessa porta. Un tentativo di avvio separato su 3002 è terminato per il lock Next, senza lasciare un secondo server. Il solo salvataggio degli schemi non richiede un riavvio Next; un cambio env sì, se il server non lo ricarica automaticamente.

L'utente ha confermato il salvataggio delle callback locali 3003/Vercel e dei template Confirm signup/Magic Link nel Dashboard. Eseguita una sola richiesta `signInWithOtp` per il primo account indicato, con ritorno a `http://localhost:3003/auth/confirm`: accettata senza errori. Verificati creazione di un account Auth non ancora confermato e consumo dell'autorizzazione monouso DB. Nessun token/link/sessione acquisito o salvato; la conferma email e il profilo spettano al proprietario della casella. Nessun ruolo amministratore ancora assegnato. Dopo verifica email e profilo, l'operatore può usare la procedura privilegiata sotto. Non reinviare automaticamente il link: attendere la prova dell'utente o un errore concreto.

Restano consegna/conferma e accesso email reale, primo admin, prove cloud A/B/admin e simulazioni dal pannello, env/deployment Vercel. Impostazioni salvate dichiarate dall'utente, senza lettura amministrativa indipendente: il plugin non gestisce Auth/SMTP e manca il runtime UI. SMTP pubblico per tutti i partecipanti non certificato dal solo invio accettato alla prima casella. B07–B09 rimangono da implementare.

### Modulo bloccato su «Caricamento…»

**Nuova evidenza del 3 dicembre, locale B07:** riprodotto anche in Edge pulito un ciclo di ricaricamenti Next con `HMR hash mismatch`; i soli HTTP 200 e il ricaricamento del browser non lo risolvevano. Ripristinato il server fermando i processi Next del solo repository sulla porta 3000 (IPv4 e IPv6), archiviando `.next-local` in `.local/next-local-before-login-recovery` e riavviando il solo ambiente locale con cache nuova. Il primo arresto del server IPv4 non era sufficiente. Nessun reset DB o modifica env. Server personale lasciato attivo su `http://localhost:3000`: 22 controlli browser superati, compreso Magic Link reale locale, conferma, profilo admin e logout, senza errori runtime/reload HMR. Screenshot/script in `.local/`, evidenze e limiti nell'audit. Il motivo iniziale dell'incoerenza non è accertato. In caso di recidiva acquisire l'errore HMR e controllare entrambi gli ascolti della porta prima di intervenire; non attribuirlo automaticamente al browser dell'utente. La nota del 2 dicembre sotto resta uno snapshot distinto.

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
