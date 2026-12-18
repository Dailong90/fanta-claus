# Fanta Claus — specifiche funzionali

**Regolamento pubblico — 18 dicembre 2026:** pagina accessibile anche senza login, con categorie e premi ufficiali aggiornati e collegamento dalla home. La lettura pubblica restituisce soltanto categorie attive e premi, senza voti o dati dei partecipanti. Migrazione `20261218143553_official_public_rulebook` applicata; verificati accesso anonimo, 26 regole e 3 premi, assenza di accesso diretto anonimo alle tabelle private. Prova locale PGlite e 13 test mirati superati; rollback in `supabase/rollback/official-public-rulebook.sql`.

**Nomi votazioni — 18 dicembre 2026:** i nomi predefiniti sono «Pacco meglio realizzato» e «Pacco peggio realizzato». Migrazione `20261218141939_official_voting_default_names` applicata; punti predefiniti invariati, nessuna scadenza impostata e nessuna votazione aperta. Superata prova PGlite su nomi, punti, permessi, configurazione esistente e rollback; confermata online l'assenza di configurazioni e schede salvate.

**Anteprima premi delle votazioni — 18 dicembre 2026:** originariamente limitata all'admin personale; successivamente resa pubblica come indicato sopra. Categorie e punti derivano dalla configurazione ufficiale e sono riletti a ogni apertura.

**Regole dettagliate — 18 dicembre 2026:** nel profilo e su `/profilo/regole` sono presenti categorie con descrizioni e punti, ordinate in bonus, malus e speciali. Le categorie regalo sono ordinate per punteggio decrescente, usando l'ordine admin in caso di parità. La pagina rilegge il regolamento ufficiale a ogni apertura, mostrando soltanto le voci attive; in caso di errore non mostra valori precedenti. Le spiegazioni degli effetti speciali restano nel codice.

**Malus ufficiali — 18 dicembre 2026:** aggiornati i valori da −5 a −4, da −4 a −3 e da −3 a −2; «Ce l'ho già!» riguarda chi ha ricevuto lo stesso regalo l'anno scorso. Modifica applicata al regolamento ufficiale non pubblicato, prima di registrare regali, con revisione incrementata; script una tantum in `scripts/update-official-maluses-2026.sql`. I valori predefiniti nella migrazione storica rimangono invariati.

**MVP ufficiale — 18 dicembre 2026:** migrazione `20261218110647_official_mvp.sql` applicata. Al calcolo, lo snapshot privato assegna il titolo a tutti i primi per somma di punti individuali del regalo e dei voti, escludendo moltiplicatore del capitano e speciali di squadra. Snapshot preesistenti non vengono modificati e richiedono ricalcolo. Verifiche PostgreSQL Docker con rollback passate; impronte dei dati ufficiali invariate dopo la migrazione, nessun risultato calcolato. Anteprima e pubblicazione rimangono blocchi separati.

**Votazioni ufficiali — 18 dicembre 2026:** percorso pubblicato con migrazione `20261218101834_official_voting` e commit `5a6d81f`. Dalla sezione Fanta l'admin configura tre premi, apre manualmente e imposta la scadenza; possono votare i titolari di una squadra completa, scegliendo chi ha preparato il regalo. Tre scelte sono confermate insieme e diventano definitive. Voti e risultati non sono esposti agli altri partecipanti; un cambiamento di configurazione invalida le schede non ancora confermate. Verifiche UI/TypeScript e PostgreSQL locale con rollback passate; le impronte delle assegnazioni, roster, squadre, regali, configurazione e regolamento ufficiali erano invariate dopo la migrazione. Nessuna votazione aperta automaticamente; riapertura di una finestra scaduta non implementata.

**Calcolo ufficiale — 18 dicembre 2026, pubblicato:** Cloni precede il moltiplicatore del capitano; Patatrac considera i contributi successivi e, a parità del massimo, ne azzera uno in ordine alfabetico. I valori base sono interi, ottenendo interi o mezzi punti senza arrotondamenti. Calcolo privato collegato ai voti e comando admin con solo stato; le correzioni rendono il risultato da ricalcolare. Passati TypeScript, 13 controlli UI/API e prove PostgreSQL Docker con rollback. Migrazione `20261218104807_official_scoring.sql` applicata con dati ufficiali invariati; anteprima e pubblicazione restano da realizzare.

**Secret Santa privato — 18 dicembre 2026:** sezione separata nel pannello amministrazione, accessibile soltanto all'account personale autorizzato con ruolo admin corrente. L'elenco donatore/destinatario è restituito solo quando ogni destinatario estratto ha una registrazione, incluse le mancate consegne; il controllo è nel database e non pubblica dati ai partecipanti. Migrazione `20261218085845_official_secret_santa_admin_reveal.sql` applicata online su autorizzazione; confronti aggregati prima e dopo confermano invariati assegnazioni, rosa, squadre, regali e configurazione. Verifiche mirate della pagina e test PostgreSQL Docker locale con dati fittizi e rollback completati; pubblicazione dell'app tramite push separato.

**Registro per destinatario — 18 dicembre 2026, pubblicato:** l'admin seleziona chi riceve il regalo, anche in caso di mancata consegna, e registra contenuto, categoria, malus e speciali previsti. Il collegamento al donatore usa riservatamente il sorteggio; i dati rimangono indicizzati dal donatore nel database, ma il registro e le risposte restituiscono solo il destinatario. La migrazione `20261218084033_official_gift_registry_by_recipient.sql` è stata applicata online su autorizzazione, con 33 assegnazioni e zero registrazioni conservate; salvataggio, correzioni e riservatezza sono stati verificati con dati fittizi su Docker locale. Calcolo, rivelazione, anteprima e pubblicazione sono blocchi separati. Dopo la registrazione di tutti i regali il solo account admin autorizzato potrà vedere gli abbinamenti; i partecipanti soltanto dopo pubblicazione. L'MVP usa i punti individuali inclusi bonus/malus, esclusi moltiplicatore del capitano e speciali situazionali di squadra; tutti i primi a pari punti sono MVP. Le correzioni resteranno possibili anche dopo la pubblicazione, nel relativo blocco futuro.

**B09 admin regali/regolamento — 15 dicembre 2026:** aggiunte le viste admin separate `/admin/regali` e `/admin/regolamento`, le RPC protette e la migrazione additiva `20261215113305_official_gift_registry_and_rules.sql`, applicata al Supabase remoto dopo autorizzazione. Il registro salva stato di consegna, categoria, note, malus e speciali manuali; non salva punti e la risposta UI elimina valori/parametri numerici. Nuove consegne richiedono una scelta esplicita, la mancata consegna una conferma e ogni record ha revisione per conflitti. Il catalogo iniziale segue i 12 nomi/tipi, 8 malus e 6 speciali approvati; aggiunte solo categorie e malus, mai nuovi algoritmi speciali. Dopo il primo record si bloccano nomi, descrizioni, attivazione, ordine e aggiunte; i valori numerici restano modificabili. 28 controlli PGlite e 10 test UI/API mirati superati; lint, TypeScript e build completati. La suite Vitest completa ha riportato 10 fallimenti in test fuori dai file modificati, non approfonditi. Il motore ufficiale di calcolo/pubblicazione non è presente; precedenza tra categorie sovrapposte, ordine degli effetti rispetto a capitano/voti e spareggio di «Patatrac!» restano aperti. Il blocco usa la prima registrazione come soglia di blocco strutturale, poiché non esiste un evento separato «scambio iniziato» e la richiesta vieta di alterare lo stato o le tempistiche ufficiali.

**Fanta Claus ufficiale, prima apertura — 14 dicembre 2026:** Secret Santa resta la partita del sorteggio; Fanta Claus è una partita distinta che usa come rosa i 33 partecipanti del sorteggio ufficiale, senza copiare prove private, regali o abbinamenti. La prima apertura comprende hero del profilo, pagina di creazione squadra, regolamento già approvato e sezione home con accesso alla squadra. La squadra valida contiene **sette colleghi in totale, capitano incluso**, senza il proprietario. Le modifiche parziali sono salvate; alla scadenza chi non ha sette colleghi e capitano non partecipa al Fanta Claus e non entra nella classifica finale. L'admin imposta prima la scadenza delle squadre e può modificarla dalla pagina admin; vede stato, componenti e capitano di ogni squadra. Il tempo del database governa la chiusura. La composizione degli altri utenti non è pubblicata ai partecipanti in questo blocco. Inserimento admin dei regali con tipologie, malus e speciali, votazioni, calcolo e classifica ufficiali sono blocchi successivi; nessuna prova simulata diventa dato ufficiale. Migrazione additiva applicata al Supabase online come `20261214225212_fanta_official_teams`; la configurazione resta vuota fino al primo salvataggio della scadenza da parte dell'admin. Nessuna squadra ufficiale è ancora attivata.

**Regolamento senza anticipazioni — revisione del 14 dicembre 2026:** su richiesta dell’utente, la pagina admin mostra soltanto i 26 titoli di categorie/malus/speciali: scritte verdi, rosse e arancio dorato, distribuite e compatte, senza card, immagine di sfondo o legenda. Piccole campanelle, palline e bastoncini decorano gli spazi, diversi da fiocchi di neve e scintille della hero squadra. Punti, descrizioni, condizioni degli speciali e budget non sono renderizzati; rimangono nel catalogo sorgente. Nascosti anche i valori dei premi delle votazioni. Approvati «Non dà segni di vita» e «Patatrac!»; conservato «Ce l’ho già!», rifiutata la proposta «E due!». Restano visibili squadra da 7, esclusione di sé e capitano ×1,5. L’ordine degli effetti sul capitano è esplicitamente rimandato: nessuna nuova formula approvata o implementata. Accesso ancora limitato all’admin personale.

**Regolamento admin — 14 dicembre 2026:** il file fornito dall’utente `FANTA_CLAUS_2026_REGOLE_PUNTEGGIO.md` (11 dicembre) aggiorna i contenuti di `/profilo/regole`: budget 20 €, punti al donatore, una sola categoria per regalo consegnato, 12 categorie, 8 malus classici cumulabili e 3 bonus/3 malus speciali con le rispettive condizioni. Superata per questo regolamento la selezione di più categorie e la regola del solo malus più pesante. Il catalogo consultabile è versionato e indipendente da quello storico delle prove. Squadra di 7 colleghi, esclusione di sé, capitano ×1,5 e votazioni già concordati restano nella pagina. Il file segnala ancora come aperti composizione e capitano: non revoca qui le decisioni esplicite del 9 dicembre. Restano da definire precedenza tra categorie sovrapposte, ordine degli effetti di squadra rispetto a capitano/votazioni e scelta del membro a pari contributo massimo per Chi rompe paga. La richiesta riguarda soltanto la consultazione privata dell’admin personale: motore, registrazioni, dati 2025/2026 e apertura pubblica non modificati. L’allineamento del calcolo ai nuovi malus cumulabili e speciali richiede un blocco separato prima delle registrazioni e dei risultati ufficiali.

**Home e profilo per i partecipanti — 11 dicembre 2026, rilascio pubblico approvato:** nella home ufficiale la scritta Secret Santa riprende lo stile del benvenuto originale, con il countdown di consegna subito sotto. Il medesimo countdown è disponibile sopra la lettera nel profilo di ogni partecipante. Avatar modificabile e nome passano nella navbar rossa, come nel profilo personale admin; nessuna hero o nuova azione squadre per gli altri utenti. Dopo lo sblocco, su successiva revisione dell’utente, nella home ufficiale rimossi il pacco grande e il relativo messaggio: dopo il countdown segue direttamente «Vai al profilo», poi l’annuncio Fanta Claus con una composizione delle card originali, senza nomi. Asset `home-cards.webp`, riproducibile con `scripts/create-home-cards.mjs`; testo sottostante verde, Georgia corsivo come il promemoria del profilo. Lettera, stati di attesa, simulazioni e anteprime private admin conservati. Lettura della scadenza estesa ai partecipanti ufficiali; modifica ancora riservata al gate admin personale. Pubblicazione richiesta dopo l’accettazione locale. Il countdown usa la data online già configurata, senza importare date o dati dimostrativi; iscrizioni e abbinamenti restano invariati.

**Home senza schermata dedicata — 11 dicembre 2026:** su indicazione esplicita dell'utente, una fase priva di home concordata conserva la schermata della fase precedente disponibile. L'assenza di contenuti dedicati non deve mostrare «Servizio non disponibile». Le azioni restano soggette alla fase effettiva: mantenere la schermata non riapre squadra o votazioni. Da concordare contenuti, elementi visivi e azioni principali delle home Fanta, compresi gli stati dopo conferma del voto e dopo scoperta dei punti; nessun nuovo testo implementato in questo intervento.

**Fasi della prova in home e profilo — 11 dicembre 2026:** il selettore della prova Fanta governa anche le due viste del solo admin personale già abilitato. Le sei etichette esistenti identificano lo stato nella home; su richiesta dell'utente, la hero del profilo non mostra le diciture di fase, come «Composizione squadra» o «Votazioni aperte», neanche nella futura apertura pubblica. Composizione/modifica e countdown disponibili soltanto con squadre aperte, votazioni soltanto nella relativa fase prima della conferma personale, scoperta dei punteggi soltanto dopo pubblicazione. Prima dei risultati si usa esclusivamente la squadra salvata, anche vuota; la dimostrazione dei punteggi già concordata resta limitata ai risultati pubblicati. L'ultima prova modificata dall'admin diventa quella mostrata anche dai collegamenti squadra/regole/votazioni. Nessuna apertura agli altri account o modifica alla partita ufficiale.

## Fasi ripetibili delle prove Fanta — 11 dicembre 2026

Su richiesta dell'utente, il solo admin personale può riportare la propria simulazione a preparazione, squadre aperte, attesa votazioni, votazioni aperte o attesa risultati, anche dopo la pubblicazione simulata. Il tempo torna all'inizio della fase selezionata senza cambiare il calendario. Alla riapertura del voto si azzerano **voti e conferme**; squadre, regali, partecipanti, categorie e premi restano salvati. Selezionare la fase corrente non modifica nulla. La pubblicazione mantiene il comando esistente e la chiusura del voto come prerequisito. Nessuna modifica alle fasi ufficiali o alle prove degli altri admin. Implementazione verificata in isolamento; migrazione online applicata l'11 dicembre 2026 dopo autorizzazione. La UI viene rilasciata tramite il push su main.

**Votazioni e calcolo — 10 dicembre 2026, decisioni successive:** nella prova privata, i voti del partecipante restano locali fino alla conferma unica dei tre premi; dopo persistenza non sono più modificabili. Disponibilità soltanto dopo sblocco manuale dell'admin e prima della chiusura configurata. Lo sblocco attesta che tutti i regali siano consegnati, senza richiedere un regalo registrato per ogni iscritto. Selettore con avatar/nomi, tre premi e riepilogo prima della conferma. Nessuna apertura ufficiale. L'admin assegna una o più categorie al donatore e vede accanto il punteggio: bonus massimo più malus più pesante, con correzione manuale conservata. Formula confermata (`+15, +10, −7 → 8`). Sei fasi concordate: attesa apertura squadre → composizione squadra → attesa votazioni → votazioni aperte → attesa risultati → risultati pubblicati. Comunicazione dettagliata e collegamenti nella home/profilo ufficiali restano nel blocco di integrazione; nessun nuovo testo pubblico concordato qui. Gestione ufficiale, risultati reali e collaudo finale rimandati prima dell'apertura, su indicazione dell'utente.

**Testo punteggi — aggiornamento del 10 dicembre 2026:** il regolamento richiesto descrive bonus massimo più malus minimo per regalo (`+15, +10, -7 → +8`) e conferma bonus/malus intero per tutti i primi a pari merito nelle votazioni. Il calcolo attuale delle categorie usa invece il massimo numerico: il nuovo testo non modifica il motore né i dati. L’allineamento del calcolo richiede un intervento distinto con verifiche mirate e autorizzazione per eventuali migrazioni remote.

**Regolamento — 10 dicembre 2026:** richiesta la pagina `/profilo/regole` con composizione squadra, tipologie di regalo e punteggi. Collegamento «Regole» nella hero, accanto a «Crea/Modifica squadra», stesso bottone con sola variante verde chiaro/scuro e disponibile anche dopo la chiusura squadre. Visibilità limitata al gate admin personale già in uso; accesso diretto protetto sul server. Contenuti dalle regole concordate il 9 dicembre, categorie e premi dalla stessa prova personale del profilo. Nessuna nuova regola o variazione dei dati; pubblicazione tramite push richiesta esplicitamente.

**Ritocchi del profilo — 10 dicembre 2026:** «Modificabile fino a» seguito dal countdown g/h/m; consegna regalo limitata a g/h/m. Promemoria e Lottie sulla stessa riga, regalo a sinistra e testo a destra anche su mobile. Sotto questo blocco, pulsante «Apri lettera» sopra la busta verde; lettera immediatamente prima di password/uscita, con i collegamenti amministrazione/partita spostati prima. Restano le condizioni di visibilità, apertura e persistenza esistenti. Questa richiesta aggiorna le precedenti indicazioni di disposizione e di quattro unità nel countdown.

**Chiarimento successivo del 10 dicembre 2026:** «Configurazione reale per partita, visibile solo admin». La consegna ha una data opzionale persistita per ciascuna partita Secret Santa ufficiale o simulata. L’accesso temporaneo resta quello del collaudo di Luca Garofalo admin, sia per lettura sia per modifica, anche via API/RPC. Nessuna data fissata dall’implementazione e nessuna importazione della prova locale. Campo vuoto elimina la scadenza; salvataggi con revisione e gestione di conflitti fra dispositivi. Il countdown sopra la lettera usa il tempo server della relativa partita, congelato quando previsto dalla simulazione. La scadenza è informativa e non chiude iscrizioni, sorteggio o altri flussi. Apertura ai partecipanti separata. Questo chiarimento supera il limite locale al browser del paragrafo precedente.

**Modifica squadra e anteprima consegna — 10 dicembre 2026:** dal profilo «Modifica squadra» deve aprire direttamente la selezione dei componenti, senza ripetere l’azione nel selettore. Dopo sette membri, capitano e conferma persistita si torna al profilo; riaprendo, il catalogo è modificabile. Per il solo Luca Garofalo admin, sopra la lettera un countdown «Regalo sotto l’albero entro», data e quattro unità. Non esisteva una data di consegna nel modello; chiusura iscrizioni e programmazione sorteggio non sono riutilizzate. Ambito attuale solo visivo: impostazione di prova locale al browser, separata per ogni ID partita Secret Santa nel suo pannello admin. Vuoto → trattini, scaduto → zero, nessun effetto su iscrizioni/sorteggio/regole. Nessuna data reale scelta, salvataggio condiviso o estensione ai partecipanti; la domanda di chiarimento sulla futura configurazione persistita resta aperta.

**Profilo e reattività del 10 dicembre 2026:** lettera del profilo al 80% della dimensione precedente su entrambi gli assi, proporzioni preservate; pulsanti con bersaglio touch invariato. Rimuovere dalla card «Fanta Claus · 2026», «Il tuo profilo» ed email. Nel selettore admin della prova personale, card e formazione reagiscono subito al tocco; lo stato in attesa di salvataggio resta distinto da quello persistito. Più tocchi rapidi devono essere conservati, senza superare sette membri o creare richieste concorrenti con la stessa revisione. Nomina/conferma e uscita dalla schermata attendono i salvataggi; errori richiedono il recupero già previsto. Regole, dati e autorizzazioni invariati.

**Aggiornamento successivo del 9 dicembre 2026:** nel profilo la hero e la navbar rossa scorrono con la pagina; la testata di creazione squadra resta fissa. Nel profilo ogni lettera parte chiusa, anche dopo una precedente scoperta. La riapertura non ripete l’operazione di rivelazione persistita. Nessuna modifica alle regole, alle autorizzazioni o ai dati.

**Decisione UX del 9 dicembre 2026 — profilo di collaudo:** nel solo account admin autorizzato di Luca Garofalo, la formazione della prova privata diventa hero del profilo; navbar e hero hanno lo stesso rosso e restano unite a bordo schermo durante lo scorrimento. Avatar modificabile e nome nella navbar, menu a destra ed email nel corpo, su conferma esplicita dell’utente. Sette posti vuoti e «Crea squadra» quando incompleta; formazione persistita e «Modifica squadra» quando sette membri e capitano sono validi. Pulsante centrale giallo arancio del gioco. Le selezioni parziali restano salvate; la pagina completa di selezione e il pannello rapido delle prove mantengono il comportamento concordato. Nessuna estensione agli altri utenti o attivazione Fanta ufficiale.

## Composizione squadra condivisa fra simulazione e percorso partecipante — 9 dicembre 2026

La simulazione deve collaudare l’interfaccia destinata ai partecipanti. Su richiesta dell’utente si recuperano le card originali, selezione in rosso, sette pacchi vuoti/pieni e pacco dorato del capitano, nastro dorato e animazione della card. Le card includono gli avatar dello snapshot. Il capitano si sceglie con il pulsante regalo sulla card selezionata; restano autosalvataggio e «Salva squadra», esclusione di sé, limite di sette e capitano ×1,5. Rimozione del capitano e aggiornamenti dopo il salvataggio devono riflettersi anche nei pacchi. Nessun selettore alternativo a spunte nella composizione squadra della prova.

La grafica e le interazioni sono un componente condiviso con il TeamBuilder esistente, da riutilizzare nell’integrazione ufficiale 2026. La prova conserva identità private, revisione e gestione degli errori del server. Il recupero grafico non attiva il gioco ufficiale né modifica formula, calendario o dati. Verifiche e pubblicazione richieste nello stesso blocco; esiti nell’audit.

## Simulazioni Fanta private e regole concordate — 9 dicembre 2026

L’utente richiede una funzione concreta da provare online prima di aprire il Fanta agli altri partecipanti. Le prove sono private del creatore admin, anche rispetto agli altri admin. La partita ufficiale, gli account, le iscrizioni, le lettere e gli abbinamenti Secret Santa restano separati. Ogni prova acquisisce una copia degli iscritti ufficiali correnti (33 al controllo iniziale), con nuove identità di prova: solo questi nomi sono selezionabili. Non si aggiungono account Auth o adesioni reali; una nuova prova acquisisce un nuovo snapshot degli iscritti.

Regole approvate nelle risposte dell’utente:

- Squadra di 7 colleghi, autoselezione vietata e capitano **×1,5**. Restano valide autosalvataggio e partecipazione delle squadre incomplete già concordati. Il moltiplicatore si applica al contributo complessivo del capitano, anche negativo.
- L’admin inserisce manualmente il regalo **fatto dal donatore**, le categorie applicabili e l’eventuale bonus/malus. Fra le categorie selezionate si applica il massimo numerico: 10 prevale su 5 e −2 su −5, senza sommarle. Categorie e valori sono modificabili nel pannello della prova; la base iniziale copia il catalogo storico senza modificarlo.
- Tre premi di voto iniziali: pacco migliore +5, pacco peggiore −5 e regalo più azzeccato +10. Nome e punti di ciascun premio si cambiano dal pannello senza modificare il codice. Un voto per persona e premio, sostituibile nella finestra aperta; autovoto vietato. Nelle prove si conserva l’attribuzione storica di un premio intero una volta a ciascun vincitore ex aequo.
- Pannello approvato: squadre, categorie, registrazione dei regali fatti, votazioni e classifica. Aggiunti calendario/tempo della prova, generazione separata di squadre/regali/voti ed eliminazione confermata. La generazione non sovrascrive i dati manuali già presenti.

La prova parte nella finestra squadre, con orologio congelato e chiusure iniziali a uno e due giorni dal tempo di creazione; il calendario è modificabile prima delle squadre/votazioni. Il tempo può solo avanzare. Alla chiusura squadre inizia il voto, alla chiusura voti si può pubblicare la sola classifica simulata; la pubblicazione congela le modifiche della prova. Per ripartire si crea un’altra prova. L’anteprima admin mostra i punteggi anche prima della pubblicazione simulata.

Il rilascio riguarda esclusivamente il collaudo privato. Accesso pubblico, calendario ufficiale, integrazione della squadra nel profilo e correzioni amministrative dell’ufficiale restano il blocco successivo, da attivare dopo il riscontro dell’utente. Il nucleo di persistenza/validazione/calcolo della prova sarà riutilizzato: non esiste una formula alternativa per la demo. Stato delle verifiche e rilascio nell’audit.

## Registrazione dei regali e punti al donatore — 9 dicembre 2026

L’utente conferma che la squadra si sceglie in base ai regali che i colleghi **faranno** ed estende esplicitamente il criterio alla registrazione amministrativa: per ogni partecipante si registra **il regalo che ha fatto**. Il partecipante associato alla registrazione è quindi il donatore; categoria ed eventuali punti del regalo seguono quella persona e contribuiscono alle squadre che la contengono. Ricevere il regalo non attribuisce quei punti al destinatario.

Caso di accettazione: A fa un regalo a B e B ne fa uno a C. Il regalo registrato per A contribuisce alla componente A delle squadre; il regalo registrato per B contribuisce alla componente B. Correggere il regalo di A non deve modificare il regalo o il punteggio personale di B. Il caso deve essere verificato anche nelle simulazioni, senza dedurre il donatore dal nome del destinatario.

La regola vale per il nuovo flusso 2026 e non reinterpreta i dati 2025 né estende l’accesso agli abbinamenti Secret Santa. Registrazione e calcolo 2026 restano da implementare nei blocchi dedicati; formula, categorie, votazioni e composizione delle squadre conservano le decisioni aperte già elencate. Questo aggiornamento documenta il requisito e non attiva il gioco o modifica il database.

**Stato del 7 dicembre 2026:** completamento profili da admin, indicatore anonimo di apertura lettera e Gift/testi della home pubblicati su https://fanta-claus.vercel.app su richiesta esplicita dell’utente. Migrazione e controlli di conservazione dei dati nell’audit/runbook. Sorteggio e sblocco non eseguiti durante il rilascio; la disponibilità delle nuove viste segue gli stati descritti sotto. Squadre/punteggi 2026 non attivati.

## Gift nella home e anticipo del Fanta Claus — 7 dicembre 2026

Testi approvati dall’utente: dopo sorteggio e sblocco, la home mostra l’asset originale `Gift.json`, «L’estrazione è fatta!», «Scopri a chi farai il regalo e custodisci il segreto.» e il pulsante esistente **Scopri nel profilo**. Dopo la prima apertura personale **Gift resta nella home**: cambiano soltanto il messaggio in «Ora tocca a te!», «Prepara il regalo con cura e tieni il nome per te.» e il pulsante in **Vai al profilo**. In entrambi i casi segue «Il Fanta Claus sta arrivando!» e «Presto potrai comporre la tua squadra di colleghi e fare punti con i regali che faranno. Inizia a pensare a chi scegliere!». Questa revisione supera i messaggi della home approvati il 4 dicembre; stati di attesa e iscrizione conservati, nessuna nuova azione per il gioco futuro. La rivelazione resta nel profilo e il nome non entra nella home.

**Decisione 2026:** i colleghi della squadra andranno scelti in base ai regali che **faranno**, anziché a quelli che riceveranno. Il criterio di attribuzione è quindi riferito al donatore. In questo blocco si correggono soltanto il testo anticipatorio e i requisiti: nessuna attivazione del TeamBuilder o modifica del calcolo dei punteggi. Formula, categorie, numero dei membri e altre regole saranno strutturati separatamente; il significato dei dati storici 2025 non viene reinterpretato.

## Completamento profili e stato lettera nell’admin — 7 dicembre 2026

L’utente richiede **Completa profilo** in **Admin → Utenti** per gli account senza profilo, con inserimento di nome, cognome e scelta manuale fra gli avatar liberi. L’email deve essere già confermata. L’azione crea il profilo sullo stesso UUID Auth, senza cambiare password, sessioni, ruoli, partecipazioni o configurazione della partita. Non modifica profili già completi, neppure se completati dal proprietario durante l’operazione. Le iscrizioni attuali e lo storico devono essere conservati. La nuova funzione non iscrive automaticamente: resta disponibile la gestione separata **Partite**, con i vincoli post-sorteggio già concordati.

Nello stesso elenco un’icona della lettera mostra **soltanto l’avvenuta prima apertura nella partita ufficiale 2026**: chiusa/grigia prima dell’apertura, aperta/verde dopo, con nome accessibile e tooltip breve. Nessuna icona per gli account senza lettera nel sorteggio ufficiale corrente, inclusa l’attesa prima del sorteggio. Nessun nome, identificativo, avatar del destinatario, abbinamento o timestamp di apertura nella risposta amministrativa. Le aperture delle simulazioni non contribuiscono all’indicatore; dopo un annullamento non viene mostrato lo stato del sorteggio precedente. Lo stato si aggiorna con il comando **Aggiorna** già presente.

Implementazione, verifiche isolate e rilascio online autorizzato del 7 dicembre nell’audit. Non sono state modificate le scadenze o le iscrizioni online.

## Scadenza iscrizioni nella home — 4 dicembre 2026

Nel benvenuto della home, finché le iscrizioni ufficiali sono aperte, sostituire il chip «Iscrizioni aperte» con «Iscrizioni aperte fino al», data e ora salvate nella partita e conto alla rovescia con giorni, ore, minuti e secondi. Verde del tema, cifre grandi e font serif coerente con il titolo; layout responsive. Data e ora italiane in `Europe/Rome`. Alla scadenza o alla chiusura anticipata ritornano «Iscrizioni chiuse» e accesso, senza azione di iscrizione. Le proroghe si aggiornano senza ricaricamento. Rimuovere «Iscriviti per partecipare e scoprire a chi fare il regalo.» dal componente di benvenuto condiviso. Nessuna modifica alle iscrizioni o ai sorteggi; pubblicazione online richiesta espressamente.

## Profilo e lettera riapribile — 4 dicembre 2026

Revisione richiesta: avatar premibile con matita sovrapposta in basso a destra, senza pulsante testuale separato; nome ed email conservati. Rimuovere dal profilo il blocco informativo «Edizione 2026»/stato iscrizioni e il nome della partita usato nei test. L'azione di iscrizione resta disponibile nella finestra aperta, ove già prevista; collegamenti alla partita e gestione amministrativa conservati. L'utente indica una sola partita alla volta come esperienza prevista: questa revisione visiva non introduce vincoli nuovi sulle partecipazioni esistenti.

Dopo la scoperta personale, valorizzare «Devi fare il regalo a…», avatar e nome del destinatario dentro la lettera aperta, con busta visibile dietro. Comandi «Chiudi lettera» e «Apri lettera» per ripetere l'animazione nei due versi. La chiusura nasconde il destinatario nella vista corrente; non annulla la rivelazione persistita. Un nuovo accesso mostra direttamente la lettera aperta. Riaperture locali senza ulteriori POST, controlli accessibili da tastiera e rispetto del movimento ridotto. Nessun nuovo testo esplicativo o cambiamento del sorteggio.

**Rifinitura successiva richiesta con pubblicazione diretta:** busta con proporzioni da lettera, circa 3:2, al posto del rettangolo schiacciato; pulsazione non lineare quando chiusa, con due impulsi morbidi e pausa. Apertura con distacco del sigillo, riflesso dorato, piccole scintille e foglio che sale e si assesta. Controlli sotto la lettera gialli come i pulsanti principali. Pacco e promemoria assenti prima e durante la prima scoperta; dopo la prima apertura conclusa restano visibili anche richiudendo e riaprendo la lettera, e ai successivi accessi. Gli effetti rispettano il movimento ridotto e non modificano la persistenza.

## Gestione utenti amministrativa — 4 dicembre 2026

L'utente ha richiesto implementazione e pubblicazione della sezione **Utenti**, accessibile dal menu admin e dall'amministrazione. Struttura confermata: ricerca per nome/email, elenco paginato di tutti gli account Auth (anche senza conferma o profilo), nome/avatar, email, conferma email, completamento profilo, ultimo accesso, ruolo amministrativo e partecipazioni a ufficiale/simulazioni. Azioni concordate: **Password**, **Partite**, **Elimina**. Nessun destinatario Secret Santa nella UI, nel payload o nelle RPC di gestione utenti.

L'admin può impostare una nuova password senza leggere quella precedente; il salvataggio conserva UUID, profilo, ruoli e partecipazioni. Le partecipazioni 2026 si modificano insieme, anche con iscrizioni chiuse o ufficiale inattiva, purché non sia mai avvenuto il primo sorteggio. Un'aggiunta richiede email confermata e profilo completo. Le partite già sorteggiate rimangono bloccate anche dopo annullamento: regola espressamente confermata dall'utente. Le altre partite dello stesso account restano modificabili. Nessuna attivazione o riapertura delle iscrizioni conseguente a un intervento admin.

L'eliminazione richiede la riscrittura dell'email ed elimina atomicamente account, profilo e adesioni consentite, liberando l'avatar. Partite e storico 2025 si conservano. Protezioni: account proprio, amministratori, partecipanti a partite già sorteggiate e account referenziati nello storico amministrativo non eliminabili da questa sezione. Nessuna gestione o promozione dei ruoli aggiunta. Feedback brevi di persistenza/errore, finestre accessibili e layout responsive nel design esistente.

L'utente ha inoltre autorizzato esplicitamente il collaudo online con quattro account temporanei (uno admin), una simulazione separata e rimozione finale dei soli dati di prova. Stato e limiti delle verifiche nell'audit.

## Attesa nel profilo — 4 dicembre 2026

Su richiesta dell'utente, prima dello sblocco il profilo mostra `Waiting.json` in loop al posto della lettera chiusa. Testo scelto: «Gli elfi stanno preparando il sorteggio… ancora un po’ di pazienza!». Movimento ridotto: primo frame statico; nessun controllo aggiuntivo. Titolo, aggiornamento e data programmata esistenti conservati. Dopo lo sblocco restano lettera, comando di scoperta e apertura personale attuali. La revisione riguarda il componente condiviso di rivelazione, anche nei profili delle simulazioni; le home restano nei propri stati.

**Revisione successiva:** nel profilo rimuovere il titolo visibile «Secret Santa» e la card interna (bordo, sfondo e padding). Animazione e frase direttamente nella card principale, con Waiting più grande: 300/360 px, adattato alla larghezza disponibile. La lettera pronta e la scoperta rimangono nello stesso spazio senza card aggiuntiva. L'utente richiede la pubblicazione immediata delle modifiche concordate in questo intervento.

**Ultima scelta dell'asset:** `blue loading.json` sostituisce la clessidra Waiting. Stesse dimensioni, posizione centrata, loop, frase e movimento ridotto; pubblicazione richiesta. Gli asset originali restano conservati.

**Dopo la scoperta:** aggiungere `Groovy gift.json` sotto il risultato personale, dopo l'apertura della lettera, conservando nome/avatar e animazione di scoperta esistenti. Frase scelta dall'utente prima dell'integrazione: «Prepara il regalo con cura: il nome resta un segreto tra te e gli elfi!». Nessuna nuova card; animazione centrata e responsive, statica con movimento ridotto. Disponibile anche tornando su un risultato già scoperto; nessuna rivelazione aggiuntiva causata dall'animazione.

Su richiesta successiva rimossa la stellina decorativa sotto il nome, percepita come un «+»; non era un controllo e non aveva una funzione di gioco.

**Presentazione finale richiesta:** tutta la frase verde, con lo stesso carattere Georgia corsivo, peso e dimensione per entrambe le parti. Righe bilanciate, «gli elfi!» mantenuto insieme per evitare l'ultima parola isolata, testo centrato e adattato alla card su mobile e desktop. Parole e significato concordati conservati; questa decisione supera la prima variante a due livelli tipografici.

## Babbo Natale e titolo del benvenuto — revisione del 4 dicembre 2026

Su richiesta dell'utente, il nuovo `Papa Noel, Santa Claus animation.json` sostituisce la renna nel benvenuto. Nella home il logo della card centrale viene rimosso; l'animazione è centrata e più grande (300/360 px, adattata agli schermi piccoli), in loop. Sotto: titolo «Benvenuto al Secret Santa», con «Benvenuto al» verde e «Secret Santa» grande, rosso, corsivo con accento dorato; poi descrizione e azioni già concordate. Il logo della navbar e le home degli iscritti restano nei contesti esistenti. L'utente ha successivamente richiesto di eliminare il tasto pausa: loop senza controlli visibili, statico con movimento ridotto. Questa revisione supera disposizione e ciclo singolo della prima renna sotto.

## Prima Lottie nel benvenuto — 4 dicembre 2026

L'utente ha fornito `public/assets/animation/Reindeer.json` e richiesto integrazione e pubblicazione nella schermata di benvenuto per l'iscrizione. La renna compare tra titolo e descrizione del benvenuto, anche dal link d'invito; nessuna animazione aggiunta alle fasi di chi è già iscritto. Riproduzione di un ciclo di circa 4,8 secondi, statica con movimento ridotto; decorativa e indipendente da iscrizione/dati. Asset originale conservato, senza nuovi testi o controlli.

## Home e scoperta nel profilo — decisioni del 4 dicembre 2026

La home accompagna fino al Secret Santa: accoglienza con breve descrizione e iscrizione; attesa dell'estrazione per chi è iscritto; attesa dello sblocco dopo il sorteggio; «Scopri nel profilo» quando i risultati sono disponibili. La lettera e il nome sono esclusivamente nel profilo della partita, con dicitura «Devi fare il regalo a…» e animazione esistente. Dopo l'apertura personale la home mostra «Prepara il regalo con cura. A breve partirà il Fanta Claus.». Nessuna regola futura anticipata e nessun elenco pubblico dei partecipanti. Questa decisione supera la rivelazione nella home concordata il 3 dicembre.

SMTP: l'utente conferma risolto l'errore correggendo la password della casella. Le quattro identità reali presenti risultano confermate; il recupero email reale non è stato nuovamente collaudato dall'agente.

## Conferma email e invio definitivo — decisione del 3 dicembre 2026

Dopo il blocco SMTP pubblico è stata valutata la registrazione immediata senza verifica. L'utente ha scelto di mantenere la conferma email iniziale, oltre al recupero password via email, poiché SMTP occorre comunque per il recupero. Nessuna disattivazione di Confirm Email o modifica ai controlli di identità; login principale email/password e Magic Link alternativo già concordato conservati.

Il mittente deve sostenere anche l'uso finale con oltre 30 colleghi. L'utente dispone di un account Resend, ma non di un dominio disponibile; dopo il blocco della creazione di una nuova Gmail ha scelto di usare una propria casella già esistente, con nome mittente «Fanta Claus» e quota Supabase adeguata. DNS e submission SMTP individuano OVH per la casella scelta; configurazione dichiarata salvata il 4 dicembre, autenticazione rifiutata alla prima prova e ancora da risolvere. Nessun servizio a pagamento autorizzato. Il volume di utenti non coincide con il volume giornaliero di email. Il flusso pubblico è concluso solo dopo la verifica di invio, ricezione/conferma della registrazione e recupero password reali; lo stato operativo è nell'audit.

## Partite condivise — decisioni del 3 dicembre 2026

Autorizzati implementazione e rilascio: link unico condivisibile per partita, più account reali iscritti durante la sua finestra, anche con ufficiale inattiva/chiusa. Il caso richiesto è creatore + quattro colleghi, senza limite artificiale di cinque. Il creatore può partecipare; i colleghi non diventano admin. Account e partite restano salvati; dopo uno sblocco si ripete creando una nuova partita con gli stessi account.

Dal link si mostra nome e «Iscriviti»; seguono accesso/registrazione, conferma email e profilo, poi adesione e home della partita. Nell'attesa solo «In attesa dell’estrazione», poi «In attesa dello sblocco», con accesso al profilo/cambio avatar e gestione password/logout esistenti. Dopo lo sblocco rivelazione personale nella home. Nessun elenco partecipanti nella pagina normale: resta nella gestione. Gli iscritti possono tornare dal link anche dopo la chiusura. La conferma può proseguire in un altro browser.

Le Lottie saranno fornite dall'utente in `public/assets/animation`; nessun player/asset aggiunto ora. B08/B09 andranno estesi anche alle prove quando saranno implementati con regole approvate. Dati 2025, prove già sorteggiate e ufficiale sono conservati. Evidenze e limiti del rilascio nell'audit.

## Accesso con password — decisione del 3 dicembre 2026

L'utente ha richiesto e autorizzato implementazione completa e pubblicazione: email/password come accesso principale, credenziali salvabili nel browser, sessione riutilizzata e Magic Link conservato come alternativa. Gli account esistenti impostano una password sullo stesso UUID dal Profilo oppure con «Password dimenticata?». I nuovi account scelgono la password all'iscrizione e confermano l'email. Recupero mediante email monouso Supabase, senza creare un nuovo account. Nome, avatar, ruoli e partecipazioni restano associati all'identità originaria. Questa decisione supera il precedente requisito «senza password»; cambio email e collegamento allo storico rimangono fuori ambito. Verifiche e rilascio sono registrati nell'audit.

## Avatar natalizi esclusivi — 3 dicembre 2026

Integrati i **50 PNG originali** di `public/assets/avatars/`, numerazione continua 001–050, senza rinomine o duplicazioni. La raccolta è riservata ai profili degli account reali: il completamento del profilo prenota l'avatar anche prima dell'iscrizione distinta al 2026. I personaggi fittizi delle simulazioni conservano le quattro scelte precedenti e non consumano questa disponibilità.

- Nel completamento del profilo dopo Magic Link, scelta facoltativa in griglia responsive; **Automatico** assegna il primo numero libero al salvataggio. Un conflitto manuale richiede una nuova scelta. Con tutti gli avatar occupati il profilo non viene creato parzialmente; l'account Auth resta accessibile.
- Nel profilo, immagine corrente e **Cambia avatar** aprono il selettore con scelta attuale selezionata. Occupati disabilitati, conferma atomica, avatar precedente liberato soltanto a salvataggio riuscito. Nome e cognome restano modificabili soltanto dagli amministratori nei percorsi esistenti.
- Unicità nel database, sessione verificata e RPC personali; nessun ID utente accettato per le modifiche. I profili esistenti con avatar emoji mantengono il valore salvato e riservano il PNG corrispondente.

L'utente ha successivamente richiesto il push per la prova online e autorizzato esplicitamente la migrazione Supabase: applicata come `20261203114528_exclusive_avatars`, con conservazione verificata delle 24 tabelle preesistenti. Interfaccia pubblicata su **https://fanta-claus.vercel.app** dal commit `879e541`, inviato al branch `codex/b01-b02`. Nessuna apertura delle iscrizioni o attivazione ufficiale. Verifiche e limiti nell'audit; prova con il proprio account ancora affidata all'utente.

## Partecipazione reale alle simulazioni — 3 dicembre 2026

L'utente ha approvato una prova con **il proprio account reale + 29 fittizi**, con il destinatario visibile nella propria pagina Profilo, e ha richiesto il ritorno immediato alla gestione dopo aver cambiato pagina. Ogni nuova simulazione può includere il creatore tramite **Partecipo anch’io** (selezionato inizialmente); togliendo la spunta resta disponibile la prova con soli 30 fittizi. Nessun altro account può essere indicato dal client e nessun account reale viene aggiunto retroattivamente alle simulazioni già sorteggiate.

La partecipazione è persistita separatamente da quella ufficiale; il profilo mostra le proprie simulazioni e il relativo Secret Santa, anche con l'ufficiale inattiva. Per tornare alla gestione sono disponibili **Simulazioni** nel menu admin e **Gestisci simulazione** nella scheda personale; dalla gestione, **Vai al mio profilo**. Le anteprime amministrative rimangono limitate ai fittizi: neppure un admin può usarle per leggere il destinatario di un account reale. I dati della precedente prova restano conservati. Implementazione e collaudo operativo esclusivamente sul Supabase online autorizzato; nessun avvio di fixture Docker.

## Destinazione di collaudo confermata — 3 dicembre 2026

L'utente ha ribadito che tutte le prove operative devono usare direttamente **Supabase online** e ha autorizzato quanto necessario per pubblicare la versione attuale. Destinazione corrente: **https://fanta-claus.vercel.app**, con il progetto Supabase `fanta-claus` esistente. Pubblicato B07 e applicate online le due migrazioni mancanti in un'unica transazione, senza modificare i dati esistenti, attivare l'ufficiale o aprire le iscrizioni. Le precedenti consegne e procedure locali sono snapshot storici, non il percorso richiesto per il collaudo attuale. I test unitari restano isolati; non avviare fixture Docker per sostituire le prove online richieste. Se una decisione incerta comporta un cambio di destinazione o ambito, chiedere prima all'utente. Il collaudo operativo prosegue con l'account reale già presente e le simulazioni sul sito pubblicato; evidenze e limiti nell'audit.

## B07 — perimetro approvato e implementazione locale, 3 dicembre 2026

La richiesta «Secret Santa definitivo» autorizza il percorso completo account Magic Link → profilo → iscrizione distinta → partecipanti → sorteggio → sblocco → rivelazione personale, comprese le integrazioni necessarie a home, accesso, amministrazione e simulazioni. **Chiarimento esplicito dell'utente dopo il primo collaudo:** B07 deve utilizzare l'identità visiva e i componenti esistenti, conservando logo, sfondo, palette e stile dei bottoni. Il precedente ampliamento a un restyling è stato rifiutato e rimosso; non costituisce una decisione approvata. B10 resta separato; TeamBuilder, voti e classifica sono fuori ambito. Testi essenziali, nessun nuovo slogan o banner di sviluppo/roadmap nelle schermate. Il collaudo browser finale è affidato all'utente su sua richiesta; le prove automatiche e DB rimangono a carico di Codex.

- Ruoli per edizione esistenti conservati. Nessun amministratore ufficiale aggiunto e nessuna email/identità hardcoded come autorizzazione. Gli account amministrativi delle sole fixture isolate restano strumenti di test.
- Unico motore per iscritti reali e fittizi, con casualità crittografica, destinatari unici, nessuna autoassegnazione e minimo due iscritti. Coppie reciproche e cicli multipli sono ammessi.
- Iscrizioni definitivamente bloccate dal primo sorteggio riuscito, anche se annullato prima dello sblocco. L'annullamento elimina soltanto le assegnazioni di quella partita e rimuove la relativa programmazione. Nessuna riapertura implicita, procedura straordinaria o modifica alle squadre future.
- Sorteggio programmato nel DB ogni minuto e avvio manuale condividono controlli e transazione. Lo sblocco è manuale e definitivo. Prima dello sblocco nessun destinatario viene restituito; dopo, solo quello del partecipante autenticato. Admin senza accesso alle coppie altrui.
- Primo recupero del nome tramite POST personale autenticato, con prima rivelazione persistita. GET successivi restituiscono lo stesso destinatario senza obbligare a ripetere l'animazione. Il biglietto animato React/CSS dura 1,1 secondi, è saltabile e rispetta movimento ridotto; non determina l'assegnazione.
- Simulazioni: generazione di 30 fittizi in partita vuota e aperta; statistiche aggregate delle invarianti; osservazione personale consentita soltanto per fittizi appartenenti alla simulazione verificata, con lo stesso componente di rivelazione.

Date e orari inseriti nell'ora del dispositivo, convertiti in timestamptz; ufficiale governata dal tempo del database, simulazioni dall'adattatore B06. Il calendario ufficiale resta da impostare. D04/D05/D07/D08 e le eccezioni D09 restano aperte per i blocchi pertinenti. B07 è implementato localmente: nessuna migrazione remota, pubblicazione o attivazione autorizzata/eseguita. Stato dei test e limiti nell'audit; procedura manuale nel runbook.

## Destinazione operativa — 30 novembre 2026

L'utente richiede l'uso del progetto Supabase online esistente anche per le prove e conferma il deployment futuro su Vercel, dominio `https://fanta-claus.vercel.app`. Dopo inventario e prove isolate ha autorizzato esplicitamente il bootstrap 2026 e il ritiro degli accessi applicativi alle sette tabelle 2025, conservandone tutte le righe nel database. Non è richiesta ora l'importazione dello storico nella nuova versione; non è stato prodotto o certificato un backup ripristinabile.

Modello 2026 installato online: una partita ufficiale **inattiva**, iscrizioni chiuse, gestione di più simulazioni disponibile, nessuna simulazione creata. L'utente ha salvato esposizione del solo schema `fc_api`, template e callback Auth; diagnostica cloud e home/API Next contro il cloud verificate. Primo invio Magic Link accettato, un account Auth creato: conferma email/profilo e ruolo admin ancora da completare. Restano consegna email reale/SMTP pubblico, prove A/B/admin e configurazione Vercel. Il runtime Docker rimane un'alternativa esplicita. Regole di gioco e B07–B09 restano da implementare; collegamento e migrazione non equivalgono al completamento del gioco o a un collaudo isolato dalla produzione. Dettagli nel [runbook](IDENTITY_EDITION_RUNBOOK.md#supabase-online-e-vercel--30-novembre-2026); le sezioni datate sotto sono snapshot precedenti.

## Allineamento B06 — 20 novembre 2026

Requisiti R26-01–R26-09 e decisioni aperte invariati. Implementati runtime Supabase locale reale e gestione amministrativa di più simulazioni persistenti: nome, partecipanti fittizi senza Auth, configurazione iscrizioni, tempo reale/congelato, stato derivato e cancellazione selettiva con conferma. Le sole fasi disponibili sono preparazione e iscrizioni aperte/chiuse; sorteggio, TeamBuilder, regali, voti e classifica richiedono B07–B09. Nessun algoritmo di gioco duplicato o regola 2025 trasferita.

Una fixture privilegiata, esplicitamente locale e a scadenza, consente di provare account, profili e iscrizioni con l'ufficiale inattiva. Non viene installata dalle migrazioni né abilitata dall'avvio ordinario. Autenticazione Magic Link e ruoli rimangono quelli reali. Stato delle verifiche, limiti sullo storico e istruzioni in [audit](AUDIT_REPORT.md) e [runbook](IDENTITY_EDITION_RUNBOOK.md); le sezioni precedenti B03–B05 sotto sono snapshot storici.

## Allineamento tecnico B03+B04+B05 — 20 novembre 2026

Requisiti R26-01–R26-09 e decisioni D01–D11 **invariati**. Le indicazioni «non implementato» degli snapshot sottostanti sono storiche; per lo stato attuale valgono questa sezione, l'[architettura](ARCHITECTURE.md) e il [runbook](IDENTITY_EDITION_RUNBOOK.md).

- Implementati localmente Auth Magic Link/SSR, profilo, avatar validati, ruoli limitati per edizione e membership distinta dall'account. Accesso esistenti indipendente dalla chiusura; nuove creazioni/iscrizioni protette anche dal DB. D01 recupero/cambio email rimane aperta; guard e flusso reale GoTrue da collaudare.
- Modello nuovo separato dalle sette tabelle 2025; nessuna associazione per nome/owner e nessuna trasformazione dei valori storici. Solo 2026 nelle pagine ordinarie; accesso con vecchi codici ritirato. Vecchi flussi di squadre/voti/classifica preservati fuori instradamento, non trasferiti come regole 2026.
- Seed ufficiale 2026 **inattivo**, iscrizioni chiuse, nessuna scadenza inventata. Comando di attivazione manuale presente ma non eseguito su alcun servizio. Nessuna partita remota attivata. Le sole attivazioni delle suite sono temporanee su fixture locali.
- D03: scelta tecnica prudente implementata per edizione, senza ruolo globale o lettura assegnazioni. Concessione/revoca soltanto privilegiata; conferma funzionale dell'ambito ancora necessaria prima della pubblicazione.
- Solo strutture per future partite/simulazioni/Secret Santa; B06–B09 e le decisioni su squadre, punteggi, visibilità, sorteggio e ritiri restano fuori dall'implementazione corrente.
- Migrazioni versionate/RLS implementate e testate con PostgreSQL/PGlite; Auth/Data API reali, SMTP pubblico, schema legacy completo, integrità/backup/ripristino 2025 reale e configurazioni Supabase/Vercel ancora da verificare. La produzione non è modificata e i blocchi non sono dichiarati verificati integralmente.

## Aggiornamento tecnico B01+B02 — 20 novembre 2026

Requisiti R26-01–R26-09 e decisioni D01–D11 invariati. F01–F09 sotto restano la ricostruzione storica 2025; per il codice attuale valgono le seguenti correzioni tecniche e l'[architettura aggiornata](ARCHITECTURE.md).

- Identità UI da sessione verificata sul server, con player/ruolo autorevoli; logout navbar/profilo invalida lo stesso cookie. Nessuna Supabase Auth/Magic Link ancora implementata.
- Operazioni admin protette uniformemente; anteprima solo con `?preview=1` e sessione admin. Premi pubblici soggetti al flag; nessun dettaglio nominativo dei votanti nei payload pubblici. Le composizioni delle squadre restano pubbliche come nel 2025, in attesa della decisione 2026 D07.
- Squadre lette/salvate tramite API personale, con controlli server di titolarità/fase e vincoli già presenti nel builder 2025; rimosse scritture Supabase dal browser e ripristino automatico di cache. Scadenza assente/illeggibile sospende le modifiche; nessuna data 2026 inventata. Voti limitati dal server alla finestra 2025 già implementata nella UI.
- Autosave team con comandi sospesi durante la richiesta e conferma solo su persistenza; nessuna scrittura dopo errore iniziale. UI voti/gift distingue errore e ricevuta di salvataggio. Bonus gift salvato all'uscita dal campo, categoria al cambio; aggiornamenti preservano receiver/bonus omessi. Le opzioni di selezione vuota non promettono più una cancellazione inesistente: rimozioni funzionali da concordare.
- Il reset globale è disabilitato lato server e rimosso come azione UI per proteggere lo storico. Una nuova edizione non si apre tramite reset.
- Formula 2025, `santa_owner_id`/`receiver_owner_id`, numero massimo 7 e capitano x2 restano comportamento storico; non sono regole nuove 2026. Le fixture numeriche verificano equivalenza tecnica, non riconciliano i dati storici reali (D05).
- Tooling/test isolati e dipendenze aggiornati; `SUPABASE_URL` server a runtime con fallback pubblico preesistente. Nessuno schema, grant/RLS, migrazione o ambiente remoto creato. Serializzazione/versioni applicative non certificano atomicità distribuita.

Stato e limiti per ogni criticità in [AUDIT_REPORT.md](AUDIT_REPORT.md), B01/B02 nella [roadmap](ROADMAP.md). Prima delle nuove funzionalità servono schema/policy sanificati e prove DB isolate.

## Ricostruzione storica e requisiti approvati

Rilevazione del codice e consolidamento requisiti: **19 novembre 2026**, baseline commit `0b21649` del 16 dicembre 2025. Documento di requisiti e ricostruzione statica: la presenza del codice non certifica il funzionamento del servizio remoto. Vedere [architettura](ARCHITECTURE.md), [audit](AUDIT_REPORT.md) e [roadmap operativa](ROADMAP.md).

## Stato e confini

Le funzionalità seguenti sono confermate dai sorgenti 2025. Non sono stati eseguiti login, scritture, reset o verifiche sul database reale. Non risultano implementati registrazione email, modifica del profilo, sorteggio Secret Santa, iscrizioni a un evento o gestione di più edizioni.

Il termine `owner_id` identifica un partecipante applicativo, non un utente Supabase Auth verificato. L'elenco frontend contiene 32 partecipanti con ID `p1`–`p32`; non ne è stata verificata la corrispondenza con le righe remote di `players`.

Le sezioni F01–F09 ricostruiscono il codice 2025 e restano separate dai requisiti approvati R26-01–R26-09. Questi ultimi non sono implementati né verificati: l'aggiornamento documentale non risolve i problemi dell'audit. Le proposte tecniche e le decisioni rimandate sono elencate separatamente in fondo al documento.

## Funzionalità 2025 confermate

### F01 — Home e navigazione

- **Percorso e frontend:** `/`, `src/app/page.tsx`; navbar globale `MainNavbar`, podio `PodiumPublic`. CTA verso login/profilo e categorie; classifica raggiungibile anche senza login tramite URL e podio.
- **Backend e dati:** GET `/api/admin/team-deadline`, GET `/api/admin/leaderboard-publish`; se pubblicata, GET `/api/leaderboard`. Impostazioni `team_lock_deadline` e `leaderboard_published` in `game_settings`, squadre e punteggi derivati.
- **Validazione e permessi effettivi:** fasi visuali calcolate nel browser; le CTA leggono `fanta_owner_id` in localStorage. Nessuna sessione server richiesta per home e classifica pubblica.
- **Dipendenze:** scadenza squadre, chiusura voti fissa, pubblicazione manuale.
- **Fragilità:** fase memoizzata senza orologio reattivo; errori di lettura confusi con mancata pubblicazione; date scritte nei testi diverse dalle fonti di configurazione. La navbar usa un proprio stato locale, indipendente dal cookie.

Evidenze: `src/app/page.tsx:24,44,71,85,276`; `src/components/MainNavbar/MainNavbar.tsx:33,98`.

### F02 — Accesso con codice e sessione

- **Percorso e frontend:** `/login`, campo codice e invio; successo → `/profilo`. Errori e caricamento gestiti in `src/app/login/page.tsx`.
- **Backend e dati:** POST `/api/login` cerca in `players` il codice normalizzato con trim e maiuscolo; restituisce ID, nome (`display_name` con fallback ID) e ruolo. Firma JWT HS256 con `ownerId` e scadenza 30 giorni; cookie `fanta_session`, HttpOnly, SameSite=Lax, Secure in produzione. Nessun refresh token o provider email.
- **Validazione:** codice non vuoto lato server; campo frontend massimo 10 caratteri. Il limite e il tipo stringa non sono imposti dal server. Generazione, distribuzione, unicità ed entropia dei codici non verificabili.
- **Permessi:** `/profilo` verifica il JWT sul server e passa il suo owner ID al client. Le API admin protette interrogano anche `players.is_admin`. La sessione non è una sessione Supabase Auth.
- **Dipendenze:** `SESSION_SECRET`, client Supabase con service role, tabella `players`.
- **Fragilità:** nessun rate limit applicativo; nessun meccanismo applicativo di revoca dei singoli JWT; localStorage mantiene una seconda rappresentazione dell'accesso. Il logout dal profilo chiama POST `/api/logout`; il logout dalla navbar cancella soltanto localStorage e lascia valido il cookie.

Evidenze: `src/app/api/login/route.ts:13`; `src/lib/session.ts:6,13,30`; `src/app/profilo/page.tsx:5`; `src/app/profilo/ProfiloClientShell.tsx:487`; `src/components/MainNavbar/MainNavbar.tsx:57`.

### F03 — Profilo e riepilogo personale

- **Percorso e frontend:** `/profilo` → `ProfiloClientShell`; saluto, collegamento admin se indicato dal ruolo, composizione squadra prima della scadenza, riepilogo e punteggi dopo la chiusura.
- **Backend e dati:** browser legge `players(name,is_admin)` e `teams(members,captain_id)` tramite client pubblico; GET `/api/leaderboard` per punteggi; lettura deadline via API. Nessun endpoint per modificare nome, email o profilo.
- **Validazione e permessi:** il server protegge l'entry point con JWT; le successive letture dirette Supabase dipendono da grant/RLS remoti non verificati. Il ruolo letto nel browser serve alla visualizzazione del bottone.
- **Dipendenze:** identità, elenco statico partecipanti per risolvere i membri, squadre, configurazione e classifica.
- **Fragilità:** nome risolto da `name`, diversamente dal login; riepilogo caricato una volta anche prima del lock e non aggiornato dopo l'editing nella stessa visita; ID non presenti nell'elenco statico scompaiono dal riepilogo.

Evidenze: `src/app/profilo/ProfiloClientShell.tsx:237,354,387,426,655`.

### F04 — Squadre e capitano

- **Percorso e frontend:** profilo aperto → `TeamBuilder`; click sulle card o icone aggiunge/rimuove partecipanti; icona regalo assegna il capitano tra i selezionati. Default 7 membri. La UI non esclude il proprietario dall'elenco selezionabile.
- **Backend e dati:** lettura diretta `teams` per owner; fallback cache locale `fanta_claus_team_${playerId}` (supporta vecchio array e oggetto con capitano); a ogni modifica upsert diretto Supabase su `owner_id`, con `members` e `captain_id`. Non esiste un endpoint server per salvare la squadra.
- **Validazione:** la UI evita duplicati, limita il numero di membri e richiede che il capitano selezionato sia membro. Rimuovendolo lo deseleziona. Il database riceve anche squadre parziali e senza capitano; la conferma visiva è abilitata logicamente a squadra completa, ma non impone la persistenza.
- **Permessi:** owner passato dal componente server; autorizzazione delle scritture effettive e blocco temporale nel database non verificati. Il flag `isLocked` protegge soltanto il client.
- **Dipendenze:** login, partecipanti statici, deadline; classifica usa i membri salvati senza convalidare numerosità, duplicati o appartenenza del capitano.
- **Fragilità:** autosave concorrenti, fallback dopo errori di lettura, cache ripristinabile dopo reset, nessuna conferma della scrittura collegata al pulsante “Salva squadra”. Componenti utilizzabili mentre il primo caricamento non è completato.

Evidenze: `src/components/TeamBuilder.tsx:55,70,138,194,209,222,334`; `src/app/profilo/ProfiloClientShell.tsx:461,474,925`.

### F05 — Scadenze e fasi del gioco

- **Percorso e frontend:** admin imposta una data/ora; home e profilo leggono GET `/api/admin/team-deadline`. Il profilo aggiorna il countdown ogni secondo e, al superamento, sostituisce il builder con riepilogo e votazioni/attesa.
- **Backend e dati:** GET/POST `/api/admin/team-deadline`; `game_settings.key=team_lock_deadline`, `value={deadlineIso}`. Valore falso/vuoto nel POST cancella l'impostazione.
- **Validazione:** UI converte `datetime-local` in ISO; API non verifica che il valore sia una data valida. Assenza/errore di deadline lascia il builder aperto. Il confronto usa l'orologio del browser.
- **Permessi:** GET usata pubblicamente; POST senza verifica di sessione o ruolo. Non esiste controllo server della fase su squadre e voti.
- **Dipendenze:** configurazione globale; chiusura voti hardcoded `2025-12-16T13:00:00+01:00` in home e profilo. La data del 20 dicembre in `src/config/gameConfig.ts` non è importata.
- **Fragilità:** la finestra voti UI esiste solo se la deadline squadre precede quella dei voti; testi annunciano 15 dicembre 12:30 e pubblicazione 16 dicembre 15:00, ma la pubblicazione è manuale e non programmata.

Evidenze: `src/app/api/admin/team-deadline/route.ts:18,41`; `src/app/profilo/ProfiloClientShell.tsx:28,285,311,895`; `src/app/page.tsx:10,307`.

### F06 — Categorie e registrazione dei regali

- **Percorso e frontend:** `/categorie-regali` mostra le categorie con punti; `/admin` → `AdminRegaliClient` crea/modifica/elimina categorie e associa a ciascun partecipante categoria e bonus/malus, con filtri tutti/mancanti/assegnati.
- **Backend e dati:** GET `/api/categories`; POST/PUT/DELETE `/api/admin/categories`; GET/POST `/api/admin/gifts`; GET `/api/admin/base-data`. Tabelle `gift_categories`, `gifts`, `players`. Gift upsert su `santa_owner_id`; `receiver_owner_id` opzionale nell'API, non esposto né conservato nella mappa UI.
- **Validazione:** delete categoria controlla se esiste almeno un gift collegato (409 se in uso); payload categorie quasi privo di validazione runtime. Gift richiede santa e categoria non vuoti, converte bonus non finito a 0 e destinatario omesso a null; esistenza di riferimenti e vincoli sono delegati al DB non verificato.
- **Permessi:** base-data e gifts verificano JWT e ruolo nel database; categorie CRUD non lo fanno. La pagina categorie controlla soltanto localStorage e l'API di lettura è pubblica.
- **Dipendenze:** giocatori DB, categorie, calcolo classifica. Scelta manuale di una sola categoria per gift: nessun algoritmo per selezionare la categoria di maggior valore tra più categorie, anche se il testo lo annuncia.
- **Fragilità:** scegliere “Nessuna” cambia soltanto lo stato locale; mancato rollback su errori di salvataggio; update del bonus a ogni battuta; destinatario esistente sovrascritto con null; divergenza semantica regalo ricevuto/donato.

Evidenze: `src/app/categorie-regali/CategorieRegaliClient.tsx:33,121`; `src/app/api/admin/gifts/route.ts:17,60`; `src/app/api/admin/categories/route.ts:13,35,65`; `src/app/admin/AdminRegaliClient.tsx:241,363,396,417`.

### F07 — Votazioni dei pacchi

- **Percorso e frontend:** nel profilo, dopo il lock squadre e prima della chiusura voti, `VotingPanel` presenta tre select: `best_wrapping`, `worst_wrapping`, `most_fitting`. Le opzioni escludono il proprio ID.
- **Backend e dati:** GET `/api/votes?voter_owner_id=...`; POST `/api/votes` con votante, destinatario e tipo; tabella `package_votes`. Upsert con conflitto atteso `(voter_owner_id,vote_type)`: intende sostituire il voto precedente della stessa categoria.
- **Validazione:** server richiede campi truthy, tipo tra i tre ammessi e votante diverso dal destinatario. Non verifica tipi stringa, esistenza dei partecipanti, sessione, appartenenza, fase o scadenza. Il vincolo UNIQUE necessario all'upsert non è verificato.
- **Permessi:** le API accettano identità indicata dal chiamante anche senza cookie. I propri voti sono protetti soltanto per convenzione della UI; è possibile richiedere un altro voter ID.
- **Dipendenze:** partecipanti statici, fasi UI, impostazione punti votazioni per il calcolo finale.
- **Fragilità:** voto alterabile per altri utenti, voto tardivo accettato dal codice, scelta “Nessuno selezionato” invia una stringa vuota rifiutata dal backend senza ripristinare la UI. Non esiste DELETE voto.

Evidenze: `src/app/profilo/ProfiloClientShell.tsx:67,82,97,134,895`; `src/app/api/votes/route.ts:19,81`.

### F08 — Punteggi, premi, classifica e podio

- **Percorso e frontend:** `/classifica` mostra classifica, premi ed espansione membri; home mostra i primi tre quando il flag è pubblicato. Admin può generare un'anteprima e cambiare pubblicazione. Nessun job pianificato o salvataggio di uno snapshot risultati.
- **Backend e dati:** GET `/api/leaderboard` legge `game_settings`, `teams`, `players`, `gifts`, `gift_categories`, `package_votes`; GET `/api/awards` è filtrata dal flag, mentre GET `/api/admin/awards` non lo è. `/classifica` chiama quest'ultima anche prima di conoscere il flag. GET/POST `/api/admin/vote-points`; GET/POST `/api/admin/leaderboard-publish`.
- **Regola effettiva:** per partecipante, punti gift = punti categoria + bonus/malus, indicizzati da `santa_owner_id`. Ogni vincitore di una categoria voti riceve **una volta** il valore configurato per quella categoria; tutti gli ex aequo lo ricevono. Il numero di voti non moltiplica il premio. Per ogni membro della squadra si sommano gift e premi; il capitano moltiplica l'intera somma per 2, anche se negativa. Totale squadra = somma dei membri salvati.
- **Regole di presentazione:** ordinamento per totale decrescente; nessuno spareggio esplicito per squadre a pari punti, posizioni e podio assegnati per indice. Squadre senza membri escluse, squadre parziali incluse. Prima della pubblicazione, API pubblica restituisce tutte le squadre non vuote con membri/capitano e punti zero, ordinate per nome.
- **Permessi e validazione:** anteprima admin basata su header `x-fanta-owner-id` confrontato con `players.is_admin`, senza legame al cookie. Flag e punti modificabili senza sessione. Con pubblicazione attiva, `votingDetails` rivela anche chi ha votato chi a qualunque chiamante; anonimato dei voti non è un requisito 2025 verificato.
- **Dipendenze e fragilità:** dati globali e mutabili, nessun risultato congelato; letture separate possono produrre un insieme incoerente durante modifiche concorrenti. Errori lettura voti/config possono produrre classifica 200 incompleta. Endpoint awards usano nomi statici e normalizzazione diversa da leaderboard. Le etichette UI +5/-5/+10 non sono la configurazione autorevole, che ha default 0.

Evidenze: `src/app/api/leaderboard/route.ts:106,175,233,277,301,351,390,404`; `src/app/api/awards/route.ts:32`; `src/app/api/admin/awards/route.ts:26`; `src/app/classifica/page.tsx:60,87,109`; `src/components/PodiumPublic.tsx:81`.

### F09 — Gestione amministrativa e reset

- **Percorso e frontend:** `/admin` carica base-data; 401/403 → login; `AdminRegaliClient` gestisce gifts, categorie, punti votazioni, scadenza, anteprima/pubblicazione e reset con conferma del browser.
- **Backend e dati:** API elencate sopra, più POST `/api/admin/reset-game`: cancella `teams` con owner non nullo e poi `package_votes` con voter non nullo. Conserva players, gifts, categorie e game_settings, incluso il flag di pubblicazione.
- **Validazione e permessi:** la conferma del reset esiste solo nella UI; endpoint senza autenticazione e senza transazione. Solo base-data e gifts applicano realmente la verifica admin basata su sessione.
- **Dipendenze:** tutti i flussi di gioco; il pannello non offre gestione partecipanti, codici o edizioni.
- **Fragilità:** fallimento della seconda cancellazione lascia reset parziale; la UI svuota la mappa dei gifts che il server ha conservato; cache squadre non invalidata e potenzialmente ripersistita. Nessun registro amministrativo applicativo rilevato.

Evidenze: `src/app/admin/page.tsx:39`; `src/app/admin/AdminRegaliClient.tsx:757`; `src/app/api/admin/reset-game/route.ts:15`.

## Ruoli e permessi: intenzione e attuazione

| Attore | Comportamento disponibile | Limite reale |
| --- | --- | --- |
| Visitatore | Home, login; URL classifica e API pubbliche | Può anche invocare API prive di guard: è un difetto, non un permesso di business |
| Partecipante con cookie valido | Profilo, builder, voti secondo UI | Proprietà dei dati non verificata uniformemente nel backend |
| Amministratore (`players.is_admin`) | Pannello gestione | Verifica server effettiva soltanto su base-data e gifts; header classifica impersonabile |

Questi ruoli descrivono lo snapshot storico 2025 e non autorizzano a conservare le falle nel 2026. Matrice tecnica completa in [ARCHITECTURE.md](ARCHITECTURE.md).

## Requisiti funzionali 2026 approvati

### R26-01 — Edizione visibile e attivazione

- La web app deve mostrare esclusivamente l'edizione 2026. I dati 2025 devono essere conservati senza cancellazioni; non serve ora un'interfaccia di consultazione dello storico.
- La partita ufficiale 2026 sarà attivata manualmente dagli amministratori dopo il collaudo. Pubblicare un deployment e attivare la partita sono operazioni distinte.
- Separare dati e configurazioni per preservare lo storico; nessun reset globale per inaugurare il 2026. Il modello dati concreto resta una proposta da verificare, non una struttura già presente.

### R26-02 — Registrazione, autenticazione e profilo

- Sostituire i vecchi codici personali con **Supabase Auth, email/password come accesso principale e Magic Link come alternativa**, secondo la decisione del 3 dicembre 2026. La sessione persistente deve consentire il ritorno senza richiedere nuovamente le credenziali quando ancora valida.
- Registrazione autonoma, senza approvazione amministrativa e senza filtro sul dominio email. Il link della web app sarà condiviso nel gruppo WhatsApp aziendale: **la disponibilità del link non costituisce una restrizione tecnica agli utenti aziendali** e non verifica l'appartenenza all'azienda.
- Dopo la chiusura delle iscrizioni gli utenti già registrati devono continuare ad accedere, impostare o recuperare la password. Il blocco di una nuova iscrizione non deve bloccare password o Magic Link di un account esistente.
- Profilo con nome, cognome e avatar scelto da una raccolta predefinita. L'utente può modificare soltanto l'avatar; nome e cognome possono essere corretti dagli amministratori.
- Identità stabile ricavata da una sessione verificata sul server, condivisa da API e autorizzazioni database. ID in parametri, body, header o localStorage non identificano autorevolmente l'utente e non possono modificarne l'identità o i privilegi.
- L'eventuale associazione allo storico 2025 richiede una procedura verificata, senza dedurre identità dal nome o da ID forniti dal browser; la conservazione del 2025 non impone di esporlo nell'app.

### R26-03 — Iscrizioni e insieme dei partecipanti

- Gli amministratori configurano data e ora di chiusura delle iscrizioni.
- Tutti gli utenti regolarmente iscritti partecipano automaticamente al Secret Santa; gli iscritti costituiscono anche l'elenco dei partecipanti selezionabili per le squadre.
- La lista hardcoded dei 32 partecipanti resta un dato del codice 2025 e non sarà la fonte autorevole del 2026.
- Il sorteggio avviene dopo la chiusura delle iscrizioni. Dopo un sorteggio riuscito non sono consentite nuove iscrizioni, anche quando i risultati sono ancora bloccati. Non è approvata una riapertura implicita a seguito dell'annullamento di un sorteggio.
- Con meno di 2 iscritti il sorteggio non può riuscire; gli admin possono prorogare le iscrizioni e riprogrammarlo.

### R26-04 — Secret Santa: esecuzione e riservatezza

- Il sorteggio è programmato dagli amministratori; può essere anticipato manualmente soltanto rispettando la chiusura delle iscrizioni e il minimo di 2 partecipanti.
- Ogni partecipante ha esattamente un destinatario, ogni destinatario è assegnato una sola volta e nessuno può sorteggiare sé stesso.
- Generazione, verifica e salvataggio avvengono atomicamente sul server; errori, retry e concorrenza non devono produrre assegnazioni parziali o sovrascritture silenziose.
- I risultati restano segreti anche per gli amministratori attraverso l'applicazione. Il ruolo admin non permette di leggere la mappa completa né i destinatari degli altri; l'admin partecipante vede soltanto il proprio destinatario alle stesse condizioni degli altri.
- La visualizzazione richiede uno **sblocco manuale degli amministratori**. Prima dello sblocco nessun partecipante riceve il proprio risultato; dopo lo sblocco ciascuno può recuperare esclusivamente il proprio destinatario, anche dopo refresh o nuovo accesso.
- Nessuna assegnazione altrui in API, HTML/SSR/RSC, payload nascosti, browser, log o cache condivise. Proteggere anche tabelle, view/RPC ed eventuali esportazioni; non inviare tutte le coppie al client per filtrarle.
- Prima dello sblocco è consentito annullare e ripetere il sorteggio. Dopo la rivelazione non sono previsti nuovi sorteggi ordinari.
- La gestione dei ritiri eccezionali e delle assegnazioni divenute non valide è rimandata. È stato discusso un nuovo sorteggio completo dopo la rivelazione, ma condizioni e procedura non sono specificate: non è una funzionalità pronta da implementare e non autorizza riparazioni automatiche.

Non sono concordati divieti tra coppie, esclusioni di reparto, restrizioni fra anni, divieto di assegnazioni reciproche o altre regole aggiuntive. Non introdurle implicitamente. La riservatezza applicativa richiesta non equivale a una garanzia di inaccessibilità per chi possiede privilegi infrastrutturali sul database: quel confine deve essere valutato tecnicamente senza ampliare i permessi dell'admin nell'app.

### R26-05 — TeamBuilder e persistenza delle squadre

- **Decisioni del 7 e 9 dicembre 2026:** scelta dei componenti e punti riferiti ai regali che ciascun collega farà. Anche la registrazione amministrativa deve associare il regalo a chi lo ha fatto: categoria e punti del regalo sono del donatore e contribuiscono alle squadre che lo contengono. Formula e categorie restano da definire, senza reinterpretare automaticamente `santa_owner_id` o altri campi storici.

- Il TeamBuilder è disponibile soltanto dopo l'esecuzione riuscita del sorteggio, nella finestra di apertura/chiusura programmata dagli amministratori. L'esecuzione e lo sblocco dei risultati sono eventi distinti: non è richiesto di attendere lo sblocco per il builder.
- Il TeamBuilder 2025 è un riferimento funzionale. **Conferma del 9 dicembre:** 7 colleghi, capitano ×1,5 e autoselezione vietata. Il capitano x2 resta esclusivamente storico.
- Ogni modifica deve essere salvata automaticamente nel database. Il pulsante **«Salva squadra»** conferma esplicitamente il salvataggio corrente, con successo soltanto dopo conferma della persistenza; non introduce un sistema di bozze e conferme obbligatorie.
- Alla scadenza è valida l'ultima configurazione effettivamente persistita. Una scelta soltanto locale o una richiesta fallita non sono un salvataggio riuscito.
- Le squadre incomplete partecipano comunque alla classifica con i membri presenti. La gestione di una squadra senza membri e i dettagli di calcolo della classifica restano da definire.
- Dopo la chiusura soltanto gli amministratori possono modificare singole squadre; le operazioni devono rispettare i permessi e le regole approvate.
- Se un partecipante viene escluso, le squadre che lo contengono restano con un membro in meno: nessun rimpiazzo automatico. Questo non definisce come risolvere le sue assegnazioni Secret Santa.
- Il salvataggio deve proteggere dalle sovrascritture concorrenti, distinguere caricamento, salvataggio, errore e stato confermato, e permettere un recupero senza ripristini silenziosi di dati vecchi. La soluzione tecnica di concorrenza è da valutare.

### R26-06 — Amministrazione

- Supportare più amministratori, che partecipano normalmente al gioco.
- Gli admin gestiscono configurazioni, iscrizioni, tempistiche, programmazione/esecuzione del sorteggio, annullamento e ripetizione prima dello sblocco, sblocco dei risultati e correzioni delle singole squadre; correggono nome e cognome dei profili.
- Nessun potere di lettura delle assegnazioni altrui deriva dal ruolo. L'accesso alle simulazioni è riservato agli amministratori autorizzati.
- Verificare autorizzazioni e titolarità lato server e database per ogni operazione protetta. Nascondere una UI non protegge l'endpoint; l'utente non può assegnarsi il ruolo.
- Ambito globale/per edizione dei ruoli e procedura di concessione/revoca sono ancora da precisare; non ampliare implicitamente i poteri approvati.

### R26-07 — Simulazioni e collaudo

Requisito fondamentale prima dell'attivazione ufficiale:

- Ambiente di collaudo isolato dalla produzione, con accesso alle simulazioni limitato agli amministratori autorizzati.
- Possibilità di creare più partite di prova indipendenti con partecipanti fittizi e simulare fasi e relative scadenze, composizione squadre, votazioni e classifica.
- Sorteggi ripetibili come operazioni di prova, generando nuovi risultati casuali validi; non è richiesta la riproduzione deterministica delle stesse coppie. Le operazioni di prova non concedono nuovi sorteggi ordinari nella partita ufficiale dopo la rivelazione.
- Possibilità di eliminare una singola simulazione senza modificare le altre né i dati ufficiali o storici.
- Attivazione manuale della partita ufficiale 2026 dopo i test; nessuna simulazione deve attivarla automaticamente.

Le simulazioni funzionali, anche con utenti fittizi o tempo simulato, non sostituiscono i test reali di autenticazione, autorizzazione, RLS, transazioni e concorrenza sul database isolato. La simulazione di voti e classifica dipende dalla definizione delle relative regole 2026. Valutare una seconda istanza Supabase e un deployment di collaudo separato; non sono decisioni infrastrutturali già adottate. Non introdurre infrastrutture o nuove tabelle in questa fase documentale.

### R26-08 — Comunicazioni e pubblicazione

- Nessuna notifica email automatica di gioco. Restano necessarie le email Magic Link per l'autenticazione; l'assenza di notifiche non elimina il requisito di consegna affidabile di queste email.
- La web app sarà pubblicata su Vercel. Progetto, runtime, configurazione e meccanismo di programmazione del sorteggio devono essere verificati, senza presumere il deployment attuale.
- Valutare consegna email, necessità di SMTP per produzione e affidabilità dell'esecuzione programmata senza scegliere automaticamente servizi a pagamento.

### R26-09 — Interfaccia e animazioni

- Interfaccia responsive, progettata principalmente per smartphone; restyling completo in una fase successiva, con regole UX/UI dettagliate da definire separatamente.
- Asset Lottie già disponibili saranno la scelta prevalente per le animazioni elaborate. Nell'architettura rilevata non sono presenti player o asset Lottie nel repository: raccolta, compatibilità e integrazione sono attività future.
- Curare accessibilità, tastiera, feedback reali, movimento ridotto, caricamento e costi sul dispositivo. La fine di un'animazione non determina persistenza, punteggi o autorizzazioni.
- Homepage e navigazione 2026 non sono ancora specificate; F01 resta la sola ricostruzione del comportamento 2025.

## Proposte tecniche originarie e verifiche residue

I requisiti precedenti sono approvati. La tabella conserva le proposte tecniche originarie: per le parti ora implementate e le verifiche ancora aperte valgono l'allineamento tecnico iniziale e la [roadmap](ROADMAP.md); non attribuire alle proposte residue lo stato di funzionalità disponibile.

| ID | Proposta / verifica progettuale | Vincolo da dimostrare |
| --- | --- | --- |
| T01 | Separare identità, profilo, partecipazione, edizione e partita/simulazione; valutare modello concreto e migrazione additiva | Schema/grant/RLS reali prima della progettazione delle migrazioni; conservazione 2025 e nessuna contaminazione tra partite |
| T02 | Transazione DB, coordinamento per partita, vincoli e gestione retry per il sorteggio | Atomicità, unicità, nessuna autoassegnazione; concorrenza tra esecuzione programmata, manuale, annullamento e sblocco |
| T03 | Meccanismo affidabile per il sorteggio programmato su Vercel, con recupero degli errori | Verificare frequenza, puntualità, limiti, autenticazione del job, retry e costi; nessun provider o piano a pagamento scelto |
| T04 | Seconda istanza Supabase e deployment di collaudo separato | Isolamento effettivo di credenziali, dati, callback, job, cache e operazioni di eliminazione; più simulazioni indipendenti |
| T05 | Integrazione Supabase Auth con password, sessioni server, redirect/callback, Magic Link e recupero; valutare SMTP | API/compatibilità correnti, limiti, consegna reale e accesso/recupero dopo chiusura |
| T06 | Controllo versione/serializzazione delle scritture e strategia per test E2E, tempo e partecipanti fittizi | Nessuna perdita da richieste fuori ordine o più tab; simulazioni distinte dai test reali di sicurezza e database |

## Registro decisioni e questioni funzionali rimandate

Gli ID D01–D10 sono conservati per non invalidare i riferimenti dell'audit. «Confermata» riguarda il requisito, non l'implementazione.

| ID | Stato dopo il consolidamento | Parte ancora da definire |
| --- | --- | --- |
| D01 | Dal 3 dicembre 2026: email/password principale, Magic Link alternativo, prima password e recupero sullo stesso account; registrazione autonoma senza filtro dominio e accesso degli esistenti dopo chiusura | Cambio email e relativi casi eccezionali; consegna e sessioni sono verifiche tecniche T05 |
| D02 | Aperta: eventuale collegamento verificato dei partecipanti 2025 alle email | Procedura e necessità di associazione; nessun legame dedotto dal nome e nessuna UI storico richiesta |
| D03 | Confermati più admin partecipanti, poteri R26-06 e nessuna lettura dei destinatari altrui | Ruolo globale/per edizione, concessione e revoca |
| D04 | Confermati autosave, sette colleghi con capitano incluso, esclusione di sé e capitano ×1,5. Il 14 dicembre deciso che squadre incomplete o senza membri non partecipano alla classifica finale | Eventuali correzioni admin delle squadre dopo chiusura ed effetto delle esclusioni |
| D05 | Punti al donatore confermati il 7/9 dicembre; regolamento fornito il 14 dicembre: una categoria per regalo consegnato e malus cumulabili. Nuovi contenuti nella pagina admin; motore da allineare separatamente | Precedenza fra categorie sovrapposte; significato storico di `santa_owner_id` e campione 2025 da verificare prima di reinterpretare lo storico |
| D06 | Confermate configurazione e modifica della scadenza squadre da admin, programmazione sorteggio e sblocchi/attivazione manuali | Valore iniziale della scadenza, fuso orario ufficiale, finestre/pubblicazione di voti e classifica |
| D07 | Confermata riservatezza Secret Santa anche rispetto agli admin applicativi. L'admin vede stato, componenti e capitano delle squadre Fanta; i partecipanti vedono solo la propria in questa fase | Eventuale pubblicazione delle squadre agli altri partecipanti e dettaglio dei voti 2026 |
| D08 | Il 9 dicembre approvate le tre votazioni con nome e punti personalizzabili; nelle prove premi interi agli ex aequo, capitano ×1,5 e pubblicazione simulata che congela le modifiche | Pubblicazione ufficiale, presentazione dei pari merito in classifica e correzioni dopo pubblicazione; nessuna attivazione pubblica da questo blocco |
| D09 | Confermati iscritti automatici, minimo 2, chiusura e blocco nuove iscrizioni dopo successo, ripetizione prima dello sblocco e assenza di nuovi sorteggi ordinari dopo rivelazione | Ritiri/eccezioni e assegnazioni non più valide; nuovo sorteggio completo post-rivelazione soltanto discusso, nessuna riparazione automatica approvata. Precisare l'effetto di annullamento/ripetizione su eventuali squadre già composte |
| D10 | Confermati sola edizione 2026 visibile, conservazione del 2025 e attivazione ufficiale manuale dopo collaudo | Eventuale futura consultazione/amministrazione dello storico, fuori ambito attuale |
| D11 | Rimandate homepage, navigazione e regole UX/UI dettagliate | Progettazione separata prima del restyling; smartphone e prevalenza Lottie già confermati |

Schema remoto, grant/policy, SMTP, programmazione su Vercel e isolamento del collaudo sono verifiche tecniche, non requisiti funzionali da inventare. Lo stato aggiornato dei problemi AUD-001–027 è nell'audit; le verifiche Q sul database e sui servizi remoti restano da eseguire.
