# Fanta Claus 2026 — piano regali e risultati

Aggiornato il 18 dicembre 2026. Questo piano riguarda **la partita ufficiale**, separata dalle simulazioni. Il codice e le verifiche effettive restano autorevoli; consultare le [specifiche](PROJECT_SPEC.md) e l'[architettura](ARCHITECTURE.md) pertinenti prima di ogni intervento.

## Come usare il piano

- Procedere per il blocco richiesto, senza anticipare gli altri. Se emergono problemi nei blocchi precedenti, risolverli prima di proseguire, secondo l'ambito concordato.
- Dopo ogni blocco concluso, aggiornare stato, verifiche e decisioni qui sotto e preparare all'utente un prompt dedicato per il blocco successivo. Distinguere sempre implementato, verificato e pubblicato.
- Applicare le istruzioni di [AGENTS.md](../AGENTS.md), in particolare quelle su contenuti UI, verifiche mirate e autorizzazioni. Non applicare migrazioni o modificare dati remoti senza richiesta esplicita.
- Usare i dati ufficiali esistenti, preservando iscrizioni, sorteggio, squadre, regali e storico. Le prove critiche vanno concordate prima e, quando appropriato, svolte su Docker locale con dati fittizi.

## Decisioni concordate

- L'admin registra il regalo selezionando **chi lo riceve**; categoria, malus e speciali si riferiscono al regalo fatto dal **donatore**. Anche la mancata consegna si registra selezionando il destinatario previsto.
- Prima del completamento delle registrazioni, gli abbinamenti degli altri restano riservati anche all'admin; ciascun partecipante conserva l'accesso al proprio destinatario secondo le regole del sorteggio. Dopo il completamento, la lista privata è accessibile soltanto all'account personale autorizzato, se è amministratore; gli altri partecipanti la vedranno solo con la futura pubblicazione.
- I dati dei regali vanno salvati nel database e devono rimanere correggibili. Nessuna classifica parziale è visibile ai partecipanti: si calcola e controlla privatamente prima di pubblicare.
- L'MVP è chi ha il punteggio individuale più alto, comprensivo di bonus e malus individuali, esclusi il moltiplicatore del capitano e gli speciali situazionali di squadra. In caso di parità, tutti i primi sono MVP.
- Per «Attacco dei cloni» il malus è assegnato uguale a ogni membro coinvolto, capitano compreso, prima del moltiplicatore del capitano. «Patatrac!» individua poi il contributo positivo più alto; in caso di parità ne azzera uno, seguendo l'ordine alfabetico.
- I risultati possono avere soltanto valori interi o mezzi punti (`,5`), senza arrotondamenti. I valori base di categorie, bonus, malus e premi di voto sono interi; il moltiplicatore del capitano può produrre il mezzo punto.
- Nelle votazioni ufficiali si sceglie chi ha ricevuto il regalo, anche se stessi; i punti spettano a chi lo ha preparato. L'admin apre manualmente le votazioni dopo l'apertura dei pacchi, senza richiedere il completamento del registro; si chiudono a una scadenza e i voti sono definitivi dopo la conferma. Votano solo i titolari di una squadra valida. Premi iniziali configurabili: pacco migliore +5, pacco peggiore −5, regalo più azzeccato +10. La gestione è nella sezione Fanta dell'admin; riutilizzare la card di accesso dal profilo e il percorso di voto già preparati per la prova privata, collegandoli alla partita ufficiale.
- Le squadre valide per la classifica ufficiale sono quelle con sette colleghi, capitano incluso; le squadre incomplete non partecipano. Rispettare le decisioni e il regolamento 2026, senza trasferire automaticamente regole delle simulazioni o del 2025.

## Blocchi

### 1. Registro dei regali — pubblicato

- Selezione del destinatario, stato di consegna, contenuto, categoria, malus e speciali previsti; salvataggio e correzione con controllo delle revisioni.
- Pubblicato con commit `69fbe00`; migrazione `20261218084033_official_gift_registry_by_recipient.sql` applicata. Verifiche UI/API e PostgreSQL locale con dati fittizi. Il contenuto usa il campo note esistente ed è facoltativo.

### 2. Collegamento riservato al donatore — pubblicato

- Il sorteggio collega internamente il destinatario al donatore. Il registro amministrativo riceve i dati per destinatario; il punteggio sarà attribuito al donatore dal futuro motore.
- Verificati localmente associazione, permessi, correzione e riservatezza. Nessun punteggio ufficiale viene ancora calcolato.

### 3. Visione privata dei Secret Santa — pubblicata

- Sezione separata nel pannello amministrazione. La funzione protetta richiede account personale autorizzato, ruolo admin e registrazioni complete per l'intera rosa; include le mancate consegne.
- Pubblicata con commit `cad027d`; migrazione `20261218085845_official_secret_santa_admin_reveal.sql` applicata. Test della pagina e test PostgreSQL locali con rollback superati. Dopo la migrazione, confronti aggregati hanno confermato invariati 33 abbinamenti, 33 partecipanti e 24 registrazioni di squadra; non sono stati letti gli abbinamenti reali. Lo script di rollback dedicato non è stato provato separatamente.

### 4. Calcolo ufficiale dei punteggi — pubblicato

- Calcolo individuale e di squadra, voti ufficiali, salvataggio privato, segnalazione delle correzioni e comando admin che restituisce soltanto lo stato. Valori base interi, senza arrotondare. Migrazione `20261218104807_official_scoring.sql` applicata online; commit applicativo `2d7497a` su `main`.
- Il 18 dicembre verifiche concordate su PostgreSQL Docker con dati fittizi e rollback hanno coperto donatore, malus cumulati, capitano positivo/negativo, Cloni, Patatrac e parità, Tombola, Amore reciproco, voti ufficiali e pari merito, nessun voto, riservatezza, dati mancanti, correzioni e permessi. Passata una prova simultanea di calcolo durante una correzione poi annullata, in PostgreSQL temporaneo isolato e rimosso. TypeScript e 13 controlli mirati UI/API sono passati. Dopo la migrazione le impronte di sorteggio, 33 partecipanti, 24 squadre, regali, configurazione, regolamento e votazioni risultavano invariate; nessun calcolo eseguito. Verifica visiva ancora da effettuare.
- Ordine concordato: votazioni, completamento del calcolo, MVP, anteprima privata, pubblicazione e gestione delle correzioni successive. Il calcolo si avvia dalla sezione Fanta dell'admin dopo la chiusura del voto e la registrazione dei regali; se non ci sono voti non si assegnano premi di voto.
- Votazioni ufficiali pubblicate con migrazione `20261218101834_official_voting` e commit `5a6d81f`. Dopo l'applicazione le impronte di sorteggio, 33 partecipanti, 24 squadre, regali, configurazione e regolamento sono risultate invariate; nessuna votazione è stata aperta. Superati TypeScript, 23 controlli UI e test PostgreSQL locali con rollback. La riapertura di una finestra già chiusa non è disponibile.
- La pubblicazione e le correzioni dopo la pubblicazione rimangono blocchi successivi.

### 5. MVP — pubblicato

- Usare il punteggio individuale secondo le decisioni sopra, separandolo dagli effetti che valgono solo per la squadra. Tutti i partecipanti con il massimo punteggio sono MVP.
- Verificare bonus, malus, esclusione del moltiplicatore del capitano e degli speciali situazionali, punteggi negativi ed ex aequo. Coordinare il blocco con il motore del punto 4.
- Migrazione `20261218110647_official_mvp.sql` applicata online: deriva gli MVP dai punti individuali dello snapshot al momento del calcolo, senza esporre risultati. Eventuali snapshot precedenti rimangono invariati e risultano da ricalcolare. Verifiche PostgreSQL Docker locali con dati fittizi e rollback passate: bonus e malus, esclusione degli effetti di squadra e del capitano, punteggi negativi e mezzi punti, pari merito, riservatezza e ricalcolo. Dati ufficiali invariati dopo l'applicazione; nessun risultato calcolato.

### 6. Anteprima privata — pubblicata

- Prima della pubblicazione, consentire il controllo di classifica, squadre, punteggi dei membri, punteggi individuali e MVP. Gli abbinamenti sono già disponibili secondo le condizioni del punto 3.
- Decisioni concordate: accesso dalla sezione Fanta dell'admin, esclusivamente con l'account personale autorizzato; mostrare anche bonus, malus e moltiplicatore del capitano. L'anteprima non è disponibile se i risultati devono essere ricalcolati.
- Migrazione `20261218151914_official_results_preview.sql` applicata online: conteggi di assegnazioni, squadre, regali e risultati invariati; accesso anonimo escluso. Verifiche mirate superate: PostgreSQL Docker locale con dati fittizi e rollback per permessi, calcolo assente o non aggiornato, dettagli e speciali; test delle schermate e TypeScript. Codice pubblicato con commit `58f4d6a`, deployment Vercel pronto. La verifica visiva e di utilizzo resta da effettuare.

### 7. Pubblicazione dei risultati — pubblicata

- Pubblicare classifica delle squadre, dettaglio dei punteggi dei membri, punteggi individuali con MVP e sezione degli abbinamenti Secret Santa.
- Decisioni concordate: pubblicazione unica di risultati e Secret Santa da parte del solo account personale amministratore; lettura per tutti gli utenti autenticati. Card in home e profilo visibili solo dopo la pubblicazione. Nella classifica, i totali sono visibili e le righe aprono i dettagli della squadra o del partecipante, inclusi bonus, malus e moltiplicatore.
- Aggiornamento richiesto: una sezione MVP dedicata nella classifica e un'anteprima personale con dati di esempio, righe delle squadre apribili e sezione MVP. Superati i controlli mirati di accesso, rendering e apertura delle righe, oltre a TypeScript; rilascio del codice in corso e verifica visiva a cura dell'utente.
- Migrazione `20261218154237_official_results_publication.sql` applicata online: conteggi di assegnazioni, squadre, regali e risultati invariati; nessuna pubblicazione avviata e accesso anonimo escluso. Superate le prove locali su accessi, calcolo non aggiornato, pubblicazione congiunta, ripetizione del comando e blocco delle correzioni del registro, con dati fittizi e rollback; superati TypeScript e test mirati di classifica, anteprima, conferma e card. La prova in container isolato ha verificato che la pubblicazione attenda una correzione concorrente annullata e usi dati coerenti. Codice pubblicato con commit `25098ab`, deployment Vercel pronto; verifica visiva e di utilizzo ancora da effettuare.
- Nei controlli dei percorsi esistenti, un test preesistente della home si aspetta il link «Crea squadra», mentre il componente già presente su `main` mostra «Vai al profilo»; il rilievo è fuori dall'ambito di questo blocco. Gli altri controlli delle stesse due suite sono passati.

### 8. Correzioni dopo la pubblicazione — pubblicata

- Consentire la correzione dei dati e un nuovo calcolo, con aggiornamento dei risultati pubblicati. Definire con l'utente gli eventuali dettagli ancora aperti del flusso di ripubblicazione.
- Verificare che correzioni, ricalcolo e pubblicazione mantengano risultati coerenti e proteggano i dati della partita. L'attuale blocco di scrittura dopo il flag di pubblicazione va affrontato in questo blocco.
- Decisioni concordate: solo l'account personale amministratore può avviare le correzioni, modificare i regali durante quella fase e ripubblicare; la classifica viene nascosta durante le correzioni fino alla ripubblicazione. Il comando di avvio è nella sezione Fanta dell'amministrazione.
- Migrazione `20261218155416_official_results_corrections.sql` applicata online: conteggi di assegnazioni, squadre, regali e risultati invariati; nessuna pubblicazione avviata, accesso anonimo escluso e storico non accessibile direttamente agli utenti. La pubblicazione precedente resta conservata e viene sostituita soltanto alla ripubblicazione. Superate le prove PostgreSQL locali con dati fittizi e rollback su permessi, classifica nascosta, ricalcolo obbligatorio dopo modifiche, ripubblicazione e conservazione della versione precedente; prova di concorrenza superata con avvio correzioni annullato e modifica concorrente bloccata. Superati TypeScript e controlli mirati dell'interfaccia e del registro. Codice pubblicato con commit `a4d01d6`; verifica visiva e di utilizzo ancora da effettuare.

## Prompt pronto per una verifica finale

```text
Aiutami a preparare una verifica finale dei flussi Fanta Claus 2026 prima della partita, partendo dal piano in docs/PIANO_RISULTATI_2026.md.

Prima controlla lo stato dei punti precedenti e risolvi con me eventuali problemi che impediscono di proseguire. Leggi AGENTS.md, le specifiche e il codice pertinenti; usa esclusivamente i dati della partita ufficiale e preserva sorteggio, squadre, regali e storico.

Riutilizza le verifiche già documentate e individua solo le lacune concrete dei flussi ufficiali: registro regali, votazioni, calcolo, anteprima, pubblicazione e correzioni. Preserva i dati ufficiali e non aprire le votazioni, registrare regali o pubblicare risultati reali per prova.

Concorda con me eventuali interventi e le sole decisioni mancanti sulla UI, rispettando le decisioni già prese e le istruzioni UX in AGENTS.md.

Proponi prima i controlli mirati per questo flusso critico, indicando l'impatto atteso sul consumo, e attendi il mio accordo prima di eseguirli. Preferisco il PostgreSQL Docker locale con dati fittizi; non applicare migrazioni o modificare dati sul database remoto senza una mia richiesta esplicita.

Al termine aggiorna questo piano con stato ed evidenze, segnala ciò che resta aperto e prepara un prompt dedicato al blocco successivo.
```
