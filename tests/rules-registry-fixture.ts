import { giftCategories, classicPenalties, specialBonuses, specialPenalties } from '@/app/profilo/regole/rulebook';

export function rulesRegistryFixture() {
  const map = (rules: readonly { id: string; label: string; description: string; points: number | null }[], kind: 'category' | 'malus' | 'special') =>
    rules.map((rule, order) => ({ key: rule.id, kind, label: rule.label, description: kind === 'special' ? ({
      'greeting-card': 'Il regalo è accompagnato da un biglietto di auguri.',
      'reciprocal-love': 'Due membri della squadra si sono fatti il regalo a vicenda.',
      tombola: 'Tutti i membri di una squadra completa hanno consegnato regali di categorie differenti.',
      'broken-gift': 'Un regalo si rompe durante l’apertura.',
      clones: 'Almeno 4 membri della squadra hanno consegnato regali della stessa categoria.',
      grinch: 'Il donatore non consegna alcun regalo.',
    } as Record<string, string>)[rule.id] : rule.description, points: rule.points, threshold: rule.id === 'clones' ? 4 : null, active: true, order }));
  return { revision: 1, published: false, exchangeStarted: false, rules: [
    ...map(giftCategories, 'category'), ...map(classicPenalties, 'malus'), ...map([...specialBonuses, ...specialPenalties], 'special'),
  ] };
}

export function votingRegistryFixture() {
  return { revision: 1, closesAt: null, openedAt: null, awards: [
    { code: 'best_wrapping', label: 'Pacco migliore', points: 5 },
    { code: 'worst_wrapping', label: 'Pacco peggiore', points: -5 },
    { code: 'most_fitting', label: 'Regalo più azzeccato', points: 10 },
  ] };
}
