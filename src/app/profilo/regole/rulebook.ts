// Regolamento 2026 per la consultazione admin. Non modifica il motore dei punteggi.
// Fonte: FANTA_CLAUS_2026_REGOLE_PUNTEGGIO.md, 11 dicembre 2026.
type ScoredRule = { id: string; label: string; description: string; points: number };
type SpecialRule = { id: string; label: string; points: number | null; description: string; detail: string };

export const giftCategories: readonly ScoredRule[] = [
  { id: 'adults-only', label: 'Vietato ai minori', description: 'Regali sconci.', points: 15 },
  { id: 'jester', label: 'Ma che Giullare!', description: 'Scherzi, gadget comici.', points: 12 },
  { id: 'culture', label: 'Fatti una cultura', description: 'Cultura e musica.', points: 9 },
  { id: 'office', label: 'Sopravvivenza in ufficio', description: 'Gadget da ufficio.', points: 9 },
  { id: 'vices', label: 'Vizi e virtù', description: 'Bevande alcoliche, sigari e accessori dedicati al bere o al fumare.', points: 8 },
  { id: 'technology', label: 'Houston, abbiamo un problema', description: 'Dispositivi elettronici, accessori tecnologici e informatici.', points: 8 },
  { id: 'sport', label: 'Da lunedì, dieta!', description: 'Articoli sportivi, attrezzature da allenamento.', points: 7 },
  { id: 'nerd', label: 'Il mio tesssoro!', description: 'Oggetti nerd.', points: 7 },
  { id: 'food', label: 'Da consumarsi entro…', description: 'Prodotti alimentari, dolciumi e bevande analcoliche.', points: 6 },
  { id: 'personal-care', label: 'Bello e profumato', description: 'Cosmetici, profumi e prodotti per la cura della persona.', points: 6 },
  { id: 'clothing', label: 'Ma come ti vesti?', description: 'Abbigliamento, borse, gioielli e accessori personali.', points: 6 },
  { id: 'other', label: 'È il pensiero che conta', description: 'Qualsiasi regalo che non rientri nelle altre categorie.', points: 5 },
];

export const classicPenalties: readonly ScoredRule[] = [
  { id: 'price-tag', label: 'Quanto mi costi!', description: 'Prezzo ancora attaccato.', points: -4 },
  { id: 'batteries', label: 'Non dà segni di vita', description: 'Batterie necessarie ma non incluse.', points: -3 },
  { id: 'courier', label: 'Christmas Express', description: 'Presente il pacco Amazon o di un altro corriere.', points: -3 },
  { id: 'missing-name', label: 'Amnesia natalizia', description: 'Nome del destinatario assente sul pacco.', points: -3 },
  { id: 'absent-giver', label: "Chi l'ha visto?", description: 'Donatore assente durante lo scambio dei regali.', points: -2 },
  { id: 'guessed-gift', label: 'Nostradamus', description: 'Il destinatario indovina il contenuto prima di scartarlo.', points: -2 },
  { id: 'red-gift', label: 'Rosso di rabbia!', description: 'Regalo interamente rosso.', points: -2 },
  { id: 'already-owned', label: "Ce l'ho già!", description: "Il destinatario ha ricevuto lo stesso regalo l'anno scorso.", points: -2 },
];

export const specialBonuses: readonly SpecialRule[] = [
  { id: 'greeting-card', label: 'Tanti auguri!', points: 3,
    description: 'Il regalo è accompagnato da un biglietto di auguri: +3 punti al donatore.',
    detail: 'Una volta per donatore; più membri della stessa squadra possono ottenerlo.' },
  { id: 'reciprocal-love', label: 'Amore reciproco', points: 6,
    description: 'Due membri della squadra si sono fatti il regalo a vicenda: +6 punti alla squadra.',
    detail: 'Il bonus si applica per ogni coppia reciproca distinta, contando ciascuna coppia una sola volta.' },
  { id: 'tombola', label: 'Tombola!', points: 10,
    description: 'Tutti i membri di una squadra completa hanno consegnato regali di categorie differenti: +10 punti alla squadra.',
    detail: 'Una volta per squadra. Non si applica a squadre incomplete, regali non consegnati o consegne ancora da registrare.' },
];

export const specialPenalties: readonly SpecialRule[] = [
  { id: 'broken-gift', label: 'Patatrac!', points: null,
    description: 'Se un regalo si rompe durante l’apertura, viene azzerato il contributo positivo più alto della squadra, anche se appartiene a un altro membro.',
    detail: 'Massimo una volta per squadra, anche con più regali rotti. In caso di parità si azzera un solo contributo; se nessun contributo è positivo, non si azzera nulla.' },
  { id: 'clones', label: 'Attacco dei cloni', points: -2,
    description: 'Almeno 4 membri della squadra hanno consegnato regali della stessa categoria: −2 punti a ciascun donatore coinvolto.',
    detail: 'Vale per ogni gruppo della stessa categoria, una sola volta per membro. La penalità riguarda soltanto la squadra interessata e non i membri estranei al gruppo.' },
  { id: 'grinch', label: 'Il Grinch', points: -12,
    description: 'Il donatore non consegna alcun regalo: −12 punti e nessun punto categoria.',
    detail: 'Una volta per ogni donatore che non consegna. Si applica solo alla mancata consegna confermata: una consegna ancora da registrare o l’assenza del donatore non bastano.' },
];
