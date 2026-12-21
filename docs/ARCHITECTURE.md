# Fanta Claus — architettura rilevata

**MVP ufficiale — 18 dicembre 2026:** la migrazione `20261218110647_official_mvp.sql` aggiunge un helper privato e un trigger allo snapshot dei punteggi; la RPC di stato segnala da ricalcolare gli snapshot precedenti privi di MVP. Gli snapshot esistenti non sono modificati dalla migrazione. I dati dei vincitori restano nel risultato privato; nessun accesso client diretto. Verifiche locali con rollback passate e dati ufficiali invariati dopo l'applicazione.

**Calcolo ufficiale — 18 dicembre 2026, pubblicato:** migrazione `20261218104807_official_scoring.sql` applicata; funzioni interne, vincolo sui valori base interi e snapshot protetto. Le RPC admin di avvio e stato non restituiscono i risultati. Il calcolo usa voti ufficiali chiusi, registra i premi ex aequo e rileva modifiche ai dati sorgente mediante impronta; i lock coordinano configurazione, voti e registro. Passati test PostgreSQL Docker con rollback, una prova di calcolo simultaneo a una correzione annullata, TypeScript e 13 controlli mirati UI/API; verifica visiva non provata. Dopo la migrazione dati ufficiali invariati e nessun calcolo eseguito. Anteprima e pubblicazione sono separati.

**Secret Santa privato — 18 dicembre 2026:** `/admin/secret-santa` è dinamica e verifica l'account personale e il ruolo admin; la RPC `fanta_official_secret_santa_admin_reveal` applica le stesse guardie e richiede rosa non vuota, abbinamenti, profili e registrazioni completi prima di restituire i nomi. Nessun dato è incluso nel registro ordinario. Test PostgreSQL transazionali su Docker e test della pagina passati; migrazione `20261218085845_official_secret_santa_admin_reveal.sql` applicata online su autorizzazione. Confronti delle impronte aggregate prima e dopo hanno confermato invariati 33 abbinamenti, 33 partecipanti, 24 squadre, zero registrazioni e configurazione ufficiale; accesso anonimo e service role alla funzione negato. Il rollback SQL dedicato non è stato provato separatamente.

**Percorso Fanta Claus ufficiale — migrazione online del 14 dicembre 2026, apertura affidata all'admin:** la migrazione additiva `20261214225212_fanta_official_teams.sql` definisce `fc_private.fanta_official_config` e `fc_private.fanta_official_teams`, separati da `fc_private.games` (Secret Santa) e dalle `fanta_*` di prova. Il solo collegamento al Secret Santa ufficiale è `source_game_id`: le RPC leggono la `secret_roster` già estratta e i profili, senza leggere destinatari o scrivere dati Secret Santa. La configurazione non ha una scadenza iniziale; la prima scrittura admin della data apre la selezione, e il tempo DB la chiude. `fanta_official_me` restituisce rosa e sola squadra propria; `fanta_official_save_team` ricava l'owner dalla sessione verificata e valida appartenenza, sette membri massimi, capitano, revisione e deadline sotto lock. La riga vuota è una tombstone non partecipante che conserva la revisione contro salvataggi obsoleti. `fanta_official_admin` restituisce all'admin stato e composizioni, `fanta_official_set_deadline` modifica la scadenza con revisione. Tabelle private con RLS forzata e senza grant diretti; RPC limitate ad `authenticated`, con gate interno per gli admin. API `/api/fanta/team` e `/api/admin/fanta-official` usano cache `no-store`; la UI ufficiale riutilizza le superfici della prova senza accedere alla sua API. Il calcolo ufficiale non è ancora implementato: dovrà escludere squadre senza sette membri e capitano. Il progetto online ha 33 iscritti, 33 assegnazioni Secret Santa, zero configurazioni e zero squadre ufficiali dopo l'applicazione. Un controllo transazionale con rollback ha verificato apertura, salvataggio di sette colleghi con capitano, rifiuto non admin e revisione obsoleta, senza lasciare dati di prova. Un eventuale rollback applicativo ripristina il deployment precedente e conserva tabelle e squadre, senza cancellazioni.

**Countdown ai partecipanti — 11 dicembre 2026:** `SecretSantaTitle` riusa lo stile originale nella home ufficiale e nel benvenuto. Home e profilo leggono la stessa `gift_delivery_status`; nuovo GET `/api/profile/secret-santa/delivery`, autenticato e no-store, senza parametri. La migrazione `20261211120719_participant_gift_delivery.sql`, applicata online nel rilascio approvato, estende la sola lettura ufficiale all’identità verificata presente nelle partecipazioni 2026. Letture simulate e scritture conservano il gate precedente, senza grant diretti alle tabelle o dati del destinatario nel countdown. Rollback dedicato ripristina la lettura admin senza eliminare configurazioni. Il profilo senza anteprima squadra riusa la navbar rossa con identità, mantenendo countdown e lettera nello stesso contenitore. Verificata online la lettura dei 33 partecipanti e il rifiuto anonimo; guardie transazionali confermano invariati i dati esistenti, la funzione di scrittura e il gate admin. La data proviene soltanto dalla configurazione reale già salvata; nessun dato della fixture locale è importato.

**Collegamento fasi → home/profilo — 11 dicembre 2026:** `availableFantaPreview` riusa il gate personale e la lettura privata esistente. Dopo un comando Fanta persistito, il Route Handler salva per quell'account il cookie HttpOnly `fc_fanta_preview`; la selezione è accettata soltanto se presente nell'elenco delle prove del creatore, altrimenti si ripiega sulla più recente. Nessun valore del cookie autorizza accessi. `FantaEditor` invalida la cache del router dopo il salvataggio. Home ufficiale/condivisa sostituiscono il solo annuncio Fanta con fase e azioni correnti; senza partecipazione ufficiale la home admin mostra direttamente la prova. Il profilo deriva formazione, lock e scoperta dalla stessa fase; cambio fase/prova reimposta la scoperta. Anteprime risultati/classifica conservate, nessuna modifica a calcolo, RPC o schema remoto.

**Prova votazioni — 10 dicembre 2026, migrazione applicata:** `/profilo/votazioni?prova=<uuid>` usa lo stesso gate admin personale e la prova privata del creatore; il parametro identifica una prova, senza autorizzare accessi. Tre scelte locali, riepilogo e comando `ballot` atomico sulla RPC già protetta. Migrazione `20261210221503_fanta_ballots_and_scoring.sql`: sblocco manuale nella configurazione, conferme in `fc_private.fanta_ballots` con RLS forzata e nessun grant diretto; revisione/lock esistenti, finestra server e blocco dopo conferma anche sul vecchio comando singolo. `fanta_preview_enabled` limita le nuove regole al creatore admin personale già autorizzato: soltanto le sue prove usano voti confermati e bonus massimo + malus minimo; le altre mantengono massimo numerico e voti modificabili. Snapshot delle sue prove già pubblicate conservato prima della sostituzione. Le RPC precedenti delegate sono spostate nello schema privato e private dei grant esterni. Rollback in `supabase/rollback/fanta-ballots-and-scoring.sql`; conservare le conferme prima del rollback, che ripristina il vecchio modello modificabile. Migrazione applicata con guardie transazionali su altre prove, configurazione ufficiale, iscrizioni e abbinamenti: invariati; verificati RLS e grant dei nuovi oggetti.

## Navigazione Profilo / Regole — 10 dicembre 2026

Per il solo account già abilitato all’anteprima, `ProfileRulesView` riceve dal render autenticato del profilo anche il regolamento. Dal 14 dicembre categorie, malus e speciali provengono dal catalogo consultabile `src/app/profilo/regole/rulebook.ts`, trascritto dal file di regole 2026 fornito dall’utente; soltanto i premi delle votazioni usano ancora la prova personale già letta. Questo catalogo descrive il regolamento e non governa il motore dei punteggi. Il passaggio tra le due viste usa la History API integrata nel router Next e non ripete le RPC; `Activity` conserva lo stato del profilo. Restano URL, link apribili in un’altra scheda, cronologia, focus e posizione di scorrimento. L’accesso diretto a `/profilo/regole` conserva la pagina server protetta; il ritorno diretto precarica il profilo. Nessuna modifica ad autenticazione, API o database.

## Consegna regalo persistita per partita — chiarimento del 10 dicembre 2026

La nuova tabella `fc_private.gift_delivery` associa deadline opzionale, revisione e ultimo request ID alla PK/FK `games.id`, con cancellazione in cascata della sola configurazione quando si elimina una simulazione. RLS forzata e zero grant diretti anche a service role; nessuna modifica alle tabelle precedenti o data preimpostata. Due RPC pubblicate in `fc_api`, con execute soltanto ad authenticated, chiamano helper privati senza grant client. Guardie interne: sessione verificata, UUID di Luca già autorizzato al collaudo, ruolo admin 2026 e risoluzione della partita tramite `secret_game`. SECURITY DEFINER è necessario per il modello RPC senza DML client e mantiene search_path vuoto; né metadata utente né ID inviati dal browser autorizzano accessi.

`gift_delivery_status` restituisce soltanto ID partita, revisione, data, orologio server e flag di congelamento. `set_gift_delivery` blocca la riga `games` esistente anche prima del primo salvataggio, confronta la revisione e applica atomica la data. Retry identico con lo stesso request ID non incrementa due volte; riuso incoerente/concorrenza genera PT409. Cancellazione tramite null, timestamp finiti nel formato supportato; nessun controllo temporale modifica le regole del gioco. Migrazione additiva `20261210131912_secret_gift_delivery_deadline.sql`, wrapper con impronte di conservazione e rollback dedicato da usare solo dopo esportazione delle eventuali nuove configurazioni.

Nuovi endpoint admin `secret-santa/delivery` e `simulations/[id]/secret-santa/delivery`, GET/POST no-store, richiedono identità e gate prima di leggere body/DB. Origine, campi, revisione, UUID e timestamp validati; partita ufficiale risolta dal server, partita simulata dal solo parametro validato della route. Nel profilo le letture di configurazione sono server-side e riservate al gate; nessuna data è serializzata ai partecipanti. Il form carica il dato reale, attende il POST e richiede GET esplicita dopo errore incerto/conflitto. Il countdown si aggiorna su focus e ogni 30 secondi, ignora risposte vecchie/fuori partita e deriva il tempo da ancora server più tempo monotono; la simulazione congelata non avanza. Rimosso `gift-delivery-preview.ts`: nessuna lettura/importazione delle vecchie date locali. Il blocco sotto documenta l’iterazione visuale precedente, ora superata per la persistenza.

## Modifica diretta e anteprima consegna regalo — 10 dicembre 2026

`TeamAlbum` ha soltanto gli stati membri/capitano. Dopo l’ultimo salvataggio valido chiama `onConfirmed`; `FantaSquadView` torna al profilo con `router.replace` e aggiorna i dati. Nessuna ricevuta interna o secondo «Modifica squadra». L’ingresso e la riattivazione di una pagina conservata dal router ripristinano la selezione dei membri; coda seriale, recupero, gating e permessi precedenti sono conservati.

`GiftDeliveryCountdown` è presentazione client isolata: data Europe/Rome, intervallo di un secondo con cleanup, idratazione iniziale a trattini, unità senza annunci continui, scadenza limitata a zero. Usa l’orologio del dispositivo soltanto per questa anteprima, non per autorizzazioni. `gift-delivery-preview.ts` usa `useSyncExternalStore`, validazione timestamp, storage versionato per `gameId` ed eventi stessa scheda/altra scheda. Nessuna scrittura remota o nuova API/RPC/migrazione/dipendenza.

Il server abilita anteprima e form soltanto con `canPreviewFanta(account)`, cioè UUID Auth verificato di Luca e ruolo admin corrente. Per la lettera ufficiale partecipante, `/profilo` legge l’ID della partita con la RPC esistente `secret_admin_status`, in parallelo alle letture precedenti; nessuna lettura privilegiata aggiunta per gli altri account. Le lettere condivise usano l’ID della propria simulazione Secret Santa, senza associazione con la prova Fanta. `SecretSantaAdmin` riceve un flag server opzionale nelle pagine admin ufficiale/simulata e monta `GiftDeliveryDeadlineForm` con il proprio `status.gameId`. LocalStorage contiene solo una data visuale, non identità, autorizzazioni o regole della partita. Configurazione reale per partita e sincronizzazione fra dispositivi non implementate in questo blocco.

## Selezione immediata e salvataggi seriali — 10 dicembre 2026

`FantaSquadView` distingue la selezione transitoria mostrata dalla prova confermata dal server. Un solo PATCH può essere in volo; i tocchi sopraggiunti durante la richiesta vengono uniti nell’ultima selezione completa e inviati con la revisione appena riconosciuta. Una risposta intermedia aggiorna il riferimento persistito ma non sovrascrive le scelte locali successive. La coda prosegue anche se il componente viene smontato, evitando aggiornamenti React dopo lo smontaggio. Reload del browser prima dell’ack resta un abbandono di scelte ancora dichiarate in attesa.

`TeamAlbum` riceve selezione, salvataggio e ID in attesa: card e formazione rispondono subito; le scelte successive rimangono disponibili. Voli dopo il commit visivo e la decodifica dell’immagine, senza attesa del PATCH. Indicatori/«Salvataggio…» distinguono la preview; avanzamento, conferma e collegamento al profilo sono sospesi fino all’esito. Conferma sempre dopo persistenza. In caso di errore/conflitto/risposta incerta: fermare la coda, annullare gli intenti ancora non confermati, mostrare l’ultimo stato riconosciuto e richiedere GET esplicita con «Aggiorna»; una richiesta incerta potrebbe essere arrivata al server. API/RPC/lock/revisioni/permessi restano invariati. L’editor rapido admin conserva il proprio salvataggio pessimistico.

Nel profilo `EditionFrame` usa il flag già esistente `hideHeader`; l’email è rimossa dalla presentazione, non dal contratto account. Il CSS embedded riduce la lettera linearmente con `zoom:.8` e larghezza proporzionata; foglio, testo/avatar e sigillo conservano la stessa scala. Minimo di stage e spazi adattati; pulsanti touch invariati. Nessun nuovo asset o dipendenza.

## Hero nel solo profilo di collaudo — 9 dicembre 2026

`/profilo` verifica `canPreviewFanta` prima di leggere la prova personale con `myFantaPreview`. Gli altri account mantengono il profilo ordinario; nessuna prova o copia univoca disponibile comporta il normale profilo. Il layout globale omette la navbar su `/profilo`, dove viene montata una sola istanza: ordinaria oppure variante rossa nel blocco `ProfileTeamHeader`.

`ProfileEditor` conserva lo stato e il salvataggio del profilo/avatar; riceve i soli dati di formazione e blocco quando autorizzato, monta la hero e passa alla navbar identità corrente e apertura del dialogo esistente. Nessun callback attraversa il confine server/client. Il corpo conserva email, Secret Santa e azioni precedenti. `TeamFormation` estrae la composizione illustrata condivisa dall’Album; nella hero mostra sette posti vuoti fino a squadra completa con capitano, poi i membri effettivi. Le selezioni parziali non vengono cancellate. Su correzione successiva dell’utente, il blocco hero/navbar del profilo scorre nel normale flusso della pagina; rimossi ResizeObserver e offset legati alla testata fissa. Il selettore mantiene la propria formazione sticky.

Nel profilo `RecipientReveal` riceve `initiallyClosed`, sia per la lettera ufficiale sia per quelle condivise. Il dato già rivelato arriva dalla stessa GET ma resta visivamente chiuso; la riapertura è locale e non esegue un’altra POST. L’attivazione del componente ripristina la chiusura anche al ritorno a una pagina conservata dal router; polling/focus durante la visita mantengono invece la scelta aperta/chiusa dell’utente. Gli altri usi del componente conservano il comportamento precedente.

`/profilo/squadra` e API/RPC rimangono invariati: selettore completo con salvataggi transazionali della prova e navbar assente. Countdown legato all’orologio simulato, accesso soltanto all’account admin già autorizzato; nessun nuovo dato persistito, endpoint, migrazione o permesso.

## Anteprima squadra personale e selezione rapida — 9 dicembre 2026

La richiesta successiva separa il collaudo visuale dal pannello dei punteggi. `/profilo/squadra` monta l’Album direttamente nel `main`, senza EditionFrame/Paper e senza navbar generale su questa sola route. La formazione rossa è opaca, sticky a `top:0`, a larghezza viewport; freccia «Torna al profilo» nella sua testata. Le altre pagine conservano la navbar. Il pannello Fanta torna a checkbox con avatar, capitano a menu e salvataggio rapido.

`fanta-preview.ts` abilita pagina e collegamento del profilo solo per l’UUID Auth verificato di Luca Garofalo e con ruolo admin corrente. Il nome non autorizza accessi. La vista usa la prova privata più recente del creatore (attualmente «Prova Fanta 2026»); lo snapshot non conserva gli ID Auth, quindi si risolve una sola copia con nome/cognome del profilo. Zero o più corrispondenze impediscono l’apertura. Elenco/dettaglio mantengono le guardie RPC del creatore; nessuna impersonificazione o nuova sessione.

`FantaSquadView` salva soltanto la squadra di quella copia tramite le API admin esistenti, con revisione, attesa della persistenza e blocco/ricaricamento dopo errore. Checkbox admin e vista personale leggono gli stessi dati della prova. Nessuna nuova API, migrazione, copia/importazione di dati o apertura ufficiale. Le sezioni seguenti documentano gli stati precedenti.

## Album squadra nelle sole simulazioni — 9 dicembre 2026

`FantaEditor` usa ora `team-album/TeamAlbum`: porting React del prototipo approvato, con figurine/avatar, formazione rossa sticky, barra verde fissa e capitano oro. Il roster proviene dalla simulazione, ordinato per cognome/nome ed escluso il proprietario: 33 iscritti producono 32 colleghi selezionabili. Nessun dato del roster dimostrativo o localStorage entra nel flusso applicativo. Nunito è servito localmente con licenza OFL.

La testata non ripete il marchio: «La tua squadra», visibile con squadra completa, occupa la posizione superiore sinistra accanto al countdown, senza una seconda riga di titolo.

Percorso: sette membri → «Scegli capitano»/«Modifica capitano» → nomina modificabile → «Conferma squadra» → «Modifica squadra». Conferma disponibile solo con sette membri e capitano valido; la rimozione del capitano cancella la nomina. Ogni scelta e la conferma attendono il comando transazionale già esistente; lo stato confermato è una ricevuta UI, non un nuovo flag DB. Reload conserva i dati salvati e riapre la selezione. Errori/conflitti restano gestiti dal contenitore. Il countdown usa la differenza tra scadenza e orologio congelato della prova; avanza dal calendario simulato.

Tocco, tastiera e trascinamento facoltativo; cleanup di observer, timer e animazioni, movimento ridotto. Il componente è montato soltanto nella scheda Squadre delle prove Fanta, con blocco alla chiusura. TeamBuilder ufficiale, API, RPC, database e altri flussi non cambiano. Il riuso della hero nel profilo resta un intervento futuro concordato. La sezione sulle card originali sotto descrive il rilascio precedente.

## Card squadra condivise — 9 dicembre 2026

`src/components/TeamBuilderCards.tsx` estrae la presentazione del TeamBuilder originale: card, pacchi, selezione rossa e capitano con nastri dorati. Riceve roster con avatar facoltativo, membri/capitano confermati dall’adattatore, blocchi e callback; non carica dati né esegue richieste proprie. `TeamBuilder` mantiene il suo contratto `/api/team` e gli stati di persistenza; `FantaEditor` usa la stessa vista con roster/immagini della prova e comandi transazionali già esistenti. L’integrazione ufficiale 2026 resta separata e dovrà riusare questa vista, senza duplicare la UI.

La superficie della card è un pulsante con `aria-pressed`; la nomina del capitano è un pulsante fratello, senza controlli annidati. Entrambi funzionano da tastiera; focus visibile, nomi completi, blocco delle nuove selezioni a sette e movimento ridotto. La prova cambia card e pacchi soltanto dopo risposta server; errore/revisione incerta conserva lo stato confermato e richiede aggiornamento. Nessuna modifica alle API, RPC, migrazioni o dipendenze in questo blocco.

## Simulazioni Fanta private — 9 dicembre 2026

Migrazione fasi ripetibili applicata online l'11 dicembre 2026 come `20261211100329_fanta_reopen_phases`, dal sorgente `20261211093811_fanta_reopen_phases.sql`, dopo autorizzazione a migrazione e push. Definizione del comando precedente conservata identica, permessi verificati e impronte di configurazione/voti/conferme invariate. Nessuna transizione eseguita dall'agente.

**Fasi ripetibili — 11 dicembre 2026, verificate in isolamento:** nuovo comando `phase` con cinque destinazioni validate da API e SQL. La migrazione `20261211093811_fanta_reopen_phases.sql` conserva la RPC precedente in `fc_private.fanta_command_phase_base`, senza EXECUTE client; le azioni precedenti vi sono delegate. Il nuovo ramo verifica sessione, ruolo admin corrente, titolarità e revisione con il lock esistente `fanta_require`, quindi limita l'accesso alla prova personale autorizzata. Aggiornamento di tempo/stato/revisione, rimozione dell'eventuale snapshot pubblicato e reset di soli voti/conferme all'apertura sono atomici. Nessuna nuova tabella o modifica ai dati nell'applicazione della migrazione; transizioni soltanto su comando esplicito dell'admin. Per il recupero, ripristinare prima l'app precedente e poi il rollback SQL dedicato: ripristina la RPC precedente, conservando i dati e le fasi già impostate; voti azzerati dall'admin non sono recuperati dal rollback. I controlli SQL coprono revisioni obsolete e isolamento; nessuna nuova prova simultanea su PostgreSQL esterno.

`/admin/fanta[/id]` e `/api/admin/fanta[/id]` aggiungono il percorso privato, collegato dall’amministrazione. Next verifica la sessione e l’admin 2026; ogni RPC verifica nuovamente admin e creatore. Nessun parametro può assegnare il creatore o importare un elenco arbitrario. Il pannello permette di operare sui personaggi copiati per provare le normali scelte, senza impersonare account Auth.

La migrazione `20261209113658_fanta_private_simulations.sql` aggiunge otto tabelle `fc_private.fanta_*`: configurazione, partecipanti, categorie, premi, squadre, regali, categorie applicabili ai regali e voti. RLS forzata e zero grant diretti anche per service role; cinque RPC con execute ad authenticated e guardie interne. Helpers privati senza grant client, SECURITY DEFINER e search_path vuoto. Il client SSR continua a usare soltanto la chiave pubblica e il JWT utente. Nessuna dipendenza aggiunta.

I contenitori sono separati da `games`, `game_config` e `simulations`: le operazioni esistenti di gestione utenti enumerano e bloccano tutte le righe `games`, aspettandosi configurazione e metadati Secret Santa completi. Inserirvi prove parziali avrebbe bloccato la gestione utenti o esposto voci senza nome. La nuova prova non compare in quei cataloghi e non acquisisce lettere, programmi o abbinamenti. `fanta_create` controlla il sorteggio ufficiale riuscito e copia `game_roster` in identità con nuovi UUID, oltre alle categorie storiche. La cancellazione di un account già consentita dal flusso esistente elimina in cascade le sole prove private del proprietario; le FK incrociate sono differibili per una rimozione atomica. Il caso è verificato prima del rilascio.

Tutte le letture e scritture acquisiscono lo stesso lock sulla configurazione della prova. `revision` produce un conflitto per una richiesta vecchia, anche fra istanze distinte. La proiezione completa viene costruita sotto lock; una scrittura, i suoi riferimenti e l’incremento di revisione sono nella stessa transazione. La UI sospende altri comandi durante la richiesta e richiede un aggiornamento dopo errori o risposta incerta. Nessuna cache locale ripristina dati vecchi e nessun successo precede la conferma del server.

`fanta_team`, `fanta_gift`, `fanta_vote` e `fanta_scores` costituiscono il nucleo condivisibile con il percorso ufficiale futuro. Membri massimo 7, distinti, nello stesso roster e diversi dal proprietario; capitano fra i membri. Il regalo è indicizzato dal donatore, con selezioni normalizzate e categoria massima calcolata in SQL. Punti base, bonus/malus e premi del capitano sono moltiplicati per **1,5**, con mezzi punti esatti e senza arrotondamento. Ogni vincitore di un premio riceve una volta il suo valore, compresi gli ex aequo. Le squadre con lo stesso totale restano affiancate senza inventare uno spareggio o un podio numerato.

L’orologio della prova è congelato e avanzabile; confini esclusivi su chiusura squadre e voti. Calendario modificabile prima di squadre/voti, pubblicazione consentita a voti chiusi e mutazioni successivamente bloccate. I generatori usano gli stessi helper di validazione e non sovrascrivono dati esistenti. Nuove prove hanno configurazioni autonome. Non sono state introdotte API o flag che attivino l’ufficiale. Build/browser e pacchetto di rilascio sono verificati da manifest con hash; migrazione cloud con confronto transazionale delle righe esistenti e rollback morbido dedicato. Evidenze nell’audit.

**Rilascio del 7 dicembre 2026:** i blocchi profili admin/lettera e home Gift descritti sotto sono installati in Production, deployment `dpl_6LmQdWycB7NULcVS6M3DbFeWWUSi`. Migrazione locale `20261207092329_admin_profile_completion_letter_status.sql` applicata singolarmente con versione cloud `20261207105724_admin_profile_completion_letter_status`; nessuna modifica alle righe o ai grant delle tabelle. Mapping, riscontri e recupero nel runbook/audit. Nessun cambiamento architetturale ulteriore per squadre o punteggi.

## Home con Gift dopo lo sblocco — 7 dicembre 2026

`SecretSantaHome`, condiviso fra ufficiale e partite di prova, mostra `GiftAnimation variant="home"` soltanto nella fase `ready`, conservandolo nello stesso punto anche quando il polling cambia `revealed` da `false` a `true`. Il titolo/messaggio e l’etichetta del collegamento seguono i testi approvati; sotto compare l’anticipazione del Fanta Claus con riferimento ai regali che i colleghi **faranno**. Nessuna nuova azione o apertura del TeamBuilder. Attese, polling, endpoint, contratti e collegamenti al profilo conservati; nessuna richiesta di rivelazione dalla home.

`GiftAnimation` accetta la variante `home` per l’originale `/assets/animation/Gift.json` (315×280, 38 frame a 30 fps, nessun asset esterno). Il valore predefinito `profile` mantiene `Groovy gift.json` nel profilo. Player leggero già presente caricato dinamicamente, loop decorativo, SVG responsive e cleanup alla rimozione/cambio variante. Con movimento ridotto la home mostra l’ultimo fotogramma, con pacco e fiocco completi: l’originale parte da un fotogramma vuoto. Nel profilo resta il fotogramma iniziale preesistente. Nessuna dipendenza o modifica API/DB; i punteggi 2026 riferiti al donatore sono una decisione funzionale documentata, non un algoritmo implementato da questo blocco.

## Profili mancanti e apertura ufficiale nell’admin — 7 dicembre 2026

`UserDirectory` offre **Completa profilo** solo senza profilo, disabilitato senza email confermata. `CompleteProfileDialog` riusa `AvatarPicker` con selezione manuale, caricamento annullabile e aggiornamento della disponibilità dopo un conflitto. Conferma e ricaricamento dell’elenco seguono la risposta persistita. La form può restringersi nella finestra MUI: scorre il contenuto, mentre le azioni restano visibili anche a 320 px. Nessun nuovo flusso per gli utenti normali.

`GET /api/admin/users/avatars` verifica ruolo e assenza di query, poi chiama `fc_api.admin_available_avatars()`: restituisce soltanto avatar non assegnati, **escludendo anche quello dell’admin**. Il catalogo personale preesistente include il proprio avatar e quindi non viene riutilizzato per creare il profilo altrui. `POST /api/admin/users/[id]/profile` valida UUID, origine, campi ammessi, nomi e avatar; chiama `fc_api.admin_complete_user_profile(uuid,text,text,text)` e proietta soltanto `{ok:true}`. Entrambi usano la sessione verificata e risposte `no-store`, senza service role.

La nuova RPC richiede `require_user_admin()`, protegge la riga Auth con `FOR NO KEY UPDATE`, verifica la conferma email e usa lo stesso advisory lock `(2026,50001)` delle scritture avatar personali. Il lock Auth permette il `KEY SHARE` necessario all’inserimento FK del proprietario, evitando un ciclo di attesa con l’advisory lock. La presenza del profilo viene ricontrollata sotto lock: nessun upsert o sovrascrittura. L’unico DML autorizzato dalla RPC è l’inserimento del singolo profilo; un conflitto avatar annulla l’operazione.

La migrazione `20261207092329_admin_profile_completion_letter_status.sql` aggiunge le due RPC, con grant di sola esecuzione ad `authenticated` e controllo admin interno, e sostituisce la proiezione `admin_users`. **L’applicazione della migrazione non esegue DML** né cambia tabelle, vincoli, RLS o grant sulle tabelle. `officialLetterOpened: boolean | null` deriva soltanto da partita ufficiale 2026, `secret_state.drawn_at`, `secret_roster` e presenza di `secret_reveals` per il donatore. Non legge `secret_assignments` e non restituisce timestamp, destinatari o coppie. `null` distingue l’assenza di una lettera nel sorteggio corrente; il parser tratta come `null` anche il campo assente del server precedente durante un rilascio graduale. L’icona statica conserva significati diversi anche senza il colore e può ricevere focus da tastiera.

Rollback in `supabase/rollback/admin-profile-letter-status.sql`: ripristina la proiezione precedente e rimuove soltanto le nuove funzioni, conservando profili completati, adesioni e aperture. Verifiche e limiti nell’audit; ordine di rilascio nel runbook.

## Scadenza pubblica delle iscrizioni — 4 dicembre 2026

`fc_api.edition_status()` aggiunge soltanto `closesAt`, letto da `game_config.registration_closes_at` della partita ufficiale 2026, mantenendo ruolo del chiamante, ACL, `SECURITY DEFINER`, `search_path` vuoto e gate esistenti. Nessun grant sulle tabelle private. Migrazione `20261204151431_registration_deadline_public.sql` senza DML; rollback della sola funzione in `supabase/rollback/registration-deadline-public.sql`. `EditionStatus` accetta il nuovo timestamp validato e conserva la compatibilità con risposte precedenti durante il rilascio; `/api/edition` continua a restituire solo la proiezione pubblica con `no-store`.

La home conserva routing e controllo delle partecipazioni esistenti. Il benvenuto monta `RegistrationWelcome`, che riceve dati e timestamp serializzato della richiesta per SSR/hydration identici. Timer locale ogni secondo e polling di `/api/edition` ogni 15 secondi, al focus e al ritorno della scheda; richieste abortite allo smontaggio e nessuna sovrapposizione. La scadenza nasconde autonomamente countdown/iscrizione anche se il polling fallisce; chiusura anticipata e proroga arrivano dal server. Formattazione italiana con fuso `Europe/Rome` esplicito, cifre tabulari e `role=timer` senza annunci ogni secondo. Font di sistema/Georgia, nessuna dipendenza o richiesta font esterna. Il timestamp visuale non autorizza iscrizioni: il database resta autorevole.

## Profilo e lettera riapribile — 4 dicembre 2026

`ProfileEditor` usa un `ButtonBase` da 88 px contenente avatar e matita sovrapposta, nome accessibile «Cambia avatar», indicazione di dialog e focus visibile. Riusa la finestra, disponibilità e PATCH `/api/profile` esistenti. Rimossi blocco informativo edizione/iscrizioni e intestazioni con nome simulazione; iscrizione nella finestra aperta, ancore e collegamenti con i precedenti controlli di ruolo conservati. Nessun nuovo vincolo sulle membership o scelta automatica tra partite.

`RecipientReveal` conserva GET/POST personali, validazione e conferma server prima dell'animazione iniziale. Il destinatario persistito occupa il foglio di una busta CSS che rimane aperta; nome su righe naturali, dicitura in verde e avatar. Stato `closed` esclusivamente locale; `aria-expanded`/`aria-controls` con ID per istanza, contenuto nascosto anche all'albero accessibile quando chiuso o durante la prima animazione. Transizioni reversibili su foglio, patella e sigillo, disattivate con movimento ridotto. Il polling non riapre una lettera chiusa; rimontaggio/nuovo accesso riparte aperto dal GET senza POST aggiuntivi. Focus sul nome dopo la prima rivelazione, controllo mantenuto durante le riaperture. Regalo animato e promemoria esistenti visibili dopo la conclusione della prima apertura e mantenuti montati anche richiudendo o riaprendo; assenti prima della scoperta iniziale. Nessuna modifica ad API, autorizzazioni, persistenza o database.

Rifinitura successiva: altezza della busta derivata dalla larghezza effettiva dello stage con unità `cqi`, rapporto 3:2 fino a 360×240 px e fallback responsive senza container units. Foglio e inviluppo si adattano alla lunghezza del nome. Richiamo CSS di 4,8 secondi con due impulsi, piccole rotazioni e pausa; controllo da tastiera stabile e pulsazione sospesa durante il focus. Apertura di 1,4 secondi con sigillo, patella, foglio con assestamento, alone e quattro scintille decorative non interattive. Effetti attivati dall'apertura esplicita, senza riprodurli al caricamento di un destinatario persistito; «Mostra subito» interrompe anche gli effetti. Nessun timer o callback grafico determina salvataggi o autorizzazioni. Controlli `contained` con `fantaPrimaryButtonSx`, stesso gradiente giallo del gioco; media query disattiva tutte le animazioni/transizioni con movimento ridotto.

## Gestione utenti — 4 dicembre 2026

Percorso: `/admin/utenti` verifica la sessione/ruolo, carica una pagina da 25 account mediante `admin_users` e monta `UserDirectory` nel frame MUI esistente. Menu desktop/mobile e indice amministrativo aggiungono Utenti. Ricerca e paginazione sono server; contratti TypeScript validano i dati esterni e restituiscono soltanto i campi previsti. Ultimo accesso formattato esplicitamente in `Europe/Rome` per avere testo SSR/browser identico.

Finestre MUI con nome accessibile, focus intrappolato e ritorno al controllo di apertura; il primo campo Password/Elimina riceve il focus anche al termine della transizione per evitare che la gestione del modal lo sposti al contenitore durante il cambio azione. Nella selezione partite, il chip Sorteggiata va sotto il nome sui viewport stretti e a fianco da `sm`, senza comprimere l'etichetta; stato bloccato leggibile e controllo realmente disabilitato.

API: `GET /api/admin/users`, `DELETE /api/admin/users/[id]`, `PATCH /api/admin/users/[id]/games`, `PATCH /api/admin/users/[id]/password`. Tutte verificano admin con sessione reale; mutazioni same-origin, body limitato, campi ammessi espliciti, UUID/array/password validati. Risposte senza cache condivise. Nessun parametro per destinatari, ruolo o identità del chiamante. Nessuna nuova dipendenza o variabile d'ambiente.

Migrazione locale `20261204120716_admin_users.sql`: quattro RPC `fc_api`, tre helper privati, `search_path` vuoto e ACL esplicite; helper senza EXECUTE applicativo. Ogni RPC verifica nuovamente identità confermata e ruolo 2026 nel DB. Nessun grant diretto aggiunto e nessuna lettura di `secret_assignments` o `secret_reveals`. `admin_users` espone soltanto metadati degli account e membership; ricerca letterale, ordinamento stabile e paginazione.

Partecipazioni: lock su account e partite con lo stesso ordine del sorteggio (`simulations → game_config → secret_state`), confronto dell'intera membership attesa, variazioni atomiche e revisione delle sole simulazioni cambiate. Il flag permanente `enrollment_locked` impedisce aggiunte/rimozioni dopo il primo sorteggio. Eliminazione: stessi lock, verifica protezioni, rimozione delle adesioni/profilo/Auth nella medesima transazione; FK inattese fanno fallire tutto. Le FK Auth reali rimuovono identità e sessioni. Nessuna riscrittura o cancellazione di partite/dati storici.

Password: capacità DB strettamente amministrativa con bcrypt `pgcrypto`, formato supportato da Supabase Auth; nessuna service role generalista nel runtime. Minimo otto caratteri, massimo 72 byte, valore non normalizzato. Non vengono restituiti hash o dati Auth grezzi. Eliminati i precedenti token di recupero/ri-autenticazione, refresh token e sessioni; come in Supabase, ciò non costituisce promessa di revoca istantanea di un access JWT già emesso. La mutazione non conferma automaticamente email né cambia identità o ruoli. Compatibilità effettiva con GoTrue e accesso password verificata sul cloud; questo accesso mirato allo schema Auth richiede una nuova verifica in caso di futuri cambiamenti della piattaforma. Riferimenti: [password security](https://supabase.com/docs/guides/auth/password-security), [user management](https://supabase.com/docs/guides/auth/managing-user-data).

## Waiting nel profilo — 4 dicembre 2026

`RecipientReveal` monta `WaitingAnimation` soltanto nella fase personale `waiting`, prima dello sblocco: su ultima richiesta l'asset locale è `blue loading.json` al posto di `Waiting.json`, con nome codificato tramite `encodeURIComponent`. JSON originale da 16.479 byte, 720×720 e 60 frame a 60 fps (un secondo), senza asset esterni. Player SVG light già disponibile caricato dinamicamente, loop decorativo indipendente dalle chiamate GET/POST. SVG escluso dall'albero accessibile e spazio quadrato riservato da 300/360 px con massimo 100%; dimensioni e posizione conservate dalla clessidra. Preferenza di movimento ridotto applicata all'avvio e al cambio, listener rimossi e istanza distrutta all'unmount. In caso di errore del player/asset, testo e aggiornamento restano disponibili. Non cambiano API, autorizzazioni, sorteggio o persistenza della rivelazione.

Il profilo ufficiale e quello delle simulazioni passano `embedded`: titolo visibile omesso, bordo/padding/sfondo del componente rimossi, sezione con nome accessibile conservata. Si usa direttamente la card principale anche per lettera pronta e destinatario scoperto. Default false per conservare la presentazione autonoma dell'anteprima amministrativa dei fittizi.

Quando il destinatario persistito è visibile e l'apertura è conclusa, `RecipientReveal` aggiunge sotto lo stage `GiftAnimation` e il promemoria concordato. Asset originale `Groovy gift.json` da 13.995 byte, 80×80, 100 frame a 25 fps (quattro secondi), senza asset esterni. Stesso player SVG light caricato dinamicamente e percorso codificato, loop, riquadro da 300/360 px centrato, gestione reduced motion e cleanup dell'istanza. La decorazione non sostituisce il nome/avatar o l'apertura della lettera e non effettua richieste di rivelazione; testo e destinatario restano disponibili anche se il JSON non carica.

Rimossa la stellina sotto il nome e la relativa classe inutilizzata. Il promemoria è un unico paragrafo accessibile, interamente verde in Georgia corsivo, con peso e dimensione uniformi (20/24 px, secondo la larghezza), massimo 32ch e `text-wrap: balance`. «gli elfi!» è un segmento non separabile che eredita tutti gli stili del paragrafo. Nessun nuovo simbolo o riquadro e nessuna nuova parola rispetto alla frase scelta. La prima variante a due livelli tipografici è superata dall'ultima indicazione dell'utente.

Nel profilo `Gestisci simulazione` e `Amministrazione 2026` dipendono da `account.isAdmin`; `Apri partita` dipende invece da `sim.shared` ed è visibile anche ai partecipanti normali delle partite condivise. Condizioni di visibilità conservate in questa revisione.

## Babbo Natale al posto del logo nella home di benvenuto — 4 dicembre 2026

`WelcomeSanta` sostituisce il componente della renna e riusa il player SVG light già installato, senza nuove dipendenze. Percorso JSON costruito con `encodeURIComponent` per preservare spazi/virgola del nome originale. Asset di 43.116 byte, 520×520, 14 frame a 25 fps (0,56 secondi), senza immagini esterne/espressioni; loop continuo senza controlli visibili, dopo la successiva richiesta esplicita di rimuovere pausa/ripresa. Eliminati IconButton, icone, stato e handler del comando. Spazio quadrato riservato da 300/360 px con massimo 100%; primo frame statico con reduced motion, anche dopo cambio preferenza. Cleanup dell'istanza e guard contro callback tardivi conservati.

`SecretSantaWelcome` rende animazione, titolo decorato, descrizione e azioni in quest'ordine. Titolo a due livelli visivi: verde sans e rosso corsivo Georgia con accento dorato; font di sistema senza download. `EditionFrame.hideHeader`, false per default, elimina solo l'intestazione della home di benvenuto. In quel ramo il titolo del benvenuto è h1; l'invito conserva il nome partita h1 e il benvenuto h2. Logo navbar e intestazioni degli altri stati invariati. Nessuna modifica ad API, sessioni o database. I file Lottie precedenti rimangono disponibili come asset, senza riproduzione nel benvenuto.

## Renna nel benvenuto — 4 dicembre 2026

`SecretSantaWelcome` include il client `WelcomeReindeer`: SVG responsive di 180/220 px, spazio riservato per evitare spostamenti, decorazione esclusa dall'albero accessibile. Caricamento dinamico nel browser del build SVG light di `lottie-web` **5.13.0**, unica nuova dipendenza senza dipendenze transitive; tipi originali riusati per l'import del build light. Nessun CDN o nuovo wrapper React, asset da `/assets/animation/Reindeer.json` (39.517 byte, 1080×1080, 4,77 secondi, nessuna immagine esterna/espressione).

Un solo ciclo, primo frame statico con `prefers-reduced-motion`, cambio preferenza gestito e istanza distrutta all'unmount. Eventuali errori di caricamento non bloccano i controlli di accesso/iscrizione. Nessun player nelle home di attesa/scoperta/preparazione; nessuna modifica a API, Auth, schema o dati. Build light misurato 168.394 byte, circa 46,8 KB gzip prima dell'elaborazione Next. `package-lock.json` aggiornato soltanto per il nuovo pacchetto; ripristino possibile col deployment precedente senza operazioni database.

## Home di stato e lettera nel profilo — 4 dicembre 2026

`SecretSantaHome` è condiviso dall'ufficiale e da `/partite/[id]`; `SecretSantaWelcome` raccoglie accoglienza e azioni di iscrizione esistenti. La home usa soltanto `{id,name,phase,revealed}`, aggiorna al ritorno/focus e ogni 15 secondi quando visibile, senza montare `RecipientReveal`. Il parser seleziona i quattro campi e rifiuta fasi/aperture incoerenti. Link al profilo con ancora della partita, oppure `#secret-santa` per l'ufficiale. `ProfileEditor` monta la lettera esistente anche nelle partite condivise; apertura esplicita, persistenza, reduced motion e disponibilità dopo sblocco restano invariati. Nuova dicitura «Devi fare il regalo a…».

Migrazione sorgente `20261204085339_secret_santa_home_profile.sql`, online `20261204090856_secret_santa_home_profile`: estende `my_shared_game` e aggiunge `my_secret_home`. Le RPC verificano sessione confermata e appartenenza, restituiscono soltanto fase e apertura del chiamante, senza leggere/ritornare il destinatario o creare rivelazioni. Execute solo `authenticated`; nessun accesso anonimo/service role. Il nuovo GET `/api/profile/secret-santa-home` rifiuta query e usa risposta no-store; la route condivisa riusa il contratto. Nessuna tabella/dato modificati. La migrazione è compatibile con il parser precedente; recupero applicativo possibile mantenendo le nuove RPC, senza eliminare rivelazioni o assegnazioni.

## Inviti e partite condivise — 3 dicembre 2026

`simulation_accounts` passa a PK `(game_id,user_id)` conservando le identità di partecipazione. Il roster e il motore Secret Santa già comuni gestiscono più account reali. Il dettaglio admin contiene tutti gli iscritti reali e il token d'invito, mai destinatari altrui.

Nuove tabelle private `simulation_invitations` (token casuale di 256 bit per partita) e `simulation_signup_intents` (intento del nuovo account attraverso conferma/browser diversi, con FK Auth differibile). RLS forzata e zero grant diretti. RPC esplicite per anteprima anonima minima, creazione admin, adesione e home personale. Il guard Auth verifica nel DB l'invito e la finestra con lock coordinati, rimuove il token dai metadata e registra soltanto l'intento. Identità e ruoli non derivano dai metadata. L'adesione successiva richiede sessione confermata e profilo; è transazionale e idempotente. Il gate ufficiale resta valido per signup senza invito.

Percorso `/invito/[token]` → POST `/api/invitations/[token]` → login/conferma/profilo → adesione → `/partite/[id]`. `fc_invitation` HttpOnly registra l'intento esplicito, `fc_game` una preferenza di navigazione: nessuno dei due prova identità o membership. Ogni pagina/API verifica i dati reali. Dal 4 dicembre la home legge nome/fase/apertura e rimanda al profilo; la rivelazione resta solo nel profilo, anche per le partite condivise. Vecchie simulazioni conservate. Link utilizzabile dagli iscritti anche dopo chiusura. Nessuna service role introdotta nell'applicazione. Logging locale dei percorsi con invito escluso, pagine non indicizzabili e referrer disabilitato.

## Email e password — 3 dicembre 2026

Accesso principale in `/login`, alternativa in `/login?method=link`, recupero in `/login?mode=recovery`, prima password/cambio in `/auth/password` con sessione verificata. `/login` riutilizza una sessione valida reindirizzando al Profilo. I campi hanno nomi standard e autocomplete `username`, `current-password` e `new-password`; i form usano POST. Nessuna password nel localStorage o in un archivio applicativo.

`POST /api/auth/password` ammette soltanto email/password/intent e usa `signInWithPassword` o `signUp`. La nuova registrazione richiede la finestra aperta e la verifica email; il guard DB di creazione account resta in vigore contro richieste Auth dirette. L'accesso degli esistenti non consulta l'apertura iscrizioni. `PATCH` ammette la sola password e usa `updateUser` con il client della sessione verificata, senza ID scelti dal chiamante o service role. Password non normalizzate; nuove password almeno otto caratteri ed entro il limite bcrypt, errori essenziali e generici all'accesso. Le policy effettive e i rate limit restano gestiti anche da Supabase Auth.

`POST /api/auth/password-reset` non crea account e restituisce lo stesso messaggio per indirizzi assenti; redirect fisso `/auth/confirm`. Il template Supabase predefinito passa dalla verifica Auth al callback PKCE: il codice di recupero viene scambiato nel browser che ha iniziato la richiesta e il marker recovery dell'SDK fissato nel lock viene validato prima del redirect a `/auth/password`. Il template diretto `supabase/templates/recovery.html` è configurato nel runtime locale e supporta un altro browser tramite hash monouso. Le due forme sono collaudate distintamente. La conferma esplicita accetta soltanto token email/recovery; nessun redirect arbitrario.

La migrazione `20261203133018_password_authentication.sql` sostituisce soltanto il corpo del guard identità: conserva UUID/email/email_change immutabili, lascia le password a Supabase e smette di cancellarne l'hash alla conferma email o al successivo Magic Link. ACL del trigger invariate, nessuna nuova tabella o dipendenza, nessuna riscrittura di credenziali esistenti. Cookie HttpOnly, rinnovo tramite proxy e logout rimangono nel flusso SSR esistente. Evidenze e pubblicazione nell'audit.

## Avatar esclusivi — 3 dicembre 2026

`src/lib/avatars.ts` contiene il catalogo esplicito dei 50 file PNG, con ID numerici stringa 001–050 e validatori runtime. I contratti di lettura accettano anche i quattro ID emoji già salvati; le nuove scritture personali accettano soltanto il catalogo PNG. `AvatarImage` è riusato nel profilo, nell'elenco degli iscritti e nella rivelazione del destinatario, evitando avatar mancanti nei flussi esistenti. Le simulazioni fittizie mantengono le scelte precedenti; la route amministrativa non ammette implicitamente i nuovi ID.

Browser → `GET /api/profile/avatars` → sessione verificata → RPC `fc_api.available_avatars()`. La risposta contiene soltanto gli ID liberi, incluso quello del chiamante, senza proprietari, nomi o email. Nessun parametro di identità; cache `no-store`. POST/PATCH `/api/profile` mantengono i contratti personali esistenti; POST accetta avatar omesso/null per l'assegnazione automatica, PATCH richiede un ID PNG valido. `PAV01` e `PAV02` diventano HTTP 409 con feedback distinti di conflitto/esaurimento.

Migrazione sorgente `20261203105558_exclusive_avatars.sql`, applicata online con autorizzazione esplicita come **`20261203114528_exclusive_avatars`**. Nuovo catalogo privato `avatars`, RLS forzata e zero grant client. La colonna generata `profiles.avatar_key` normalizza soltanto le quattro alias esistenti (`santa→009`, `reindeer→002`, `elf→016`, `snowman→013`); FK al catalogo e vincolo UNIQUE garantiscono l'invariante anche fuori dal frontend. Nessuna riscrittura di `avatar_id`, identità, nomi o storico. Duplicati già presenti farebbero fallire l'intera migrazione senza riassegnazioni automatiche.

`create_profile` e `set_avatar` condividono il lock transazionale PostgreSQL `(2026,50001)`. La prima libera viene cercata dopo il lock, nella stessa transazione dell'inserimento. Il cambio è un singolo UPDATE personale: un errore conserva l'avatar precedente. I vincoli restano la difesa finale; nessun nuovo privilegio diretto alle tabelle. RPC SECURITY DEFINER ristrette ad authenticated, search_path vuoto e identità da `verified_user`, coerenti con la façade esistente.

La UI riusa MUI e i token esistenti: radio native, tre colonne su mobile/cinque su schermi più ampi, occupato/selezionato anche tramite testo, dialogo con griglia scorrevole e azioni visibili. Caricamento, retry e conflitti non modificano il profilo confermato; dopo conflitto la disponibilità viene ricaricata, senza sostituire la scelta manuale. Nessuna dipendenza o variazione al lockfile. Test SQL ripetibili con `npm run test:db` e `npm run test:avatars:postgres` (quest'ultimo crea soltanto un PostgreSQL temporaneo senza rete, porte o volumi).

Rilascio Production **`dpl_2XFfLmDUHL6PtxK7NQ76aCRhWLko`**, READY e assegnato a **https://fanta-claus.vercel.app**. Sorgente GitHub dal commit `879e541183540606c74d7d3bf264fe0f9a16e57b`, branch `codex/b01-b02`, con sorgenti/asset identici al build verificato. Il push comprende anche il codice B07 già pubblicato e non ancora committato; confronto con lo snapshot del rilascio precedente eseguito. Nessun merge o aggiornamento di `main`. I successivi aggiornamenti documentali non cambiano l'artefatto applicativo.

## Account reale nelle simulazioni — 3 dicembre 2026

Migrazione sorgente `20261203093246_simulation_accounts.sql`, registrata online come `20261203094205_simulation_accounts`. Nuova tabella privata `simulation_accounts`: al massimo un account reale per simulazione, FK al profilo e alla simulazione, identificativo partecipante autonomo, RLS forzata e nessun grant diretto ai client. La cancellazione della simulazione rimuove la membership; il profilo/Auth dell'account resta intatto. `game_roster` integra questa identità mantenendo immutato il ramo dell'ufficiale e il motore Secret Santa B07.

`create_personal_simulation(name)` crea partita e membership del solo `auth.uid()` nella stessa transazione, verificando l'admin con il costruttore esistente. Il costruttore ordinario rimane disponibile. La generazione riempie i 30 posti totali: 29 fittizi con il creatore, 30 senza. `simulation_detail` aggiunge `personalParticipant` e `participating`, senza email, destinatari o mappe. `my_simulations` restituisce soltanto le membership del chiamante. `my_simulation_secret(game,reveal)` verifica sessione/membership e usa lo stesso `personal_secret` del gioco; la rotta `/api/profile/simulations/[id]/secret-santa` ammette solo ID partita nel path e body vuoto, con GET di lettura e POST di rivelazione. L'anteprima admin `simulation_secret` continua a rifiutare i partecipanti reali.

Il Profilo carica le membership dal DB e mostra schede separate dall'ufficiale; non usa localStorage per selezione o autorizzazione. Menu admin → Simulazioni, Profilo → Gestisci simulazione e gestione → Vai al mio profilo conservano il contesto tramite URL. Deployment finale `dpl_AZtsZpGmpRCHp6ukjed8es1Ei49A` su `https://fanta-claus.vercel.app`, 146 file dal working tree autorizzato; snapshot/manifest in `.local/simulation-accounts-release/`. Nessun commit/push.

## B07 online — 3 dicembre 2026

Versione corrente pubblicata in Vercel Production su **https://fanta-claus.vercel.app**, deployment `dpl_A4UUk24XPvTUcVZoM2C31A4sBZyq`. I 145 file applicativi sono stati inviati direttamente dal working tree autorizzato, senza commit/push; snapshot e manifest SHA in `.local/online-release/`, privi di env. Build npm/Next su Node 24 completata su Vercel. Verificati gli env server Production `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `APP_ORIGIN`: progetto Supabase online esistente e origin HTTPS esatto.

Sul cloud le due migrazioni B07 sono registrate come **`20261203090346_secret_santa_and_scheduler_b07`**, dopo il bootstrap consolidato `20261130164413`. Il bundle conserva le due sorgenti locali e aggiunge lock/checksum transazionali sulle 18 tabelle preesistenti. Quattro nuove tabelle private con RLS forzata; sei nuove RPC protette; pg_cron attivo con run riusciti. Ufficiale inattiva, iscrizioni chiuse, nessun sorteggio programmato o eseguito. La cronologia cloud resta consolidata rispetto ai file locali: non eseguire un `db push` automatico. La destinazione delle prove operative è ora il cloud, come confermato dall'utente; il resto della descrizione del dominio sotto vale anche per il rilascio online.

## B07 — Secret Santa integrato, 3 dicembre 2026

Prevale sugli snapshot B01–B06 per il solo modulo Secret Santa. Due migrazioni nuove, esclusivamente locali: `20261202225217_secret_santa.sql` e `20261202225220_secret_santa_scheduler.sql`. Nessuna dipendenza npm aggiunta o aggiornata. PostgreSQL usa le estensioni pgcrypto (CSPRNG) e pg_cron (job SQL interno).

### Dominio, atomicità e concorrenza

`game_roster` e `game_now` B06 rimangono gli adattatori autorevoli per ufficiale/simulazioni. Quattro nuove tabelle private portano il totale a 15: `secret_state` (revisione, generazione, programma, esecuzione, sblocco, errore sintetico), `secret_roster` (snapshot immutabile degli ID del sorteggio), `secret_reveals` (prima apertura persistita), `secret_commands` (ricevute idempotenti senza coppie). Tutte con RLS forzata e zero grant client. La tabella esistente `secret_assignments` conserva PK donatore, UNIQUE destinatario e CHECK anti-autoassegnazione; le FK composte puntano allo snapshot verificato, consentendo anche i fittizi senza introdurre account Auth artificiali. Un trigger verifica ogni membro dello snapshot contro il roster della partita.

Ordine dei lock: riga simulazione se presente → `game_config` → `secret_state`. È compatibile con le mutazioni B06 e con il join ufficiale, che blocca la configurazione prima di inserire. L'algoritmo usa Fisher–Yates con indici uniformi da `gen_random_bytes`, rigettando il modulo distorto; rifiuta l'intera permutazione se contiene punti fissi. Sono possibili tutte le permutazioni valide, incluse coppie reciproche. Massimo 256 tentativi, nessun ripiego deterministico. Snapshot, assegnazioni, chiusura/blocco iscrizioni e stato si salvano nella stessa transazione.

`manage_secret` verifica identità confermata e ruolo prima delle ricevute; accetta `schedule`, `draw`, `cancel`, `unlock`. `(game_id,request_id)` identifica attore e comando normalizzato. Retry identico accettato anche con revisione ormai vecchia; riuso diverso o revisione concorrente produce conflitto senza mutazioni. API distinguono `secretRevision` dalla revisione B06 della simulazione. Annullamento consentito soltanto prima dello sblocco, con eliminazione a cascata di snapshot/assegnazioni/aperture e rimozione programma; iscrizioni rimangono bloccate. Sblocco definitivo. Errori inattesi del comando sono sanificati anche alla façade RPC, senza dettagli di vincoli contenenti coppie.

### API e riservatezza

- `GET/POST /api/secret-santa`: identità dalla sessione, nessun ID accettato in query/body; RPC `my_secret` / `reveal_my_secret`. Prima dello sblocco `waiting` e destinatario nullo; dopo `ready` ancora senza nome; POST persiste l'apertura e restituisce il solo profilo destinatario; GET successivi `revealed`. Nessun destinatario iniziale in HTML/RSC, prefetch o props.
- `GET/POST /api/admin/secret-santa`: stato, conteggi e comandi dell'ufficiale. Nessuna coppia in risposta, compreso per admin partecipanti.
- `GET/POST /api/admin/simulations/[id]/secret-santa`: stesso motore con ambito simulazione verificato.
- `POST /api/admin/simulations/[id]/generate`: genera esattamente 30 fittizi, soltanto con roster vuoto/iscrizioni aperte e revisione B06 corrente.
- `GET/POST /api/admin/simulations/[id]/participants/[participantId]/secret-santa`: admin + partita di tipo simulation + fittizio appartenente a quella partita. Rifiuta ID ufficiali, utenti reali e fittizi altrui.

Client SSR con JWT utente, zero service role nel percorso applicativo. Guard Next e RPC autonome; nessun ruolo applicativo legge tabelle, snapshot o helper privati. Mutazioni JSON con Origin verificato e campi ammessi; risposte no-store e protezioni private del proxy esistente. Correzione nome/cognome solo admin, avatar autonomo, creazione account e iscrizione restano distinte.

### Programmazione

Job privato `fanta-claus-secret-santa`, frequenza `* * * * *`, esegue `fc_private.run_due_secret_draws()` sotto il proprietario infrastrutturale del DB. Nessun endpoint HTTP, token cron o permesso di job ai ruoli applicativi. Seleziona programmi scaduti, acquisisce gli stessi lock, ricontrolla lo stato e invoca il medesimo motore manuale. Un errore non annulla le altre partite; codici sintetici persistiti e retry al tick successivo. Un programma scaduto viene recuperato dopo un'interruzione; un programma annullato non viene rieseguito. Il rollback locale rimuove esclusivamente questo job prima di eliminare le funzioni.

Precisione operativa: primo tick utile del minuto, non garanzia al secondo. DB fermo, progetto sospeso o job disabilitato ritardano l'esecuzione; ripresa recupera le scadenze, senza sorteggi doppi. Verificati installazione e tick effettivo sul locale; disponibilità/configurazione cloud non certificata né modificata. Scelta compatibile con frontend Vercel e senza upgrade del suo piano: [Supabase Cron](https://supabase.com/docs/guides/cron), [installazione](https://supabase.com/docs/guides/cron/install), [job e monitoraggio](https://supabase.com/docs/guides/cron/quickstart). I [limiti Vercel Cron Hobby](https://vercel.com/docs/schedules/cron-jobs/usage-and-pricing) prevedono un'esecuzione giornaliera con precisione nell'ora, insufficienti per il requisito.

### UI e rivelazione

`EditionFrame`, tema MUI e navbar riutilizzano l'identità originale dopo il rifiuto esplicito del restyling B07: logo `/logo/fantaclaus.png`, sfondo rosso `fantaPalette.bgGradient`, card chiare/bordo e ombra originali, font sans di sistema e pulsanti arrotondati. La home riprende logo centrale e card della pagina originale, mantenendo soltanto stato iscrizione e CTA correnti; nessuna regola o dato 2025 ripristinato. Palette globale riportata ai valori precedenti, stili bordeaux/verde bosco/serif e slogan aggiunti rimossi. `fantaPrimaryButtonSx`, vicino ai token esistenti, riusa il gradiente giallo/arancio originale per le CTA B07 anche nei dialoghi MUI con portal. Nessun nuovo asset/font/player o dipendenza. TeamBuilder, voti e classifica non modificati.

Home, Magic Link, conferma email, completamento profilo, iscrizione e admin mantengono le funzionalità B07. `AvatarPicker` usa radio reali; modifiche nominative in dialogo; configurazioni e azioni raggruppate per fase. Liste fittizi compatte con modifica su richiesta. Avatar, pannelli amministrativi e rivelazione usano i token esistenti o il tema MUI, senza una palette parallela. La busta animata eredita colori/superficie da `fantaPalette` attraverso variabili CSS; «Scopri il destinatario» è un normale Button MUI condiviso con il resto del prodotto.

La home rimane Server Component; i pulsanti di navigazione usano `LinkButton` client, che importa Next Link internamente. Non passare funzioni come `component={Link}` da una route server a MUI client: le proprietà devono essere serializzabili. Il test HTTP/SSR verifica il rendering delle varianti anonima/account/admin oltre alla build della route dinamica.

`SecretSantaAdmin` riusato nell'ufficiale e nelle simulazioni. `RecipientReveal` recupera dati da endpoint personale dopo il mount, attende il POST persistito prima dell'animazione CSS di 1,1 secondi, offre «Mostra subito», focus sul destinatario, live region, reduced motion e cleanup di richieste/timer. Polling/focus aggiornano disponibilità senza determinare sorteggio o autorizzazioni. Le prime rivelazioni sono nel DB, non nel localStorage. La route `/admin/simulazioni/[id]/partecipanti/[participantId]` passa soltanto metadati del fittizio e riusa lo stesso componente; nessun destinatario nelle props.

Skill applicate: Supabase, Supabase Postgres Best Practices (lock/ACL), React Best Practices e guida design/local preview di Sites. Nessuna skill specializzata frontend design installata; assenza dichiarata prima dell'implementazione. Nessun asset Lottie disponibile: scelta CSS senza dipendenze aggiuntive. QA browser finale demandata all'utente su richiesta esplicita, senza certificare prove non concluse; dettagli nell'audit.

## Collegamento cloud e destinazione Vercel — 30 novembre 2026

Il percorso 2026 usa già URL Supabase configurabile, chiave pubblica e sessione SSR; non richiede modifiche alle query per passare dal locale al cloud. `npm run dev` legge gli env Next e usa il progetto configurato; `dev:local` rimane un comando Docker esplicito che forza il loopback. `.env.example` descrive ora il cloud; `.env.local`, escluso da Git, è stato preparato con l'URL richiesto e completato dall'utente con la chiave pubblica. Destinazione hosting dichiarata: Vercel, dominio `https://fanta-claus.vercel.app`; env e callback da verificare nel servizio, nessun deployment eseguito.

`scripts/check-supabase.mjs` riusa i validatori di configurazione/edizione e carica gli env con `@next/env` già fornito da Next. Esegue solo GET su impostazioni Auth e tre RPC di lettura, senza sessioni, email, migrazioni o payload personali nei log. Esito cloud attuale: Auth e `edition_status` rispondono, `my_account` e `list_simulations` rifiutano l'anonimo. Verificata anche una copia isolata di Next contro il cloud: home/login/API edizione HTTP 200, profilo anonimo reindirizzato al login, API simulazioni anonima HTTP 401. Il processo temporaneo sulla porta 3026 è stato arrestato; 3000/3001 ospitano altri progetti al momento della verifica.

Il plugin ha acquisito il catalogo effettivo del progetto e applicato, dopo autorizzazione esplicita, un bootstrap atomico delle quattro migrazioni locali. Schemi `fc_api`/`fc_private`, guard Auth e simulazioni sono installati; unica ufficiale 2026 inattiva, nessuna simulazione o fixture locale. Le sette tabelle storiche restano in `public` con righe invariate, RLS forzata e grant applicativi revocati. L'utente ha impostato soltanto `fc_api` come schema Data API esposto. Verificato anche il server personale già attivo su `http://localhost:3003`; `.env.local` allineato a tale origin. Dopo il salvataggio Auth dichiarato dall'utente, una richiesta Magic Link è stata accettata: primo account creato, bootstrap monouso consumato, conferma email/profilo e ruolo ancora da completare. Nessuna sessione acquisita dall'operatore. Restano le prove cloud con identità distinte, SMTP pubblico/primo admin e Vercel. La build resta priva di operazioni di migrazione; cronologia remota consolidata e limiti nel [runbook](IDENTITY_EDITION_RUNBOOK.md#supabase-online-e-vercel--30-novembre-2026). Le sezioni datate sotto documentano gli snapshot locali precedenti.

## B06 — runtime locale e simulazioni, 20 novembre 2026

Questa sezione prevale sui limiti locali degli snapshot sottostanti. Base Git `7939304`, branch mantenuto `codex/b01-b02`. Nessuna infrastruttura cloud, scrittura remota, migrazione di produzione o deployment.

Due stack Docker/Supabase CLI **3.2.0**, separati per progetto, rete, database e volumi:

| Uso | Progetto | App | API / PostgreSQL / Studio / Mailpit |
| --- | --- | --- | --- |
| Collaudo personale persistente | `fanta-claus-local` | localhost:3000 | 54321 / 54322 / 54323 / 54324 |
| Integrazione usa e getta | `fanta-claus-test` | localhost:3100 | 55321 / 55322 / 55323 / 55324 |

Versioni rilevate dai container: PostgreSQL **17.12** (`17.12.0.000`), GoTrue **2.198.0**, PostgREST **16.5**, Mailpit **1.31.3**, Kong **2.8.1**; Docker Desktop **4.72.0**, Engine **29.4.2**, Linux/WSL2. Studio e postgres-meta disponibili; esclusi storage, realtime, edge runtime, analytics e pooler, non necessari al perimetro attuale. Mailpit intercetta le email senza inviarle all'esterno. Solo `fc_api` esposto dalla Data API.

`scripts/local-runtime.mjs` copia config/migrazioni/template in `.local/dev` o `.local/test`, senza link remoto o file env. Usa CLI npm bloccata, socket Docker locale fisso, variabili Supabase/PostgreSQL/Docker ambientali rimosse e URL verificati dal comando status. SQL privilegiato ammesso soltanto nel container dal nome e dall'etichetta di progetto attesi. Output con chiavi catturato e omesso; gli errori sono sanificati. La CLI v3 usa il locale per default: non viene passato il vecchio flag `--local`, non più supportato. Il wrapper non accetta target o argomenti arbitrari; `db reset` è raggiungibile soltanto per `test`. `dev:local` avvia stack/migrazioni e Next senza reset o fixture; forza tutte le variabili Supabase usate dall'app sul locale, anche se esistono env nel repository. Cache Next separate `.next-local` / `.next-e2e`; callback escluse dai log di sviluppo.

### Dati e autorizzazioni delle simulazioni

La quarta migrazione estende il modello esistente. `games.kind='simulation'` rimane il contenitore; `simulations` aggiunge nome, autore, revisione e tempo congelato opzionale. FK composta `(game_id,edition_id,kind)` impedisce di etichettare come simulazione l'ufficiale. `simulation_participants` contiene UUID e profilo fittizio, senza email, FK Auth o sessioni. Nessuna scrittura a `profiles`, `auth.users`, membership reali o configurazioni globali durante le operazioni di simulazione.

Browser → API `/api/admin/simulations[/id[/participants]]` → client SSR con JWT utente → RPC `fc_api` → tabelle private. Pagina integrata in `/admin` tramite «Gestisci simulazioni»; elenco e dettaglio `/admin/simulazioni[/id]`. Guard Next e DB verificano l'admin dell'edizione **2026** su ogni lettura/mutazione. Tutti gli admin 2026 possono collaborare sulle simulazioni 2026; l'autore non introduce un nuovo ruolo. ID ufficiali, inesistenti o di altre edizioni sono rifiutati. Nessuna gestione simulazioni 2027 implicita.

Le tre nuove tabelle (incluse le impostazioni locali descritte sotto) hanno RLS forzata e nessun grant client, anche per service role. Le nuove RPC sono SECURITY DEFINER con search_path vuoto e grant nominativi. Gli helper privati non sono eseguibili dai client. Secret Santa mantiene zero grant/endpoint di lettura anche per admin; i contenitori di assegnazione esistenti non sono usati da B06.

Ogni mutazione di una simulazione blocca la sua riga e verifica `revision`; modifica, partecipante e incremento versione sono nella stessa transazione. Due richieste sulla stessa versione producono un successo e un conflitto `PT409`/HTTP 409, senza scrittura perdente. Il client conserva l'errore e permette di ricaricare lo stato. Cancellazione con nome e versione confermati: elimina la sola config e il contenitore verificato; FK cascade eliminano metadata e personaggi di quella partita. Le future dipendenze B07–B09 richiederanno gestione esplicita, senza un reset globale.

`fc_private.game_now(game_id)` restituisce il tempo DB nell'ufficiale e quello congelato, se presente, soltanto nella simulazione selezionata. `game_registration_open(game_id)` è la regola condivisa da iscrizioni ufficiali e fittizie, con confine esclusivo alla scadenza. `game_roster(game_id)` è l'adattatore privato per identità reali/fittizie: i futuri servizi di dominio devono ricevere questo contesto, senza clonare algoritmi. Sorteggio, stato di esecuzione/rivelazione, builder e risultati non sono simulati artificialmente. B07 dovrà estendere il contenitore delle assegnazioni al roster fittizio rispettandone la riservatezza.

### Fixture locale e prove

`local_rehearsal` è vuota nelle migrazioni. Soltanto `local:prepare`, dopo verifica del container locale e dell'ufficiale inattiva/non bloccata, inserisce un'autorizzazione di collaudo per sette giorni e apre le iscrizioni del database locale con scadenza. Questo consente la registrazione a ufficiale inattiva; non autentica utenti né assegna privilegi. Nessuna RPC/grant consente ai client di attivare il flag. L'admin locale viene creato con un vero Magic Link Mailpit e promosso tramite `set_edition_admin`; nessun ruolo nei metadata. I form mostrano il contesto locale e nascondono il comando di attivazione durante la prova. Il normale avvio non rinnova la fixture. `local:prepare` è idempotente per account/profili, conserva simulazioni e storico; il rinnovo modifica esplicitamente finestra e apertura locali.

`test:local` ricostruisce soltanto il database usa e getta, applica l'intera catena anche sopra sette tabelle legacy di fixture e confronta digest, RLS/ACL e SECURITY DEFINER. `test:supabase` usa GoTrue/Mailpit/PostgREST reali, identità A/B/più admin, SQL con ruoli client e mutazioni concorrenti. `test:e2e` usa Playwright **1.65.1** e Edge installato, Next reale e quattro contesti browser distinti (A, B, admin, anonimo). Il runner fotografa i sorgenti correnti in `.local/e2e-app/<UUID>` senza env, con `next-env` e cache propri: non compete con l'HMR del server personale. Il JWT test dura 120 secondi; il test attende anche la tolleranza di 30 secondi di PostgREST prima di esigerne il rifiuto, e verifica il refresh SSR reale. Token e trace di rete non vengono salvati; screenshot in `.local/e2e` ignorati da Git. I form Auth/profilo/simulazioni restano disabilitati fino all'idratazione per non perdere input inseriti prima dell'attivazione React. Gli screenshot preservano il cursore, evitando mutazioni di stile del test durante l'idratazione. I test isolati e smoke con stub rimangono separati. Evidenze finali e limiti nell'[audit](AUDIT_REPORT.md).

Le sole nuove dipendenze dirette sono di sviluppo: CLI Supabase per riproducibilità e Playwright per browser E2E. Non serve una CLI globale o un browser a pagamento; su Windows il test usa Edge già presente. npm ha deduplicato `jose` alla patch compatibile 6.2.18 richiesta anche dalla CLI; regressioni JWT storiche conservate. Nessun package manager cambiato.

## Architettura implementata B03+B04+B05 — 20 novembre 2026

Questa sezione prevale sugli snapshot B01+B02 e 2025 sottostanti. Implementazione locale sul branch esistente `codex/b01-b02`, senza cambi branch, commit o accessi a produzione. Le nuove migrazioni non sono applicate al servizio ospitato. I limiti e la procedura operativa sono nel [runbook](IDENTITY_EDITION_RUNBOOK.md).

```text
src/lib/supabase/           client SSR per richiesta, config pubblica, cookie HttpOnly
src/proxy.ts               getUser, refresh cookie richiesta/risposta, private/no-store
src/lib/auth.ts            identità Supabase verificata, profilo e ruolo DB 2026
src/lib/identity-contracts.ts  avatar e contratti runtime account/edizione/admin
src/lib/edition.ts         stato corrente 2026, errori RPC senza dettagli DB
src/app/auth/              conferma esplicita token hash e fallback PKCE sicuro
src/app/api/auth/          Magic Link e conferma, senza password/codici legacy
src/app/api/profile/       lettura personale, inizializzazione, solo avatar in PATCH
src/app/api/enrollment/    membership corrente, nessun ID caller di partita/edizione
src/app/api/admin/edition/ attivazione manuale e configurazione iscrizioni
src/app/api/admin/participants/  elenco 2026 e correzione nomi con ruolo DB
src/app/profilo/ProfileEditor.tsx, admin/EditionAdmin.tsx  UI temporanee MUI
src/legacy2025/            sorgenti/handler B01+B02 preservati, fuori App Router
supabase/migrations/       tre migrazioni transazionali versionate
supabase/config.toml       stack locale, solo fc_api, Auth conferme e Mailpit
tests/db-integration.mjs   PostgreSQL/PGlite: RLS, ACL, vincoli, legacy, recupero
scripts/test-supabase-local.mjs  integrazione reale predisposta, non eseguita
```

Browser → API/pagine Next → client SSR con chiave pubblica e JWT utente → `fc_api` RPC → tabelle `fc_private`. Il browser non riceve service role, mappa di assegnazioni, profili altrui o dati 2025. Gli endpoint storici ora restituiscono 410 senza query. Le vecchie UI di builder/voti/punteggi restano conservate e testate, ma non sono collegate alle pagine 2026. È una variazione intenzionale: regole 2025 non diventano automaticamente regole 2026.

### Identità, autorizzazioni e sessioni

Supabase Auth UUID separato dal profilo personale; email sempre da Auth verificato. `getUser()` verifica la sessione sul server; ruolo riletto da `edition_admins`, senza fiducia in metadata, cookie legacy, localStorage, header o ID nel body. `@supabase/ssr` 0.12.7 richiede Supabase JS almeno 2.114: installata/bloccata 2.119.2 per rispettare il peer, con lock npm aggiornato. PGlite 0.5.17 è dipendenza soltanto di test. Il resto dello stack B01+B02 è preservato.

Client Auth solo server e cookie HttpOnly, SameSite=Lax, Secure in produzione. Proxy Next 16 aggiorna richiesta e risposta dopo refresh; pagine/API non condividono cache personali. `APP_ORIGIN` determina i redirect, con destinazione fissa e callback consentite. Token hash monouso consumato solo dopo il clic e POST same-origin; PKCE disponibile come fallback. Logout reale Supabase della sessione corrente e cancellazione del vecchio cookie; access JWT copiati restano soggetti alla scadenza standard Supabase, senza promettere revoca istantanea.

GET `/api/session` conserva per compatibilità della navbar il campo visuale `ownerId`, che ora contiene esclusivamente l'UUID Auth verificato; non implica alcuna associazione al vecchio `players.owner_id`. I nuovi contratti personali usano `userId`.

Profilo inizializzato una sola volta: nome/cognome non modificabili dal partecipante, avatar mediante enum applicativo e CHECK DB. Admin per edizione (scelta prudente D03 da confermare) correggono solo partecipanti dell'ufficiale 2026, senza poteri su Secret Santa. Procedura privilegiata di concessione/revoca non esposta; nessun admin seeded. Bootstrap del primo account separato e monouso. Guard Auth blocca cambio UUID/email/password successiva; consente il temporaneo hash interno GoTrue e lo elimina alla verifica email. La compatibilità del guard con GoTrue reale è ancora da collaudare.

### Database, edizione e storico

`fc_private`: `profiles`, `editions`, `edition_admins`, `games`, `game_config`, `participations`, `secret_assignments`, `auth_bootstrap`. RLS abilitata/forzata su tutte; niente DML diretto per ruoli client. SELECT solo sui propri profilo/ruoli/membership. Le RPC esplicitamente autorizzate applicano verifiche server/DB e operazioni composte in transazione. RPC definer con search_path vuoto e proprietario infrastrutturale BYPASSRLS verificato; nessun ruolo applicativo acquisisce tale privilegio. Default globali del ruolo migratore e default per schema chiusi per i futuri oggetti; grant espliciti, nessun EXECUTE pubblico automatico.

Solo l'ufficiale 2026 è disponibile nell'app normale. Edizione inizialmente inattiva, iscrizioni chiuse senza date inventate. Attivazione con conferma testuale amministrativa distinta dall'apertura iscrizioni. Account, accesso e membership sono passaggi distinti: login esistenti resta consentito dopo chiusura; trigger su creazione Auth e RPC di iscrizione controllano gate/tempo DB anche fuori UI. Join e chiusura coordinati tramite row lock; retry su membership già presente idempotente. Vincoli composti impediscono riferimenti tra partite/edizioni. Contenitori per future simulazioni e assegnazioni predisposti, nessun ciclo simulazione/sorteggio/rivelazione implementato.

La quarantena legacy modifica soltanto RLS e ACL delle sette tabelle `public` esistenti, revocando anche service role. Nessun movimento/cancellazione/riscrittura di righe, nessuna mappatura Auth o reinterpretazione di santa/receiver/punteggi. I CSV documentano parte dello schema: fixture fedele alle informazioni disponibili, non baseline completa. View/RPC/trigger/proprietari non forniti e i due schemi esposti richiedono inventario prima di produzione. In hosting occorre impostare manualmente solo `fc_api` come schema applicativo esposto e disattivare autoesposizione; il config locale non modifica il Dashboard.

### Configurazione e prove

`.env.example`: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `APP_ORIGIN`; fallback delle variabili pubbliche preesistenti. Service role e `SESSION_SECRET` non servono al percorso 2026. Wrapper CLI locale senza comandi remoti, configurazione callback/template e Mailpit predisposti; CLI assente e Docker daemon non disponibile. Nessun provider SMTP scelto; consegna pubblica non verificata e configurazione SMTP richiesta prima del rilascio.

Build isolata e smoke SSR con stub, test applicativi e PostgreSQL/PGlite hanno evidenze distinte in [AUDIT_REPORT.md](AUDIT_REPORT.md). PGlite verifica motore SQL/RLS reale ma usa fixture per `auth.users`/`auth.uid()` e non esegue GoTrue/PostgREST o concorrenza multi-connessione. Backup directory PGlite, rollback locale e riapplicazione verificati; backup/ripristino Supabase e integrità 2025 reale restano bloccanti. Nessuna migrazione ufficiale pronta prima di tali prove.

## Struttura implementata B01+B02 — 20 novembre 2026

Questa sezione descrive il codice modificato sul branch `codex/b01-b02`. Le sezioni successive preservano lo snapshot storico del 19 novembre: versioni, assenze e vulnerabilità lì descritte non rappresentano lo stato aggiornato. Nessuna modifica a schema, policy, edizioni o dati remoti.

**Stack verificato localmente:** Node 24.14.0, npm 11.11.1, Next/eslint-config-next 16.4.6, React/React DOM 19.2.9, MUI/icone 7.3.6, Supabase JS 2.86.2, jose 6.1.3, TypeScript 5.9.3, ESLint 9.39.1. Aggiunti `server-only` 0.0.1, Vitest 5.1.1, jsdom 29.1.1 e Testing Library React/DOM. Tipi Node allineati a 24; runtime dichiarato Node 24/npm 11. Nessun aggiornamento maggiore di React, MUI o Supabase.

```text
src/lib/
  api.ts              # errori HTTP/no-store, JSON limitato, Origin, validatori primitivi
  auth.ts             # cookie verificato -> players autorevole -> requirePlayer/requireAdmin
  serverConfig.ts     # URL server/service role e SESSION_SECRET >=32 byte
  supabaseAdmin.ts    # client lazy server-only; persistSession/refresh disabilitati
  session.ts          # JWT HS256, cookie e token coerenti per 30 giorni
  settings.ts         # letture fail-closed, flag legacy, ISO, punti e finestre server
  references.ts       # controllo applicativo riferimenti esistenti
  teams.ts            # lettura/validazione team e impronta del contenuto
  writeLock.ts        # serializzazione soltanto nel processo corrente
  leaderboard.ts      # calcolo 2025 condiviso; nessuna inversione santa/receiver
  awards.ts, votes.ts # proiezione premi e tipi/alias canonici
  contracts.ts        # validazione runtime dei nuovi contratti client
  clientApi.ts        # HTTP client e logout/conferma cambio auth
  useAuth.ts          # identità da /api/session, refresh eventi/focus
src/components/VotingPanel.tsx  # voto aggiornato solo dopo persistenza
scripts/              # build con env inerti e smoke HTTP locale
tests/                # query fake, sessioni reali jose, handler e UI jsdom
```

Il client Supabase browser è stato rimosso: nessuna query diretta da componenti a `players` o `teams`. Il cookie legacy non è diventato Supabase Auth; il server usa ancora la service role con controlli espliciti. Non si deduce da questo cambiamento che la Data API sia protetta: chi possiede una chiave pubblica già distribuita resta soggetto ai grant/RLS reali non verificati.

### Confini e contratti effettivi

- `requirePlayer` verifica JWT e player attuale; `requireAdmin` richiede `is_admin === true` letto dal DB. Errori di verifica DB non si trasformano in identità anonima o permesso. ID nel body/query sono verificati rispetto alla sessione; header ID ignorati.
- Tutte le mutazioni amministrative e letture admin (base-data, gifts, awards, vote-points) protette. GET deadline/pubblicazione e categorie restano pubbliche. `?preview=1` richiede admin; il normale GET leaderboard non usa più header o cookie admin per svelare risultati anticipati.
- Nuovo GET `/api/session`: solo identità/nome/ruolo del chiamante oppure null. Nuovo GET/PUT `/api/team`: solo squadra personale; PUT con membri, capitano e versione. Restano **vincoli 2025** (massimo 7, nessun duplicato, capitano membro o null), non regole 2026 approvate.
- Voti GET/POST dalla sessione. POST verifica target, autovoto, tipo canonico, finestra e pubblicazione. Entrambi gli endpoint personali rifiutano impersonificazione; nessuna promozione autonoma.
- Team scrivibile prima della deadline configurata; voti dalla deadline team inclusa alla chiusura 2025 esclusa, in `gameConfig.ts`. Pubblicazione blocca entrambe le mutazioni. Deadline mancante/invalida sospende le scritture. Controlli ripetuti prima del write, ma non atomici con il commit DB.
- Cookie HttpOnly/SameSite=Lax/Secure in produzione, Path=/, Max-Age e token 30 giorni. Logout comune attende successo e rimuove il cookie; localStorage contiene solo un segnale di refresh auth e pulizia delle vecchie chiavi, nessuna autorità d'identità. Revoca individuale dei JWT non introdotta.
- Limite login in memoria: 10 tentativi/codice/minuto e 120 totali/minuto/processo; codici indicizzati con hash, nessun affidamento a header IP e nessun log di codici. Difesa transitoria non distribuita, da sostituire con B04 e verificare sull'hosting.
- API con `Cache-Control: no-store`; mutazioni rifiutate se Origin diverso o Sec-Fetch-Site cross-site. JSON massimo 16 KiB, campi ammessi espliciti, limiti tecnici stringhe/numeri, riferimenti e ISO con fuso verificati. Richieste senza Origin restano utilizzabili dai client HTTP; SameSite e JSON completano la difesa browser.
- Gift esistente aggiornato solo nei campi forniti, senza upsert che annulli omissioni; nuovo gift richiede categoria e usa default bonus 0/receiver null. Null receiver esplicito è distinto dall'omissione. UI salva categoria al cambio e bonus all'uscita dal campo, con rollback su errore.
- Reset globale disabilitato (410 per admin, 401/403 per altri) e comando distruttivo rimosso dalla UI. Nessuna query di cancellazione globale residua.

### Persistenza, risultati e limiti

Builder senza cache ripristinabile: nessuna scrittura al caricamento, né dopo errore iniziale. Una scrittura alla volta nella UI; comandi sospesi durante il salvataggio, errori con retry/ricaricamento, conferma subordinata alla ricevuta. Versione è SHA-256 del contenuto letto; server serializza verifica/scrittura per owner **nel singolo processo**. Retry con contenuto già persistito è idempotente. Questo non è compare-and-swap atomico distribuito: due istanze possono ancora leggere la stessa versione e sovrascrivere. Richiede schema/versione/transazione verificati in B03; nessun vincolo inventato.

Calcolo storico estratto senza cambiare moltiplicatore, destinatario dei punti o ex aequo. Configurazione, flag e normalizzazione voti condivisi con awards; errori necessari falliscono esplicitamente. Dettaglio dei singoli votanti soltanto nell'anteprima admin; pubblico conserva composizioni/zeri prima della pubblicazione e punti/vincitori dopo. La pagina classifica consuma un unico payload, distingue errore e vuoto e aggiorna lo stato ogni 15 secondi/focus. Home/profilo aggiornano clock/configurazione; riepilogo personale riletto al lock e dopo ricevute tardive dei salvataggi. Nessuno snapshot DB atomico o scoping annuale implementato; paginazione e limite Data API non verificati.

### Configurazione e verifiche

Variabili server: `SESSION_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, **`SUPABASE_URL` preferita a runtime**, con fallback compatibile `NEXT_PUBLIC_SUPABASE_URL` (incorporata da Next durante la build). `NEXT_PUBLIC_SUPABASE_ANON_KEY` non è più usata dall'app. Config validate quando necessarie; nessun valore di produzione richiesto per build/test. Il marcatore server-only impedisce import privilegiati nel bundle client.

Script: `typecheck`, `test` (run), `test:watch`, `check` (lint/tsc/test), `build:isolated`, `test:smoke`, oltre agli script originali. Il build runner forza URL loopback inerte e placeholder; lo smoke avvia Next compilato e uno stub REST su porte loopback effimere, poi arresta i processi. Non è un test PostgreSQL/RLS. Fixture unit test sostituiscono la rete esterna e registrano scritture/rifiuti. 145 test e 33 controlli smoke conclusivi; esiti e tentativi falliti in [AUDIT_REPORT.md](AUDIT_REPORT.md).

## Snapshot storico del 19 novembre 2026

Snapshot del **19 novembre 2026**, commit `0b21649`, branch `main`. Descrive i sorgenti presenti, non una proposta di nuova architettura. Configurazione e comportamento remoto non verificati. Le valutazioni e le proposte sono in [AUDIT_REPORT.md](AUDIT_REPORT.md) e [ROADMAP.md](ROADMAP.md).

Il consolidamento dei requisiti del 19 novembre 2026 non modifica questo snapshot: Magic Link Supabase Auth, profili modificabili, edizioni, iscrizioni, Secret Santa, ruoli 2026 e simulazioni restano funzionalità future. Requisiti approvati e scelte tecniche ancora da valutare sono separati in [PROJECT_SPEC.md](PROJECT_SPEC.md). Seconda istanza Supabase, deployment di collaudo, scheduler, nuove tabelle e player Lottie non sono stati introdotti o scelti in questa sessione.

## Stack e versioni

Le versioni risolte derivano dal lockfile v3; `node_modules` non è presente, quindi non sono versioni installate osservate.

| Pacchetto | Dichiarazione package.json | Versione package-lock.json |
| --- | --- | --- |
| Next.js | `16.0.7` | `16.0.7` |
| React / React DOM | `19.2.0` | `19.2.0` / `19.2.0` |
| Material UI / icone | `^7.3.6` | `7.3.6` / `7.3.6` |
| Emotion React / styled | `^11.14.0` / `^11.14.1` | `11.14.0` / `11.14.1` |
| supabase-js | `^2.86.2` | `2.86.2` |
| jose | `^6.1.3` | `6.1.3` |
| TypeScript | `^5` | `5.9.3` |
| ESLint | `^9` | `9.39.1` |
| eslint-config-next | `16.0.7` | `16.0.7` |
| @types/node | `^20` | `20.19.25` |
| @types/react / react-dom | `^19` / `^19` | `19.2.7` / `19.2.3` |

Progetto npm privato, versione `0.1.0`. Lockfile: 447 pacchetti esclusa la voce root, incluso il tooling; manifest e dipendenze root del lock sono allineati. Nessun package manager alternativo dichiarato, nessun campo `engines` o `packageManager` nel manifest. Next bloccato richiede Node `>=20.9.0`, supabase-js `>=20.0.0`. Host dell'audit: Node `v24.14.0`, npm `11.11.1`; runtime Vercel non verificato.

Tutte le dipendenze dirette hanno utilizzi rilevabili: Next/React per il framework, MUI/Emotion per tema e UI, Supabase per query, jose per JWT; tooling per TypeScript e lint. Non risultano librerie di stato globale, validazione runtime, test o Lottie dichiarate. Non è necessario sostituire lo stack per principio.

## Organizzazione

```text
src/
  app/
    layout.tsx                 # layout server, metadata e provider tema
    page.tsx                   # home client
    login/page.tsx             # accesso client
    profilo/                   # entry server protetta e shell client
    admin/                     # pagina client e pannello amministrativo
    classifica/page.tsx        # classifica client
    categorie-regali/          # wrapper server e vista client
    api/                       # 14 route, 21 handler HTTP
    globals.css
    page.module.css            # residuo template non importato
  components/                  # builder, navbar, podio e classifica riutilizzabile
  lib/                         # sessione e client Supabase pubblico/privilegiato
  data/                        # 32 partecipanti statici e categorie esempio inutilizzate
  config/gameConfig.ts         # deadline statica non importata
  theme/                       # createTheme e token fantaPalette
public/                        # immagini, icone e SVG del template
```

Non risultano SQL, schema dichiarativo DB, migrazioni, seed, tipi Supabase generati, middleware/proxy, server actions (`use server`), funzioni RPC, servizi di dominio separati, test, workflow CI o `vercel.json`. Un'assenza nel repository non prova l'assenza di un trigger o di una protezione configurata sul servizio.

## Flussi e confini di fiducia

```mermaid
flowchart TD
  Browser[Browser: pagine client, stato React e localStorage]
  Profile[Pagina server /profilo]
  Login[API login/logout]
  API[Route Handler Next.js]
  PublicClient[Client Supabase con chiave pubblica]
  AdminClient[Client Supabase con service role]
  DB[(Supabase: 6 tabelle referenziate)]
  Browser --> Login
  Login -->|cookie JWT applicativo| Browser
  Browser --> Profile
  Profile -->|verifica JWT e passa ownerId| Browser
  Browser --> API
  Browser --> PublicClient
  PublicClient -->|players e teams; RLS non verificata| DB
  API --> AdminClient
  AdminClient --> DB
```

Il cookie applicativo non viene passato al client Supabase e non risultano chiamate `supabase.auth`. Di conseguenza non c'è, nei sorgenti, un'identità Supabase Auth collegata alle query browser. Le API usano la service role e devono applicare i propri controlli: le policy RLS non compensano un handler privilegiato privo di autorizzazione. Supabase documenta che le service key possono bypassare RLS e che `auth.uid()` è nullo in assenza di un access token utente. [RLS Supabase](https://supabase.com/docs/guides/database/postgres/row-level-security).

### Frontend e stato

- Stato locale con `useState`, caricamenti in `useEffect`, derivati con `useMemo`; nessun context applicativo per identità o stato del gioco. `AppThemeProvider` fornisce soltanto il tema.
- Identità visuale in `fanta_owner_id` e `fanta_is_admin`, sincronizzata nella navbar tramite eventi `storage` e `fanta-auth-change`.
- Squadre memorizzate anche in localStorage con chiave per owner, senza edizione né versione di reset. I componenti non inviano uno stato di salvataggio confermato al profilo.
- Componenti grandi: `AdminRegaliClient.tsx` 1.721 righe fisiche, `ProfiloClientShell.tsx` 966, classifica 747, `TeamBuilder.tsx` 494. Logica dati, regole, stato e presentazione sono nello stesso file.
- `VotingPanel` è interno alla shell profilo; il pannello admin concentra quattro caricamenti iniziali autonomi e tutte le operazioni di gestione.
- `/profilo` è l'unica pagina con una guard server esplicita. `/admin` carica la pagina client, poi il suo endpoint protetto rifiuta chi non è admin. `/categorie-regali` ha solo una guard localStorage; `/classifica` non richiede sessione.

### Sessione effettiva

`src/lib/session.ts` firma JWT HS256 con `SESSION_SECRET`, payload `ownerId`, scadenza 30 giorni. Lettura tramite `cookies()` e verifica con `jose.jwtVerify`; controlla che ownerId sia una stringa non vuota. Non configura issuer/audience, `jti`, refresh o revoca per sessione; `getSessionFromCookies` non verifica da solo l'esistenza attuale di un player.

Cookie HttpOnly, SameSite=Lax, Secure soltanto in produzione, Path=/; alla creazione non ha Max-Age/Expires, dunque cookie di sessione del browser, mentre il token ha durata 30 giorni. Queste due durate non vanno confuse. Logout API cancella il cookie; un token copiato rimane verificabile fino a scadenza. Nessuna protezione Origin/CSRF esplicita nei Route Handler: SameSite aiuta su parte dei vettori, ma la copertura va verificata in ambiente di test.

I controlli admin sono duplicati in base-data e gifts e interrogano `players.is_admin`. L'anteprima classifica usa invece un owner ID nell'header inviato dal browser. La service role è importata soltanto dai Route Handler rilevati, non dai componenti client; non ha però un vincolo `server-only` esplicito.

## Inventario API e autorizzazione effettiva

Ogni percorso corrisponde a `src/app/api/<percorso>/route.ts`. Nessun endpoint è stato invocato sul servizio reale.

| Percorso | Metodi | Dati/effetto | Autorizzazione nel codice |
| --- | --- | --- | --- |
| `/api/login` | POST | Cerca players.access_code, crea cookie | Codice non vuoto; nessun rate limit applicativo |
| `/api/logout` | POST | Cancella cookie | Nessuna guard; non modifica DB |
| `/api/categories` | GET | Categorie ordinate per punti/nome | Pubblica |
| `/api/votes` | GET, POST | Legge voti di voter ID; upsert voto | Nessuna sessione; ID dal chiamante |
| `/api/awards` | GET | Vincitori premi | Pubblica, gate flag pubblicazione |
| `/api/leaderboard` | GET | Squadre, punteggi, premi, dettaglio voti | Pubblica; anteprima admin da header non autenticato |
| `/api/admin/base-data` | GET | Nome admin, players, categorie | JWT + verifica players.is_admin; 401/403 |
| `/api/admin/gifts` | GET, POST | Elenco gifts; upsert per santa | JWT + verifica players.is_admin; 403 |
| `/api/admin/categories` | POST, PUT, DELETE | CRUD categorie | **Nessuna** |
| `/api/admin/awards` | GET | Vincitori senza gate pubblicazione | **Nessuna** |
| `/api/admin/vote-points` | GET, POST | Configura i tre premi | **Nessuna** |
| `/api/admin/leaderboard-publish` | GET, POST | Legge/cambia pubblicazione | **Nessuna** |
| `/api/admin/team-deadline` | GET, POST | Legge/cambia/cancella deadline | **Nessuna** |
| `/api/admin/reset-game` | POST | Cancella teams e package_votes | **Nessuna** |

GET di deadline e pubblicazione, benché nel namespace admin, sono usate dalle pagine pubbliche. La futura correzione deve distinguere visibilità delle letture e privilegi delle mutazioni: applicare indiscriminatamente una guard a tutti i metodi interromperebbe questi flussi.

### Validazione e gestione errori

Validazioni ad hoc, senza schema condiviso; i cast su JSON e risposte Supabase non verificano la struttura runtime. Le query filtrano valori con `.eq`, senza SQL dinamico rilevato; non è emersa una concatenazione SQL. La gestione errori è mista: messaggi HTTP, log server, alert browser e talvolta fallback silenziosi. In particolare leaderboard prosegue senza voti in caso di errore e vote-points GET ritorna 200 con zeri anche se la query fallisce.

## Modello dati desumibile dalle query

**Sono contratti di utilizzo, non DDL verificato.** Tipi PostgreSQL, colonne ulteriori, nullabilità effettiva, PK, FK, indici, UNIQUE, CHECK, trigger, policy e grant non sono disponibili. Nessun conteggio di righe remote è stato eseguito.

| Tabella referenziata | Colonne viste nei sorgenti | Relazioni logiche e aspettative del codice |
| --- | --- | --- |
| `players` | `owner_id`, `access_code`, `display_name`, `name`, `is_admin` | owner ID usato da tutti i flussi; login presume ricerca univoca per access_code; altrove nome da name |
| `teams` | `owner_id`, `members`, `captain_id` | un team per owner atteso da upsert; members usato come array di owner ID; capitano atteso tra members solo dalla UI |
| `gift_categories` | `id`, `code`, `label`, `points` | gifts.category_id risolve punti della categoria; codice e nome non sono validati come univoci dal backend |
| `gifts` | `id` (controllo delete categoria), `santa_owner_id`, `receiver_owner_id`, `category_id`, `bonus_points` | un gift per santa atteso dall'upsert; destinatario opzionale; relazione logica con players e categorie |
| `package_votes` | `voter_owner_id`, `target_owner_id`, `vote_type` | una riga per coppia voter/tipo attesa; collegamenti logici a players |
| `game_settings` | `key`, `value` | un valore per key atteso dagli upsert e maybeSingle; nessuno scoping annuale |

Conflitti esplicitamente richiesti: `teams(owner_id)`, `gifts(santa_owner_id)`, `package_votes(voter_owner_id,vote_type)`, `game_settings(key)`. Queste chiamate richiedono vincoli adatti nel database, ma non ne dimostrano la presenza. L'upsert di pubblicazione non specifica `onConflict`: dipende dalla PK effettiva.

Impostazioni note:

| Chiave | Forma attesa di value | Consumatori |
| --- | --- | --- |
| `team_lock_deadline` | `{deadlineIso: string}` | Home, profilo, admin |
| `leaderboard_published` | `{published: boolean}` | Home, classifica, premi, leaderboard, admin |
| `vote_points` | Oggetto con best_wrapping, worst_wrapping, most_fitting numerici | Admin e calcolo classifica |

`readPublishedFlag` nella leaderboard accetta anche boolean/stringhe legacy; awards e GET pubblicazione accettano soltanto `value.published === true`. Il database corrente potrebbe non contenere i formati legacy, ma il contratto del codice è diverso.

### Integrità e concorrenza

- Il calcolo usa `santa_owner_id` e non `receiver_owner_id`; il significato storico non è ricostruibile con certezza dai testi. La specifica riporta la formula completa.
- Le squadre sono array: nessuna FK su ogni elemento né controllo di unicità viene dimostrato dal repository. Duplicati verrebbero conteggiati più volte; capitano non membro non raddoppierebbe alcun punteggio.
- Le scritture singole sono upsert; sequenze di query API non sono transazioni applicative. Reset cancella due tabelle separatamente; delete categoria verifica l'uso e poi cancella con una seconda query.
- Autosave team/gift senza versione o serializzazione: l'ultima richiesta a completarsi può prevalere sull'ultima scelta effettuata.
- Pubblicazione cambia soltanto un flag: risultati ricalcolati a ogni GET su più letture separate, senza snapshot persistito. Modificare categorie, regali o voti cambia anche risultati già pubblicati.
- Tutti i dati sono globali; non risultano `edition_id` o tabelle evento. Ricreare annualmente righe con gli stessi owner/conflitti può sovrascrivere lo storico.

## Configurazione, stili e asset

| Variabile | Uso rilevato | Classificazione |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Client pubblico e admin | Configurazione pubblica |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Client browser | Chiave pubblica; accessi governati da grant/RLS |
| `SUPABASE_SERVICE_ROLE_KEY` | Client privilegiato server | Segreto, mai nel browser |
| `SESSION_SECRET` | Firma/verifica JWT | Segreto server |
| `NODE_ENV` | Flag Secure cookie | Variabile standard runtime |

Nessun `.env*` o esempio di configurazione è presente nella copia esaminata; `.gitignore` li esclude. I valori non sono stati cercati nei servizi né riportati. La configurazione nel processo/deployment non è stata certificata. Client creati a import-time, senza validazione centralizzata fail-fast; non-null assertion `!` non è un controllo runtime.

`next.config.ts` contiene oggetto vuoto; nessun header, rewrite, image remotePatterns, runtime o impostazione sperimentale personalizzata. `tsconfig` abilita strict/noEmit, bundler resolution, JSX react-jsx, target ES2017, allowJs, skipLibCheck e incremental; alias `@/*` → `src/*`. Include tipi generati Next, non presenti in questo checkout privo di build.

MUI `createTheme` in modalità light; `fantaPalette` fornisce gradienti, colori e token. Molti dettagli sono ripetuti in `sx`. Provider senza `CssBaseline` montato, sebbene il tema abbia override per esso; CSS globale conserva `color-scheme: dark` del template. `Playfair Display` è nominato nel login ma non caricato; nessun `next/font` effettivo, contrariamente al README originale. Nessun AppRouterCacheProvider MUI esplicito: SSR, ordine degli stili e idratazione richiedono prova runtime, non sono classificati come bug dimostrati.

Asset locali: logo PNG di 1.715.933 byte, illustrazioni 32–100 KB, icone circa 1–5 KB. Uso di `next/image` per logo e immagini principali, `img` via Box per slot. Nessun asset Lottie. Layout responsive tramite breakpoint MUI, griglie e Drawer mobile; tabelle admin con scroll orizzontale. Nessuna ispezione visuale o misura Lighthouse effettuata.

## Build, deployment e verifica

Script: `dev=next dev`, `build=next build`, `start=next start`, `lint=eslint`. ESLint flat config estende core-web-vitals e TypeScript di Next; ignora `.next`, out, build e next-env. Nessuno script typecheck/test, nessuna suite o pipeline rilevata.

Vercel è il deployment indicato dal contesto dell'utente; nel repository ci sono solo README generico e ignore `.vercel`, senza configurazione che dimostri progetto collegato, dominio, branch di produzione, regioni, ambiente o mitigazioni. Non sono stati effettuati accessi a Vercel o Supabase.

Lint/build non avviabili perché mancano i binari locali; TypeScript non disponibile; test assenti. Audit del lockfile completato dopo un primo errore di rete: 18 pacchetti segnalati (1 critical, 12 high, 4 moderate, 1 low). Questi conteggi npm non coincidono con le priorità dell'audit applicativo. Dettagli, fonti e limiti in [AUDIT_REPORT.md](AUDIT_REPORT.md).

## Parti non utilizzate e duplicazioni

- Nessun import/uso rilevato per `LeaderboardPublic`, `defaultGiftCategories`, `TEAM_LOCK_DEADLINE_ISO` e `page.module.css`.
- Nessun riferimento nei sorgenti per `wall-clock.png`, `next.svg`, `vercel.svg`, `file.svg`, `globe.svg`, `window.svg`. Non cancellati: usi esterni o dinamici non dimostrati.
- `/api/awards` contiene il gate pubblico corretto come intenzione, ma la pagina classifica usa la variante admin; non è dimostrato che l'endpoint pubblico abbia consumatori esterni.
- Tipi VoteType, team/member score, algoritmi awards e configurazioni di stile ripetuti; login e profilo/navbar hanno percorsi auth/logout distinti.
- I partecipanti statici sono ancora usati; non sono seed morti. Categories esempio sono invece non importate. Nessuna di queste osservazioni autorizza un refactor indiscriminato.
# Registro per destinatario — 18 dicembre 2026, pubblicato

La migrazione `20261218084033_official_gift_registry_by_recipient.sql` lascia i record associati al donatore e usa `secret_assignments` per leggere e salvare per destinatario. La RPC precedente di scrittura viene spostata nello schema privato senza grant client; la nuova RPC restituisce solo destinatari. La migrazione conserva i record esistenti e interrompe la lettura se manca il collegamento al sorteggio. Il rollback `supabase/rollback/official-gift-registry-by-recipient.sql` ripristina le RPC precedenti senza cancellare record, ma ripristina anche la visibilità amministrativa per donatore: usarlo solo con il precedente rilascio applicativo. La migrazione è stata verificata con dati fittizi e rollback su Docker locale e applicata online su autorizzazione; 33 assegnazioni e zero registrazioni sono rimaste invariate. Codice pubblicato con commit `69fbe00`.

# Registro ufficiale regali e catalogo regolamento — 15 dicembre 2026

Le route server `/admin/regali` e `/admin/regolamento` usano l’identità Auth verificata da `currentAccount`; i rispettivi endpoint ripetono `requireAdmin`, validano il payload e chiamano RPC `fc_api`. Il client delle registrazioni riceve un DTO senza punti/soglie, senza squadre, classifica o assegnazioni Secret Santa. La RPC di scrittura ricava partita e roster ufficiali dal server, salva fatti per donatore e usa la revisione del record; conflitti restituiscono 409. Nessun dato di punteggio viene copiato nelle registrazioni.

La migrazione `20261215113305_official_gift_registry_and_rules.sql`, applicata al Supabase remoto autorizzato, aggiunge tabelle private distinte per fatti, catalogo e stato di pubblicazione; RLS è forzata e non sono concessi accessi diretti. I valori iniziali derivano da `src/app/profilo/regole/rulebook.ts`. L’identità delle sei regole speciali è fissa nel codice/DB; non si possono aggiungere algoritmi dall’interfaccia. Dopo la prima registrazione si bloccano i campi strutturali e semantici, mentre i parametri numerici restano modificabili fino al flag di pubblicazione definitiva.

Il blocco strutturale usa la presenza di almeno una registrazione come proxy dell’inizio dello scambio, perché il modello attuale non ha un evento separato di avvio scambio; non viene aggiunta o cambiata una scadenza. La tabella di pubblicazione è pronta ma il motore ufficiale dei punteggi e il flusso di pubblicazione non esistono ancora: il flag diventerà effettivo quando saranno integrati. La migrazione è stata provata con PGlite ma non applicata al database remoto.

**Modifica voti ufficiali — 21 dicembre 2026:** fino alla chiusura ogni partecipante con squadra valida può modificare la propria scheda confermata. La RPC sostituisce atomicamente i tre voti dopo le verifiche di sessione, revisione e finestra; errori conservano la scheda precedente. Le prove private restano definitive. Migrazione remota `20261221120748_official_ballot_editing`; ripristino della conferma unica in `supabase/rollback/official-ballot-editing.sql`, senza cancellare voti. Test isolati su sostituzione, errore, separazione utenti, scadenza e accesso anonimo; test UI mirati.
