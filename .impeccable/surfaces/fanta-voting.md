# Votazioni nella prova privata

Modalità Operate. Solo account admin personale già autorizzato; nessuna apertura ufficiale.

11 dicembre 2026: card «Votazioni da fare» e hero riviste su richiesta dell'utente usando sagome, fondi, ritratti e sigilli dell'album squadra. Un unico componente VotingAward presenta i premi nel profilo e le scelte nella hero; carta rossa, Nunito, premio attivo in oro, conferma visiva verde e nomi completi. La card è interamente cliccabile e mantiene visibilità e destinazione precedenti. Hero affiancata su desktop e raccolta su mobile. Contenuti e logica di voto invariati. Verifiche locali a 320/1440 px su stati vuoti/compilati, nomi lunghi, tastiera e assenza di overflow/errori client; 22 test mirati, TypeScript e lint superati. Riscontro estetico online affidato all'utente.

## Direction contract
THESIS: una scheda con tre scelte locali e una conferma definitiva, senza autosalvataggio dei voti del partecipante.
OWN-WORLD: Nunito e avatar esistenti, testata rossa, carta rosa chiaro, selezione verde e sigillo oro; stessi controlli accessibili dell'app.
STORY: scelgo un collega per ciascun premio, rivedo tutti i nomi, confermo una volta; vedo la ricevuta soltanto dopo la risposta del server.
FIRST VIEWPORT: ritorno al profilo, titolo e scadenza, tre premi navigabili con avatar e nome/cognome della scelta; catalogo con lo stesso componente AlbumMemberCard e lo stesso contenitore/griglia di TeamAlbum, quindi identiche sagoma, dimensioni e proporzioni. Riepilogo prima dell'azione definitiva.
FORM: estensione della prova personale, struttura scelta direttamente su delega dell'utente; nessuna nuova identità visiva. seed: none (narrow extension).
FINISH: test mirati approvati su apertura manuale, scadenza, atomicità e immutabilità; controllo locale mobile/desktop. Accettazione estetica online affidata all'utente.

Regali: una o più categorie al donatore; bonus massimo + malus minimo + correzione manuale. Punteggio accanto al selettore del donatore. Lo sblocco admin attesta la consegna di tutti i regali; non richiede tutte le registrazioni.
