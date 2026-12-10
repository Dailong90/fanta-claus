# Creazione squadra — proposta di esperienza

Stato: tutte e tre le proposte sono state rifiutate dall’utente il 9 dicembre 2026. La ricerca per nome è stata espressamente esclusa: il gruppo di 33 colleghi va presentato in ordine alfabetico. Questo documento resta soltanto come registrazione dell’approccio scartato; non costituisce una direzione da implementare. Anche la successiva esplorazione con albero e pacchi realistici è stata rifiutata. Il nuovo incarico autorizza una singola proposta interattiva locale, libera nella composizione e coerente con colori, avatar e stile illustrato esistenti.

- **Compito:** scegliere fino a sette colleghi, riconoscere la squadra composta e nominare un capitano fra i selezionati. Le squadre parziali restano ammesse; il capitano può essere scelto anche prima del settimo componente.
- **Materiale:** avatar e nomi dei partecipanti autorizzati, pacchi originali vuoto/pieno/capitano e moltiplicatore ×1,5. Card compatte con spazio proporzionato ai contenuti; stato selezionato e capitano distinguibili anche attraverso etichette, oltre al colore. Nessun dato sportivo, prezzo o statistica inventati.
- **Interazioni proposte:** aggiunta e rimozione riconoscibili; nomina del capitano con un comando esplicito, separato dalla selezione del collega. Le anteprime propongono anche la ricerca per nome. La rimozione del capitano libera la nomina. Nessun trascinamento richiesto e nessuna conferma obbligatoria di squadra completa.
- **Persistenza e riuso:** conservare autosalvataggio e conferma esplicita «Salva squadra», con successo soltanto dopo persistenza. La simulazione deve usare lo stesso componente di composizione destinato ai partecipanti. Restano separati i controlli amministrativi della persona simulata; regole, API, permessi, scadenze e punteggi non cambiano per il redesign.
- **Verifica prevista per l’implementazione:** telefono e desktop, tastiera e touch, focus e nomi accessibili, nomi lunghi, movimento ridotto; squadra vuota/parziale/completa, capitano assente/scelto/rimosso, caricamento, salvataggio, errore, conflitto e modifica bloccata. Le anteprime statiche non verificano questi comportamenti.

## Tre strutture da confrontare

| Proposta | Esperienza | Compromesso |
| --- | --- | --- |
| Due momenti, senza blocchi | Due viste riapribili: composizione e scelta del capitano fra i selezionati. Pacchi e conteggio accompagnano il percorso. | La nomina richiede un cambio di vista; l’accesso non dipende dal completamento dei sette posti. |
| La squadra davanti a tutto | I selezionati si raccolgono in sette posti nella prima fascia; qui si nomina il capitano. Il catalogo per aggiungere colleghi rimane sotto. | Il riepilogo precede il catalogo; su telefono il vassoio richiede scorrimento orizzontale. |
| Scegli e controlla insieme | Catalogo e riepilogo affiancati; la nomina vive nel riepilogo. Su telefono questo diventa una fascia compatta espandibile. | Il riepilogo occupa spazio e richiede un buon equilibrio su telefono. |

Preferenza progettuale proposta: **Scegli e controlla insieme**, perché rende simultaneamente visibili scelta, risultato e azione sul capitano. La preferenza non costituisce approvazione dell’utente.

## Anteprime e contenuti da approvare

Le tre anteprime sono in `.impeccable/mocks/decision/team-guided.html`, `team-grouped.html` e `team-workspace.html`. Sono studi statici del primo schermo, con asset incorporati; i pulsanti illustrano i comandi e non persistono modifiche. I nomi riprendono lo screenshot fornito e gli avatar provengono dal catalogo del progetto; le associazioni illustrate non certificano i profili correnti.

Testi proposti: «Crea la tua squadra», «Scegli i colleghi», «La tua squadra», «Cerca un collega», «Aggiungi», «In squadra», «Rimuovi», «Scegli capitano», «Capitano ×1,5». L’alternativa guidata propone «Crea la squadra» e «Scegli il capitano» come due passaggi. Contenuti e formulazioni definitive dipendono dalla scelta e dalla conferma del brief.

## Evidenze e decisioni aperte

Controllate le tre anteprime con Microsoft Edge tramite Playwright a 320, 390 e 1440 px: nessun allargamento della pagina oltre il viewport e nessuna immagine non caricata. Rese desktop e mobile ispezionate visivamente. Sono verifiche delle anteprime, non test del flusso applicativo.

Restano da confermare struttura, ricerca per nome e testi della proposta. Dopo la scelta va presentato il brief definitivo per conferma, come previsto da `shape`; la successiva implementazione richiede un ambito concordato. Nessuna decisione sull’apertura ufficiale del Fanta o su altre pagine è inclusa.
