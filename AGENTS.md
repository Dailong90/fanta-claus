# Fanta Claus — istruzioni per Codex

## Prima regola permanente — ambito e consumo, 10 dicembre 2026

**Fare esclusivamente le modifiche richieste e consumare soltanto i token necessari per quel lavoro.**

- Commisurare letture, ragionamento, strumenti, verifiche e documentazione all’intervento richiesto. Non ampliare autonomamente il lavoro.
- Riutilizzare informazioni e verifiche ancora valide. Evitare ricerche generiche, cataloghi completi, output estesi e richieste ripetute quando bastano pochi dati pertinenti.
- Applicare approfondimenti o un livello aggiuntivo di attenzione soltanto quando l’utente lo richiede. Non trasformare piccoli interventi in audit o revisioni generali.
- Questa regola ha precedenza sulle indicazioni generiche di completezza e collaudo del progetto. Il ragionamento scelto dall’utente resta Alto; l’efficienza va ottenuta contenendo il lavoro effettivamente svolto.

## Verifiche, commit e push — autorizzazione permanente, 10 dicembre 2026

- Una richiesta di sola verifica non autorizza commit, push o rilascio.
- Per piccole modifiche richieste e a basso rischio, incluse quelle visive, completare soltanto l’intervento e creare commit/push direttamente sul branch di lavoro concordato. Questa è l’autorizzazione esplicita permanente dell’utente per tali commit/push.
- Per modifiche strutturali, impattanti o con concreto rischio di regressione, dopo l’implementazione proporre i controlli necessari con motivazione e ambito. Concordarli con l’utente prima di eseguirli; effettuare commit/push dopo i controlli concordati e comunicare eventuali verifiche rifiutate o non disponibili.
- Prima di verifiche aggiuntive indicare l’impatto atteso sul consumo nelle finestre di cinque ore e settimanale. Usare stime qualitative motivate quando non sono disponibili misure attendibili; non inventare percentuali, conteggi o garanzie di risparmio.
- Conservare in Git tutti i file necessari a riprodurre lo stato applicativo pubblicato, escludendo segreti, credenziali e artefatti locali. Preferire il rilascio automatico dell’integrazione GitHub/Vercel sul branch corretto, senza duplicarlo con un deploy manuale.
- Merge, cambi di branch di produzione, deploy manuali e operazioni remote su database richiedono una richiesta esplicita. Un push non autorizza migrazioni o modifiche ai dati della partita.

## Decisione permanente — efficienza e verifiche, 10 dicembre 2026

Richiesta esplicita dell’utente, valida anche nelle prossime sessioni: ridurre il consumo evitabile e controllare soltanto ciò che serve. Questa decisione aggiorna le precedenti indicazioni generiche di collaudo; non sono un obbligo di ricontrollare l’intero progetto a ogni modifica.

- Limitare letture, modifiche e verifiche al flusso interessato. Riutilizzare informazioni ed evidenze ancora valide; rileggere soltanto ciò che è cambiato o manca davvero.
- Scegliere i controlli in base al rischio concreto del cambiamento. Un ritocco visivo non giustifica suite complete, controlli DB o permessi non modificati, né nuova infrastruttura di test.
- Non ripetere controlli già superati salvo nuove modifiche pertinenti, errori o problemi concreti. Raggruppare le modifiche coerenti prima della verifica finale, evitando cicli di build/test/deploy superflui.
- La verifica visiva online e l’accettazione estetica spettano all’utente. Dopo un rilascio autorizzato, fornire il link, indicare cosa provare e chiedere il suo riscontro. Non aprire autonomamente il sito online per screenshot o collaudi browser; farlo soltanto su sua richiesta esplicita. Restano a carico dell’agente i controlli tecnici essenziali e mirati.
- Usare ricerche puntuali e output brevi. Non scaricare cataloghi completi, rileggere documenti interi o ampliare la documentazione quando bastano pochi dati pertinenti.
- Non ampliare il lavoro per rilievi automatici preesistenti o di attribuzione incerta, soprattutto su prototipi storici. Segnalare brevemente ciò che resta fuori ambito.
- Non chiedere all’utente di ripetere queste preferenze. Non affermare di aver impostato limiti di quota o rimborsi che l’agente non può controllare.

## Scopo e fonti

Web app del gioco natalizio Fanta Claus, utilizzata nel 2025 e da preparare per il 2026. Lo stack rilevato è Next.js App Router, React, TypeScript, Material UI e Supabase. Non presumere che versioni, schema remoto o configurazione di deployment coincidano con una sessione precedente.

- [Specifiche funzionali](docs/PROJECT_SPEC.md): comportamento 2025, requisiti 2026 e decisioni aperte.
- [Architettura](docs/ARCHITECTURE.md): struttura e flussi effettivamente rilevati.
- [Audit](docs/AUDIT_REPORT.md): problemi, evidenze, verifiche e limiti dell'analisi.
- [Roadmap](docs/ROADMAP.md): blocchi di lavoro, dipendenze e criteri di completamento.
- [Piano risultati 2026](docs/PIANO_RISULTATI_2026.md): stato e prossimo blocco del percorso regali, punteggi, MVP e pubblicazione.

Per il percorso del piano risultati, dopo ogni blocco concluso aggiornare la lista in base alle evidenze e preparare all'utente un prompt dedicato al blocco successivo. Eventuali problemi dei blocchi precedenti hanno priorità; non segnarli come risolti senza verifica. Rispettare le autorizzazioni e i limiti di questa guida.

Il codice corrente è autorevole per il comportamento implementato. I documenti descrivono requisiti, decisioni e stato: non sostituiscono la lettura dei file reali. Le proposte 2026 non sono funzionalità già disponibili.

## Regole permanenti

1. Prima di modificare codice esistente, leggere i file reali aggiornati e ricostruire il flusso coinvolto, inclusi chiamanti, API e dati.
2. Non introdurre modifiche speculative; segnalare i requisiti mancanti prima di implementare il comportamento che ne dipende.
3. Non eseguire refactor gratuiti: motivare ogni intervento con un problema tecnico concreto.
4. Preservare le funzionalità già operative e rendere esplicite le variazioni intenzionali del comportamento.
5. Trattare autenticazione, dati, votazioni, punteggi e sorteggio come flussi critici.
6. Richiedere ed eseguire test mirati per ogni intervento sui flussi critici. Senza evidenze adeguate, riportare il lavoro come non verificato.
7. Non introdurre dipendenze senza una motivazione tecnica; discutere impatto, compatibilità e alternative già disponibili.
8. Non inserire segreti nel codice, nei log, nei test o nella documentazione; documentare soltanto i nomi delle variabili.
9. Aggiornare i documenti pertinenti quando cambiano requisiti, architettura o funzionalità.
10. Per commit/push applicare l’autorizzazione permanente e i limiti della sezione «Verifiche, commit e push». Merge e deployment manuali richiedono una richiesta esplicita.
11. Procedere per blocchi piccoli, verificabili e indipendenti, entro l'ambito concordato.
12. Non dichiarare una funzionalità completata senza verifiche adeguate; distinguere implementato da verificato.
13. Evitare output inutilmente verbosi e diff integrali nei report.
14. Segnalare errori, rischi o scelte architetturali non ottimali, anche se derivano da implementazioni precedenti.

## Decisioni permanenti UX/UI — 2 dicembre 2026

Queste decisioni esplicite dell'utente valgono per ogni nuova pagina e revisione dell'interfaccia, incluse le pagine amministrative. Consultarle prima di lavorare sulla UI; non richiedere all'utente di ripeterle.

- Prima di progettare una pagina o introdurre nuovi contenuti visibili, chiedere cosa l'utente vuole mostrare, quali azioni rendere disponibili e quali informazioni escludere. Riutilizzare le decisioni già concordate senza chiedere nuovamente conferma; chiarire solo gli aspetti ancora aperti.
- Non aggiungere autonomamente testi esplicativi, istruzioni ridondanti, disclaimer, note tecniche, avvisi sullo sviluppo o elenchi di funzionalità future, soprattutto nelle pagine degli utenti normali. Concordare prima i nuovi testi visibili.
- Rendere comprensibili percorsi e azioni tramite gerarchia visiva, disposizione, componenti, etichette concise e stati chiari. Quando un controllo richiede una spiegazione aggiuntiva per essere capito, rivedere prima la UX.
- Tenere architettura, permessi interni, limiti implementativi, stato del collaudo e roadmap nella documentazione. Mostrare nel prodotto soltanto informazioni concordate utili a una decisione o a un'azione dell'utente; applicare lo stesso criterio all'admin.
- Conservare etichette accessibili e feedback essenziali di errore, caricamento e successo, con formulazioni brevi concordate; non sostituire i testi visibili con sole icone incomprensibili o tooltip indispensabili.
- Per realizzare o riprogettare una pagina, scegliere e usare la migliore skill UX/UI disponibile e pertinente allo stack e al risultato richiesto, leggendo le relative istruzioni. Se manca una skill adeguata, dichiararlo prima di procedere; non inventare disponibilità o applicare skill solo per nome.
- Verificare gerarchia, coerenza con il design esistente, mobile, tastiera, accessibilità e stati dell'interazione. Non considerare conclusa una pagina soltanto perché compila.
- Una richiesta di implementazione tecnica non autorizza nuovi contenuti, note o flussi visibili non concordati. Una volta definiti contenuti e obiettivi, risolvere autonomamente i dettagli esecutivi coerenti con tali decisioni.

## Workflow di una sessione

1. Leggere questo file e controllare branch, stato Git e modifiche locali. Preservare il lavoro esistente.
2. Consultare specifiche, architettura, problemi di audit e blocco di roadmap pertinenti.
3. Consultare i file effettivamente coinvolti e ricostruire soltanto la parte pertinente del percorso UI → API → database. Riutilizzare letture ancora valide e verificare le assunzioni interessate dalla modifica.
4. Valutare impatto, permessi, dati storici, concorrenza, regressioni e verifiche necessarie.
5. Implementare esclusivamente il blocco concordato. Se la sessione è di analisi, modificare soltanto la documentazione autorizzata.
6. Eseguire i controlli disponibili e i test mirati; registrare anche errori e controlli non eseguibili.
7. Aggiornare i soli documenti interessati e lo stato della roadmap sulla base delle evidenze.
8. Fornire il report compatto descritto sotto.

## Convenzioni e organizzazione

- Usare TypeScript rigoroso, tipi espliciti per contratti e dominio, `unknown` con validazione per dati esterni. Un cast TypeScript non valida un payload.
- Seguire le convenzioni del file esistente: alias `@/`, componenti React in PascalCase, route App Router in `src/app`, elementi condivisi in `src/components`, integrazioni in `src/lib`, tema in `src/theme`.
- Mantenere vicino alla route i componenti usati soltanto da quella pagina. Estrarre componenti e servizi quando riducono duplicazioni reali o isolano logica critica; non creare livelli vuoti preventivi.
- Separare UI, accesso ai dati e regole di business nei blocchi che lo richiedono. Non propagare query privilegiate nei componenti client.
- Riutilizzare MUI e i token esistenti quando appropriato. Loading, errori e stati vuoti devono essere distinguibili; il successo deve seguire una conferma di persistenza.
- Curare nomi accessibili, tastiera, mobile e preferenze di movimento ridotto. Le animazioni non devono determinare salvataggi, punteggi o autorizzazioni.
- Non inventare le regole squadre 2026, le restrizioni del Secret Santa o i poteri amministrativi ancora da concordare.

## Sicurezza

- Ricavare l'identità da una sessione verificata sul server. `localStorage`, parametri, body e header con ID utente non costituiscono prova dell'identità.
- Verificare ruolo e titolarità in ogni operazione protetta; proteggere gli endpoint anche quando la UI li nasconde.
- Validare lato server tipi, valori ammessi, appartenenza all'edizione, scadenze e invarianti; applicare i vincoli anche nel database dove necessario.
- Tenere la service role Supabase esclusivamente sul server e usarla con privilegi minimi e controlli espliciti. La chiave pubblica non sostituisce le policy RLS.
- Non dichiarare sicuro un accesso diretto Supabase senza aver verificato grant e policy reali con utenti distinti e richieste anonime.
- Per Secret Santa restituire al partecipante soltanto il proprio destinatario: nessuna mappa completa nel browser, nei payload nascosti, nelle cache condivise o nei log.
- Non provare endpoint distruttivi contro servizi reali durante audit o verifiche locali.

## Dipendenze e verifiche

Il repository usa npm e `package-lock.json`. Non cambiare package manager o rigenerare il lockfile incidentalmente. Installazioni e aggiornamenti richiedono un ambito autorizzato; un audit non autorizza `npm audit fix`.

Dopo modifiche applicative, con dipendenze già disponibili, scegliere fra i controlli seguenti soltanto quelli necessari al cambiamento. Questa è una lista di strumenti disponibili, non una sequenza obbligatoria da rieseguire integralmente per ogni richiesta. Per sole istruzioni/documentazione non eseguire test applicativi o build.

- `npm run lint` senza correzioni automatiche non concordate.
- `node node_modules/typescript/bin/tsc --noEmit --incremental false` per il controllo TypeScript.
- Test automatici pertinenti, quando presenti; al 19 novembre 2026 non esiste uno script `test`.
- `npm run build` in un ambiente isolato con configurazione idonea, verificando prima possibili accessi remoti durante la build.
- Per dipendenze: `npm audit --package-lock-only --ignore-scripts`, senza fix automatici; separare gravità del pacchetto e raggiungibilità nell'app.
- `git diff --check` e controllo finale dei file modificati.

Per modifiche alla logica o alle protezioni di flussi critici, verificare gli invarianti e i permessi effettivamente interessati. Se pertinenti: anonimo, utente A, utente B e amministratore; payload manipolati; confini temporali; retry, errori e concorrenza. Per modifiche ai punteggi usare esempi indipendenti dalla formula, includendo i casi interessati di malus, capitano ed ex aequo. Per modifiche ai sorteggi verificare unicità, assenza di autoassegnazioni, atomicità e riservatezza. Non rieseguire queste verifiche per soli ritocchi di presentazione che non toccano tali comportamenti.

Se mancano dipendenze, credenziali di test o strumenti, dichiararlo: non installare implicitamente tramite `npx` e non confondere un comando non avviato con un errore del sorgente.

## Database e migrazioni

- Non presumere l'esistenza di PK, FK, indici, trigger, transazioni, vincoli o RLS non documentati da DDL reale.
- Prima di progettare una migrazione acquisire uno schema sanificato e una verifica di grant/policy. Versionare le migrazioni quando la loro implementazione è autorizzata.
- Preparare validazioni, piano di rollback/recupero e prove su database isolato. Non applicare migrazioni remote o modificare dati di produzione senza esplicita autorizzazione.
- Proteggere storico e separazione delle edizioni; non riutilizzare reset globali per inaugurare un nuovo anno.
- Eseguire operazioni composte critiche in una transazione e coprire retry e concorrenza; una sequenza di chiamate Supabase non è una transazione.

## Git e report finale

Non annullare, sovrascrivere o includere incidentalmente modifiche dell'utente. Non cambiare branch, creare commit o aggiornare riferimenti remoti senza necessità e autorizzazione. Per lavori implementativi futuri usare un branch dedicato concordato; nessun formato di commit è imposto dal repository attuale.

Report finale in italiano, compatto: esito e ambito; file modificati; verifiche con esito; rischi/limiti e decisioni aperte; branch e stato Git; prossimo blocco consigliato. Segnalare chiaramente operazioni non eseguite e motivi. Non riportare segreti o diff completi.
