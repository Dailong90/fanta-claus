# Fanta Claus — album vivo della squadra

Prototipo interattivo locale, mobile first, separato dall’app Next.js. Non accede ad account, API o database durante l’utilizzo.

La versione applicativa approvata è ora in `src/components/team-album/`, collegata alle sole simulazioni Fanta. Questa cartella conserva la dimostrazione statica; verifiche e rilascio applicativo sono descritti in `docs/AUDIT_REPORT.md`.

La revisione successiva apre l’esperienza da `/profilo/squadra` per il solo admin autorizzato, usando la squadra nella prova Fanta. Il pannello amministrativo mantiene la selezione rapida per collaudare i punti; la pagina completa è senza navbar/card esterna, a bordo schermo.

## Apertura

Con le dipendenze già presenti, eseguire `node scripts/serve-squad-prototype.mjs`.

- `http://127.0.0.1:4178/`: anteprima interattiva a 390 px sul desktop, a tutta finestra sul telefono.
- `http://127.0.0.1:4178/index.html`: interfaccia alla larghezza della finestra.

Il server loopback serve soltanto HTML, CSS, JS, immagini e font di questa cartella. Non serve documentazione o file esterni.

## Esperienza aggiornata

La formazione rossa resta sticky durante lo scorrimento. Il catalogo presenta tutti i 33 colleghi in ordine alfabetico; il counter compare soltanto nella fascia verde. Il titolo iniziale è «Scegli 7 colleghi.».

Nella selezione il solo comando della barra è «Scegli capitano», oppure «Modifica capitano» se la nomina esiste già: grigio e disabilitato da zero a sei membri, attivo a sette. Il pulsante contiene soltanto testo, senza C cerchiata né freccia. Riprende il pulsante principale di Fanta Claus in `src/theme/fantaPalette.ts` e `src/theme/theme.ts`: sfumatura giallo-arancio, raggio 999 px e ombra morbida. Lo stato disabilitato ha fondo grigio senza sfumatura o ombra.

«Scegli capitano» e «Modifica capitano» aprono soltanto i sette componenti. La freccia indietro è a sinistra di «Scegli il capitano.» e torna al catalogo. Il comando inferiore mostra sempre «Conferma squadra»: grigio finché non è stato scelto un capitano, giallo quando la nomina è valida. Toccare altri membri sposta oro e C senza rimuovere colleghi. La conferma salva direttamente, senza Continua o riepilogo intermedio.

Dallo stato confermato «Modifica squadra» riapre il catalogo modificabile. Per sostituire un membro bisogna prima liberare un posto. A 7/7 si ripete lo stesso flusso: scelta del capitano e conferma. Se il capitano precedente rimane fra i membri, la nomina resta valida e può essere cambiata; rimuoverlo elimina la nomina. Nessun comando separato C/Capitano compare nella barra.

Tocco, tastiera e trascinamento facoltativo restano disponibili. Il volo collega catalogo e formazione; il movimento ridotto lo elimina. Escape dalla nomina torna ai colleghi e ripristina il focus. La grafica del countdown resta predisposta, con trattini fino al collegamento della scadenza reale. La conferma non blocca definitivamente le modifiche.

## Dati e persistenza

`roster.js` contiene tutti i 33 partecipanti della partita consultata in sola lettura il 9 dicembre 2026: soltanto nome, cognome, identificatore locale e nome file dell’avatar realmente associato. Fonte: join `fc_private.profiles` / `fc_private.fanta_participants`; nessun ID account, email o segreto è incluso. Anche i nomi insoliti sono conservati come registrati. I nomi sono escapati prima del rendering; ID e file avatar sono limitati a un formato ammesso.

Al primo accesso la formazione dimostrativa contiene Diana, Mario e Veronica, senza un capitano preassegnato. Le scelte già presenti nel browser vengono conservate. Modifiche e conferma sono conservate esclusivamente nel localStorage di questo browser, chiave `fanta-claus:album-prototype:v3`. Stato non valido viene ignorato. Un errore di scrittura impedisce di mostrare una conferma riuscita. Cancellare questa chiave ripristina la dimostrazione iniziale.

Questa persistenza locale non aggiorna squadre reali o simulate. Il futuro adattamento deve riusare API, autosalvataggio, conferma effettiva, errori, conflitti, scadenze, proprietà e permessi dell’app, mantenendo le squadre parziali ammesse dalle regole.

## Direzione e riuso

La direzione «album vivo» è stata approvata dall’utente il 9 dicembre 2026; questi ritocchi seguono la sua lista puntuale. Il successivo riuso della formazione completa come hero del profilo è una decisione registrata, non implementata qui. Nessuna integrazione nell’app, pubblicazione o modifica del profilo è stata eseguita.

Avatar: copie dei PNG originali in `public/assets/avatars/`, senza modifica dei pixel, con origine nei metadati. Nunito locale da Google Fonts tramite Impeccable, licenza OFL in `assets/fonts/OFL.txt`. Icone SVG geometriche coerenti; nessuna immagine realistica.

## Verifiche

68 verifiche browser superate, senza errori JavaScript. Script, risultati e schermate correnti: `.impeccable/review/squadra-gated-flow/`. Coprono soglie 0/6/7, conferma disabilitata senza capitano, stile del tema, pulsante senza icone, ritorno accanto al titolo, cambio capitano ripetibile, conferma diretta con retry, riapertura modificabile, sostituzione di membri e capitano, persistenza locale, dati invalidi, tastiera, trascinamento mouse/touch, movimento ridotto, formazione sticky, asset e overflow a 320, 390, 768, 1440 e 1654 px. I risultati precedenti restano nelle cartelle `squadra/` e `squadra-refinements/` come evidenze storiche.

Il browser integrato di Impeccable aveva fallito la connessione; acquisizioni e interazioni sono eseguite con Edge/Playwright. Controlli sintattici Node, ESLint mirato e `git diff --check` superati. Non è stato eseguito il build Next.js per questi ritocchi: codice applicativo e dipendenze non sono stati modificati.

La revisione iniziale aveva risolto due difetti visivi. La deviazione storica del concept-seed non eseguito resta documentata nel brief; l’utente ha successivamente approvato la direzione visibile. Questo intervento rifinisce quella direzione.
