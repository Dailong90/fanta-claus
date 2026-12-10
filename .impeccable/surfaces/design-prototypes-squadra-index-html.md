---
version: 1
slug: "design-prototypes-squadra-index-html"
primary_target: "design-prototypes/squadra/index.html"
related_targets: []
---

# Una proposta: l’album vivo della squadra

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
