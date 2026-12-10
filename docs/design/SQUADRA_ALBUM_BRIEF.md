# Una proposta: l’album vivo della squadra

**Scadenza persistita — chiarimento del 10 dicembre 2026:** l’utente sceglie la configurazione reale per partita, riservata all’admin. La fascia verde/oro sopra la lettera resta identica; la data proviene dal server, si aggiorna al ritorno/focus e periodicamente, senza usare il vecchio localStorage. Nel pannello Secret Santa: «Consegna regalo», campo data/ora già presente e «Salva scadenza», con attesa/successo/errore e recupero «Aggiorna» in caso di conflitto. Nessun altro testo introdotto. Data vuota → trattini; superata → zero; orologio congelato della simulazione rispettato. La precedente limitazione al solo browser è superata.

**Profilo e consegna regalo — 10 dicembre 2026:** il comando di modifica è unico, nella hero del profilo. L’ingresso e il ritorno a `/profilo/squadra` mostrano direttamente i componenti; conferma valida e persistita → profilo, senza ricevuta con un secondo «Modifica squadra». Sopra la lettera del solo Luca admin, fascia verde #166534 con titolo «Regalo sotto l’albero entro», data chiara, pacco originale e quattro unità in oro #facc15. Nunito, gerarchia e illustrazioni già approvate; nessun asset nuovo o animazione decorativa. Senza data, trattini; al termine, zero. La data di anteprima è impostata nel pannello Secret Santa della relativa partita e resta locale a quel browser. Verifiche finali: 320/390/1280 px, form da tastiera/touch, countdown sopra la lettera, assenza negli altri account, nessun overflow; screenshot ispezionati. Valutazione: pronto per il riscontro visivo dell’utente, senza estensione della funzionalità reale.

**Reattività del 10 dicembre 2026:** il gesto deve precedere la risposta di rete. Figurina e formazione cambiano subito, con indicatore «Salvataggio…» già presente nel vocabolario dell’app; immagine decodificata prima di avviare il volo, per mostrarlo interamente. La selezione rimane disponibile durante il salvataggio, mentre avanzamento/conferma e ritorno al profilo aspettano la persistenza. Le scelte rapide accodate vengono unite nell’ultima configurazione; nessuna animazione autorizza un successo o impedisce il recupero dall’errore. Nel profilo, lettera all’80% ed eliminazione dei titoli/marchio/email dalla card, su richiesta esplicita.

**Correzione confermata il 9 dicembre 2026:** la hero/navbar del profilo scorre normalmente con la pagina; rimane fissa solo la testata del selettore. Ogni ingresso nel profilo presenta la lettera già scoperta in stato chiuso, con riapertura locale. Stile, composizione e comandi restano quelli approvati.

## Hero del profilo e identità nella navbar — 9 dicembre 2026

Su richiesta e successiva conferma dell’utente, nel solo profilo autorizzato di Luca Garofalo la formazione rossa diventa la hero della pagina. Navbar dello stesso rosso, unita alla hero in un blocco sticky a bordo superiore e laterali. Avatar modificabile e nome a sinistra della navbar, menu a destra; rimossi dalla card sottostante, che conserva l’email. Sul telefono nome su due righe e bersaglio avatar da 52 px; nessun nuovo testo esplicativo.

Finché sette membri e capitano valido non sono presenti, la hero mostra sette posti vuoti e «Crea squadra». Le scelte parziali persistite vengono riprese aprendo il selettore. Con squadra completa mostra la formazione salvata e «Modifica squadra». Un solo comando centrale nel rosso, nello stile giallo arancio del gioco. Countdown e blocco alla chiusura usano la prova. La formazione è condivisa con il selettore, preservando geometria, volti e capitano; il cambio avatar mantiene dialogo, disponibilità e salvataggio già esistenti. Nessuna estensione ad altri account o al Fanta ufficiale.

Stato: direzione del prototipo locale approvata dall’utente il 9 dicembre 2026: «Finalmente hai messo quelcusa di bello e nuovo! Finisci con questo. Poi ti dico cosa aggiustare». Conservare questa impostazione per i successivi ritocchi; non tornare alle proposte scartate. L’approvazione riguarda il concept mostrato, non l’integrazione nell’app o una pubblicazione. L’utente aveva delegato la scelta della proposta: «fanne una» e «da rispettare però stile e colori già esistenti».

Visitor mode: Operate, con espressione illustrata da gioco natalizio. Prima composizione e verifica a 390 px, poi 320 px e desktop. I colleghi si presentano in ordine alfabetico per cognome; nessuna ricerca.

## Direction contract

THESIS: i colleghi diventano figurine illustrate che entrano in una formazione viva; la nomina del capitano cambia il protagonista della composizione.

OWN-WORLD: avatar PNG originali grandi, rosso #b91c1c, verde #166534, oro #facc15, carta chiara. Tipografia rotonda Nunito, icone geometriche coerenti; nessun realismo o nuovo paesaggio.

STORY: scelgo sette colleghi, poi il comando «Scegli capitano» si attiva. Nomino fra i sette componenti e «Conferma squadra» si attiva; posso cambiare nomina prima di confermare. «Modifica squadra» torna al catalogo modificabile e ripete lo stesso percorso.

FIRST VIEWPORT: a 390 px intestazione e titolo compatti, formazione illustrata direttamente sul campo rosso, colleghi in tre colonne su fondo chiaro, comandi essenziali vicino al pollice nella fascia inferiore. La testata rossa compatta resta visibile durante lo scorrimento, anche sul desktop; il catalogo guadagna colonne e il counter compare soltanto nella fascia verde.

FORM: nessun seed; scelta diretta su delega esplicita: «CErcala su internet, inventata o vedi che cazzo vuoi fare ma fanne una» e «Ti lascio lavorare come vuoi da rispettare però stile e colori già esistenti». L’utente non ha fissato la composizione. Il passaggio concept-seed non è stato eseguito: è una deviazione dichiarata dal processo standard, senza attribuire una provenienza retroattiva. Il linguaggio eredita le illustrazioni e i colori del repository; il confronto fra tre proposte è escluso dall’utente.

SIGNATURE INTERACTION: una figurina vola dal catalogo alla formazione; nominare il capitano ricompone le posizioni. Le animazioni rispettano il movimento ridotto e non decidono lo stato dei dati.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Limiti del prototipo

Durante l’uso non accede ad account, API o database. Il roster statico contiene nome, cognome e avatar effettivi dei 33 partecipanti, acquisiti in sola lettura il 9 dicembre 2026; nessun ID account o email è incluso. Le scelte e la conferma restano nel localStorage del browser, senza aggiornare squadre reali o simulate. Nessuna classifica, statistica o nuova regola di punteggio.

Il numero massimo rimane sette e il capitano deve appartenere alla squadra. Su richiesta dell’utente il percorso guidato del prototipo richiede sette membri per aprire la nomina; questo non modifica le regole o le API dell’app, che ammettono squadre parziali. La rimozione del capitano elimina la nomina. Il futuro riuso in simulazione e app deve conservare persistenza, errori, conflitti, permessi e separazione dei contesti; non sono oggetto di questo prototipo.

## Esito della prima revisione

27 verifiche browser superate a 320, 390, 1440 e 1654 px, incluse interazioni con tocco, tastiera e trascinamento touch/mouse. La revisione separata ha confermato risolti i volti coperti nella formazione completa e l’ombra rigida del comando. Resta esito `fix` per il concept-seed non eseguito, ora dichiarato correttamente come deviazione procedurale. Successivamente l’utente ha approvato la direzione del prototipo mostrato e rinviato i ritocchi alle prossime indicazioni; nessuna modifica applicativa o pubblicazione è stata eseguita.

Riferimenti di interazione consultati: [selezione di eroi e componenti in Squad Busters](https://supercell.com/en/news/squad-heroes/), [gestione della squadra](https://support.supercell.com/squad-busters/en/articles/prepare-your-squad.html). Nessun asset Supercell viene copiato.

## Ritocchi concordati il 9 dicembre 2026

- Eliminare titoli e didascalie ridondanti. Titolo iniziale del catalogo: «Scegli 7 colleghi.». «La tua squadra» appare nella formazione completa.
- Compattare e rendere sticky la testata rossa, preservando figurine, colori e animazione. Il catalogo scorre sotto; counter soltanto nella fascia verde.
- Usare tutti i 33 partecipanti in ordine alfabetico, senza ripetere l’ordinamento nel testo.
- Riepilogo → «Conferma squadra» → stato confermato, con ritorno alla modifica fino alla chiusura. Nessun blocco definitivo alla conferma.
- Prevedere già il countdown nella grafica. Finché manca la scadenza reale, mostrare trattini senza una data inventata.
- Riusare successivamente la formazione completa come hero superiore del profilo. Questo riuso è concordato ma non è incluso nell’intervento.

Implementazione e verifiche correnti: `design-prototypes/squadra/README.md` e `.impeccable/review/squadra-refinements/verification.json`. La precedente sezione di revisione descrive il primo prototipo, non le evidenze di questi ritocchi.

## Correzione del cambio capitano

La nomina rimane aperta dopo il tocco su una figurina: si può cambiare capitano più volte senza rimuovere componenti. Con sette membri e capitano, il tasto giallo «Conferma squadra» conferma direttamente senza passaggi intermedi. L’accesso alla nomina è disabilitato finché non sono presenti sette membri. Il capitano è oro con C; il precedente torna verde con spunta. La freccia indietro della nomina si trova a sinistra di «Scegli il capitano.», fuori dalla barra verde.

## Flusso definitivo richiesto per questi ritocchi

- Catalogo: «Scegli capitano» grigio/disabilitato fino a 6/7 e attivo a 7/7. Nessuna C cerchiata o icona nel pulsante.
- Pulsanti principali con sfumatura, pillola e ombra del tema Fanta Claus esistente; grigio uniforme quando disabilitati.
- Nomina: freccia indietro a sinistra di «Scegli il capitano.». «Conferma squadra» sempre presente, disabilitato senza nomina e attivo con capitano valido. Conferma diretta, senza passaggio intermedio.
- «Modifica squadra» dallo stato confermato riapre i 33 colleghi modificabili. Un solo comando nella barra: nessuna azione separata C/Capitano. Prima si libera il posto, poi si ripete sette → capitano → conferma.
- Le scelte locali esistenti sono conservate; un capitano rimasto in squadra resta valido. La dimostrazione nuova non preassegna il capitano.

Evidenze correnti: 68 verifiche browser, `.impeccable/review/squadra-gated-flow/verification.json`. Le sezioni precedenti descrivono le iterazioni storiche; queste decisioni prevalgono sui passaggi superati.

Etichette aggiornate: «Modifica capitano» nel catalogo quando una nomina è già valida; «Modifica squadra» per riaprire la selezione dopo la conferma.

## Integrazione autorizzata nelle simulazioni

**Correzione successiva:** l’utente conferma un pulsante nel proprio profilo per aprire la schermata completa con i dati della prova Fanta. Accesso temporaneo al solo account verificato di Luca Garofalo con ruolo admin. La fascia rossa tocca il bordo superiore e i due bordi laterali; nessuna navbar o card esterna su quella pagina, ritorno al profilo dalla testata. Nel pannello delle simulazioni si ripristina la selezione rapida, usata per collaudare i punteggi. La vista personale usa la prova privata più recente del creatore e la sua copia univoca nel roster; nessuna apertura agli altri partecipanti o all’ufficiale.

Ultima correzione richiesta: rimuovere «FantaClaus» dalla testata rossa e spostare «La tua squadra» al suo posto, a sinistra del countdown. Il titolo resta visibile soltanto con squadra completa; eliminata la seconda riga del titolo sopra la formazione.

Su richiesta esplicita dell’utente, il prototipo approvato viene portato in React e collegato ai salvataggi reali delle sole simulazioni Fanta. Il roster è quello della prova, escludendo il proprietario; nessuna fixture o scelta locale dimostrativa viene importata. Il countdown usa l’orologio congelato della simulazione e la sua scadenza. La conferma attende la persistenza e non impedisce modifiche prima della chiusura. L’interfaccia ufficiale e il profilo restano fuori dal rilascio. Evidenze applicative e deployment sono registrati in `docs/AUDIT_REPORT.md`; le 68 verifiche precedenti riguardano il prototipo statico.
