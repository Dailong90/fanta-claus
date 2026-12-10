---
name: "Fanta Claus — prototipo squadra"
description: "Sistema osservato del prototipo locale album vivo; direzione approvata, integrazione non autorizzata."
colors:
  red: "#b91c1c"
  green: "#166534"
  green-deep: "#104c2b"
  gold: "#facc15"
  paper: "#fff7f7"
  ink: "#24382e"
  muted: "#617064"
typography:
  headline:
    fontFamily: "Nunito, system-ui, sans-serif"
    fontSize: "23px"
    fontWeight: 1000
    lineHeight: 1.2
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Nunito, system-ui, sans-serif"
    fontSize: "22px"
    fontWeight: 1000
    lineHeight: 1.15
    letterSpacing: "-0.025em"
  body:
    fontFamily: "Nunito, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: "normal"
  name:
    fontFamily: "Nunito, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 700
    lineHeight: 1.18
  label:
    fontFamily: "Nunito, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 800
    lineHeight: 1.4
rounded:
  control: "12px"
  action: "999px"
  portrait: "54% 54% 20px 20px"
  circle: "50%"
spacing:
  xs: "5px"
  sm: "10px"
  md: "12px"
  content: "18px"
  section: "26px"
  desktop: "32px"
components:
  button-captain:
    backgroundColor: "{colors.gold}"
    textColor: "#111827"
    rounded: "{rounded.action}"
    padding: "12px 24px"
  button-captain-disabled:
    backgroundColor: "#d1d5db"
    textColor: "#4b5563"
    rounded: "{rounded.action}"
    padding: "12px 24px"
  person:
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0 0 5px"
  marker-selected:
    backgroundColor: "{colors.green}"
    textColor: "{colors.paper}"
    rounded: "{rounded.circle}"
    size: "29px"
  marker-captain:
    backgroundColor: "{colors.gold}"
    textColor: "#6b391c"
    rounded: "{rounded.circle}"
    size: "29px"
  feedback:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.control}"
    padding: "11px 18px"
---

# Design System: Fanta Claus — prototipo squadra

## Overview

**Creative North Star: "Album vivo"**

Avatar originali come figurine riconoscibili, formazione sul rosso, catalogo sulla carta rosata, comandi sul verde e oro per il capitano. La direzione è stata approvata dall’utente; questi ritocchi preservano la stessa identità.

Il sistema riguarda soltanto `design-prototypes/squadra/`. Contenuti, decisioni, confini della persistenza locale e successivo riuso della formazione nel profilo sono documentati in `README.md` e `../../docs/design/SQUADRA_ALBUM_BRIEF.md`. La deviazione storica del concept-seed resta dichiarata nel brief.

**Key Characteristics:**

- Avatar PNG originali, senza immagini realistiche.
- Nunito rotondo e pesi marcati per azioni e nomi.
- Selezione leggibile con nome, etichetta, contrassegno e colore.
- Formazione e comandi persistenti durante lo scorrimento.

## Colors

### Primary

- **Rosso natalizio** (`red`): testata della formazione.

### Secondary

- **Verde abete** (`green`): membri scelti, focus e conferma.
- **Verde profondo** (`green-deep`): fascia inferiore.

### Tertiary

- **Oro capitano** (`gold`): ritratto e C del capitano, inizio della sfumatura del comando principale, destinazione del trascinamento.

### Neutral

- **Carta rosata** (`paper`): catalogo e testo chiaro sui verdi.
- **Inchiostro verde** (`ink`): testo principale e feedback.
- **Verde grigio** (`muted`): stati secondari.

**The Stato leggibile Rule.** Colore e immagine accompagnano nome, etichetta e semantica; non sostituiscono lo stato del controllo.

Le rampe del sidecar sono anteprime sintetiche, non token nuovi.

## Typography

Nunito variabile locale, da 200 a 1000, con fallback `system-ui, sans-serif` e licenza OFL. Titoli e cognomi usano peso 1000. I nomi lunghi vanno a capo nel catalogo; le targhette compatte della formazione possono usare ellissi.

- Titolo catalogo: 23 px, 21 px sotto 360 px, 27 px da 520 px; interlinea 1,2 e tracking −0,025 em.
- Titolo della formazione completa: 22 px, interlinea 1,2.
- Nome: 14 px / 700; cognome 15 px / 1000, poi 16 px sotto 360 px e 17 px da 520 px.
- Stato: 12 px / 800. Contatore e countdown usano cifre tabulari.

## Layout

Mobile first, formazione rossa sopra il catalogo. La testata è sticky a tutte le larghezze e la fascia verde è fissa al fondo con safe area. Un ResizeObserver misura la testata e mantiene lo spazio di scorrimento per titoli e focus. In landscape con altezza fino a 560 px la testata scorre, per lasciare visibili le azioni.

- Sotto 360 px: catalogo a due colonne, margini 16 px e intervallo 20 px.
- Da 360 px: tre colonne, margini 18 px e intervallo 13 px.
- Da 520 px: quattro colonne, margini 32 px e intervallo 24 px.
- Da 900 px: sei colonne, contenitore massimo 1240 px e intervallo 32 px. Il riepilogo usa quattro colonne, massimo 1000 px.

La formazione misura 202 px, poi 210 px da 900 px. Con almeno quattro membri, oppure tre senza capitano, passa a due file distinte di tre e quattro figurine. «La tua squadra» appare soltanto con sette membri e capitano. Il countdown occupa la destra della testata; il counter compare soltanto nella fascia verde. Nessuna didascalia duplicata o ricerca.

## Elevation & Depth

La profondità viene dalla sovrapposizione delle figurine, dalle sagome arcuate e da ombre diffuse. Il catalogo è piatto.

- Figurina nella formazione: `drop-shadow(0 10px 8px #6b091d35)`.
- Fascia comandi: `box-shadow: 0 -8px 26px #173a2120`.
- Comando principale: `0 10px 25px rgba(0,0,0,.25)`, hover `0 12px 30px rgba(0,0,0,.3)`, pressione `0 5px 14px rgba(0,0,0,.25)`. Stato disabilitato senza ombra.
- Feedback: `0 7px 20px #173a2125`.

## Shapes

Comando principale a pillola con raggio 999 px, come il tema Fanta Claus. Altri controlli e feedback con raggio 12 px. Figurine con sagoma arcuata, senza contenitori rettangolari vuoti. Contrassegni circolari. Icone geometriche SVG coerenti per aggiunta, spunta, freccia, fiocco e scintilla; C come contrassegno testuale del capitano.

## Components

### Figurina selezionabile

Pulsante unico con avatar, nome, cognome e stato. Fondi pastello alternati; verde e spunta per i membri, oro e C per il capitano. Nome accessibile e `aria-pressed` comunicano azione e stato. Al limite di sette, i non selezionati sono disabilitati; rimuovere resta possibile. Hover solleva il ritratto, pressione lo riduce, focus mantiene un contorno visibile. Nel riepilogo le stesse figurine diventano articoli non interattivi, con capitano etichettato.

### Formazione

Rappresentazione decorativa (`aria-hidden`) delle scelte, con tutti i volti visibili e capitano centrale più grande. I posti liberi hanno contorno tratteggiato. Nessuna didascalia del moltiplicatore o del capitano: colore e C lo distinguono. La semantica resta nel catalogo e nel riepilogo.

### Comandi persistenti

La fascia verde contiene il counter e un solo pulsante con testo centrato, senza icone o comando separato del capitano. Il pulsante usa `linear-gradient(90deg,#facc15,#f97316)`, testo #111827, pillola 999 px e ombra del tema esistente. Hover: `linear-gradient(90deg,#fde047,#fb923c)`. Disabilitato: fondo #d1d5db, testo #4b5563, senza sfumatura o ombra.

Nel catalogo «Scegli capitano» diventa «Modifica capitano» quando la nomina è già presente; il pulsante resta disabilitato fino a sette membri. Nella nomina «Conferma squadra» resta disabilitato finché manca un capitano valido; la selezione resta aperta per cambiare nomina. La freccia indietro è a sinistra del titolo «Scegli il capitano.» ed Escape svolge la stessa azione. Confermare apre direttamente lo stato riuscito. «Modifica squadra» riapre il catalogo modificabile, con lo stesso flusso sette → capitano → conferma; a squadra piena occorre liberare un posto per sostituire un collega.

### Countdown

Etichetta compatta e numeri oro, distinti in giorni, ore e minuti. La grafica mostra trattini fino al collegamento della scadenza reale; nessuna data è inventata.

### Feedback e movimento

`role="status"` annuncia aggiunta, rimozione, nomina, conferma o errore con testo breve. I cambi di passaggio cancellano il feedback precedente. La conferma è mostrata soltanto dopo la scrittura locale riuscita; questo non certifica salvataggi server.

Il volo dura 500 ms e termina nella formazione visibile anche dal fondo dell’elenco. Ricomposizione e hover usano `cubic-bezier(.16,1,.3,1)`. Con movimento ridotto volo, transizioni e animazioni sono eliminati. Trascinamento mouse e pressione prolungata touch sono alternative facoltative al tocco e alla tastiera.

## Do's and Don'ts

### Do:

- Conservare avatar illustrati originali e palette di Fanta Claus.
- Verificare tutti i nomi, i sette volti e i comandi a 320 px.
- Mantenere equivalenti tocco, tastiera e movimento ridotto.
- Trattare questo sistema come descrizione del prototipo locale approvato.

### Don't:

- Introdurre immagini realistiche o un’altra direzione durante i ritocchi.
- Nascondere azioni dietro trascinamento o solo colore.
- Descrivere persistenza locale o animazioni come salvataggi server.
- Trasformare la conferma in un blocco definitivo delle modifiche.
