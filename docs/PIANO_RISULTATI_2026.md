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

### 4. Calcolo ufficiale dei punteggi — prossimo blocco

- Definire e implementare il calcolo individuale e di squadra sui dati ufficiali, con attribuzione al donatore, categorie, bonus/malus, capitano, speciali e, se pertinenti e disponibili, premi delle votazioni.
- Prima di implementare la formula, verificare il regolamento e le decisioni già prese; chiarire con l'utente le regole ancora aperte. Le specifiche segnalano, tra l'altro, la precedenza tra categorie sovrapposte, l'ordine degli effetti rispetto a capitano/voti e lo spareggio di «Patatrac!». Non assumere che la logica della simulazione sia quella ufficiale.
- Il calcolo deve essere avviabile dall'admin quando i dati necessari sono completi; prima della pubblicazione nessun risultato o classifica parziale deve essere visibile ai partecipanti. Chiarire eventuali prerequisiti mancanti, inclusa la disponibilità delle votazioni ufficiali.
- Verificare con esempi indipendenti dalla formula: donatore distinto dal destinatario, bonus/malus, capitano, squadre incomplete, ex aequo e altri casi effettivamente interessati. Conservare i dati ufficiali e non applicare migrazioni remote senza autorizzazione esplicita.

### 5. MVP — da realizzare

- Usare il punteggio individuale secondo le decisioni sopra, separandolo dagli effetti che valgono solo per la squadra. Tutti i partecipanti con il massimo punteggio sono MVP.
- Verificare bonus, malus, esclusione del moltiplicatore del capitano e degli speciali situazionali, punteggi negativi ed ex aequo. Coordinare il blocco con il motore del punto 4.

### 6. Anteprima privata — da realizzare

- Prima della pubblicazione, consentire il controllo di classifica, squadre, punteggi dei membri, punteggi individuali e MVP. Gli abbinamenti sono già disponibili secondo le condizioni del punto 3.
- Concordare gli eventuali dettagli UI ancora aperti. Proteggere l'anteprima anche lato server/database e mantenere privati i risultati per i partecipanti.

### 7. Pubblicazione dei risultati — da realizzare

- Pubblicare classifica delle squadre, dettaglio dei punteggi dei membri, punteggi individuali con MVP e sezione degli abbinamenti Secret Santa.
- Concordare eventuali dettagli di pubblicazione e UI ancora aperti. Prima del comando esplicito, non esporre risultati o abbinamenti ai partecipanti; verificare permessi e coerenza dei dati pubblicati.

### 8. Correzioni dopo la pubblicazione — da realizzare

- Consentire la correzione dei dati e un nuovo calcolo, con aggiornamento dei risultati pubblicati. Definire con l'utente gli eventuali dettagli ancora aperti del flusso di ripubblicazione.
- Verificare che correzioni, ricalcolo e pubblicazione mantengano risultati coerenti e proteggano i dati della partita. L'attuale blocco di scrittura dopo il flag di pubblicazione va affrontato in questo blocco.

## Prompt pronto per il punto 4

```text
Lavora al punto 4 del piano in docs/PIANO_RISULTATI_2026.md: calcolo ufficiale dei punteggi Fanta Claus 2026.

Prima controlla lo stato dei punti precedenti e risolvi con me eventuali problemi che impediscono di proseguire. Leggi AGENTS.md, le specifiche e il codice pertinenti; usa esclusivamente i dati della partita ufficiale e preserva sorteggio, squadre, regali e storico.

Ricostruisci il regolamento e le decisioni già concordate. Chiedimi di chiarire le regole ancora aperte prima di implementare la parte che ne dipende, comprese, se pertinenti, precedenza tra categorie sovrapposte, ordine degli effetti rispetto a capitano e voti, spareggio di «Patatrac!» e disponibilità delle votazioni ufficiali. Non trasferire automaticamente formule dalle simulazioni o dal 2025.

Il calcolo deve attribuire il regalo al donatore, considerare le regole ufficiali concordate e rendere disponibili i risultati solo privatamente prima della pubblicazione. Non implementare automaticamente i punti successivi: MVP, anteprima, pubblicazione e correzioni dopo la pubblicazione restano blocchi distinti, salvo accordo diverso.

Proponi prima i controlli mirati per questo flusso critico, indicando l'impatto atteso sul consumo, e attendi il mio accordo prima di eseguirli. Preferisco il PostgreSQL Docker locale con dati fittizi; non applicare migrazioni o modificare dati sul database remoto senza una mia richiesta esplicita.

Al termine aggiorna questo piano con stato ed evidenze, segnala ciò che resta aperto e prepara un prompt dedicato al blocco successivo.
```
