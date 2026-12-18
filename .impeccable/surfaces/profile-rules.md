---
version: 1
slug: "profile-rules"
primary_target: "src/app/profilo/regole/page.tsx"
related_targets:
  - "src/app/profilo/ProfileTeamHeader.tsx"
---

# Regole nel profilo

Pubblicazione richiesta il 18 dicembre: la stessa lista dettagliata di regali e votazioni è accessibile a tutti, anche senza login; la home annuncia «Le categorie sono disponibili!» e collega «Scopri le categorie» alle regole. Resta invariato il disegno approvato dell'anteprima.

Anteprima del 18 dicembre: nella sezione Votazioni aggiungere per il solo admin personale i nomi e i punti configurati nell'admin ufficiale, con la stessa struttura leggibile dei regali. Nessuna pubblicazione delle categorie di voto agli altri utenti.

Anteprima richiesta il 18 dicembre: soltanto l'admin personale vede, al posto dei titoli mescolati, una lista con descrizioni e punti, divisa nell'ordine bonus, malus e speciali. Agli altri utenti resta la versione precedente; pubblicazione generale da concordare dopo il riscontro.

Target: `src/app/profilo/regole/page.tsx`; collegamento nella hero `ProfileTeamHeader`.
Modalità: Read. Contenuti richiesti il 10 dicembre 2026: composizione squadra, categorie dei regali e punti; accesso limitato al collaudo admin esistente. Categorie e premi dalla stessa prova personale, senza cataloghi fittizi o nuove regole.

Aggiornamento richiesto il 14 dicembre: categorie, malus e speciali dal file `FANTA_CLAUS_2026_REGOLE_PUNTEGGIO.md` dell’utente, versionati in `rulebook.ts`; i premi delle votazioni restano quelli della prova personale. Budget 20 €, una categoria per regalo, malus cumulabili. Nuove scorciatoie Malus e Speciali, tabelle con nome/descrizione/punti e speciali con condizioni ed effetto. Stesso mondo visivo e accesso admin personale. Solo consultazione: nessun cambiamento del motore o apertura pubblica.

## Direction contract

Revisione successiva del 14 dicembre: sostituire le tabelle con i soli titoli, verdi per bonus, rossi per malus e arancio dorato per speciali. Composizione di parole compatta, con dimensioni e inclinazioni variate: due per riga su telefono, quattro su desktop. Nessuna card, legenda o immagine di sfondo (proposte rifiutate). Piccoli ornamenti lineari fra le parole: campanelle, palline, bastoncini; non riusare neve/scintille della hero squadra. Nascondere valori, descrizioni e budget; conservare regole squadra e capitano ×1,5. Cambi nome approvati: Non dà segni di vita, Patatrac!; Ce l’ho già! resta. Ordine di calcolo rimandato. Queste scelte superano i precedenti riferimenti alle tabelle.

THESIS: un regolamento consultabile per squadra, regali e punteggi, con tabella facilmente confrontabile.
OWN-WORLD: ereditare Nunito locale, rosso #b91c1c, verde #166534, oro #facc15 e carta #fff7f7. Regole a sinistra e con lo stesso gradiente della busta; hero con illustrazione originale basata sui sette avatar già scelti.
STORY: apro Regole accanto a Crea/Modifica squadra, leggo le regole e torno al profilo; scorciatoie interne alle sezioni.
FIRST VIEWPORT: nuova direzione autorizzata esplicitamente «fai tu, basta che sia bello e esplicativo… Stupiscimi». Sostituire le card decorative con una sola illustrazione originale: sette colleghi preparano insieme un regalo verde/oro, capitano con stella C. Riutilizzati come riferimenti i sette avatar già scelti, senza ripetere formazione o pacchi del profilo. Chiarimento finale: immagine sempre a fianco del titolo, anche su mobile; nessun nome o dicitura «Una possibile squadra». Il contenuto delle regole resta invariato. Provenienza e prompt in `.impeccable/rules-team-art.json`.

Apertura: Link Regole con prefetch completo e loading di route neutro; guardia admin e caricamento dati esistenti conservati. Latenza reale online da riscontrare dall’utente, senza browser online autonomo.

Testi snelliti su richiesta: rimossi introduzione ai punti della squadra, conferma, nota bonus/malus e riepilogo totale. Spiegazione più chiara di categorie e votazioni; ex aequo evidenziato dopo i premi. In fondo solo «Torna al profilo», con lo stesso bottone verde di Regole.
FORM: estensione del mondo esistente con struttura di lettura e tabella; nessun nuovo sistema visivo. Scelta diretta per contenere il lavoro come richiesto; nessun torneo di proposte.
FINISH: controlli locali mirati e revisione del codice; accettazione visiva online affidata all’utente secondo AGENTS.md. Nessun nuovo asset o documento di design globale.
