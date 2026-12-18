'use client';

import { useEffect, useState } from 'react';
import { parseRulesRegistry, type OfficialRule } from '@/lib/gift-registry-contracts';
import styles from './Rules.module.css';

const specialDetails: Record<string, string> = {
  'greeting-card': 'Una volta per donatore; più membri della stessa squadra possono ottenerlo.',
  'reciprocal-love': 'Il bonus si applica per ogni coppia reciproca distinta, contando ciascuna coppia una sola volta.',
  tombola: 'Una volta per squadra. Non si applica a squadre incomplete, regali non consegnati o consegne ancora da registrare.',
  'broken-gift': 'Se un regalo si rompe durante l’apertura, viene azzerato il contributo positivo più alto della squadra, anche se appartiene a un altro membro. Massimo una volta per squadra, anche con più regali rotti. In caso di parità si azzera un solo contributo; se nessun contributo è positivo, non si azzera nulla.',
  clones: 'Vale per ogni gruppo della stessa categoria, una sola volta per membro. La penalità riguarda soltanto la squadra interessata e non i membri estranei al gruppo.',
  grinch: 'Una volta per ogni donatore che non consegna. Si applica solo alla mancata consegna confermata: una consegna ancora da registrare o l’assenza del donatore non bastano.',
};

function detail(rule: OfficialRule): string | undefined {
  const scope: Record<string, string> = {
    'greeting-card': 'Al donatore.', 'reciprocal-love': 'Alla squadra.', tombola: 'Alla squadra.',
    clones: 'A ciascun donatore coinvolto.', grinch: 'Nessun punto categoria.',
  };
  return [scope[rule.key], specialDetails[rule.key]].filter(Boolean).join(' ') || undefined;
}

function description(rule: OfficialRule): string {
  if (rule.key === 'clones' && rule.threshold !== null) {
    return rule.description.replace(/^Almeno \d+ membri\b/i, `Almeno ${rule.threshold} membri`);
  }
  return rule.description;
}

export default function DetailedRules() {
  const [rules, setRules] = useState<OfficialRule[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch('/api/admin/gift-rules', { cache: 'no-store', signal: controller.signal });
        if (!response.ok) throw new Error('Regolamento non disponibile');
        setRules(parseRulesRegistry(await response.json()).rules);
      } catch {
        if (!controller.signal.aborted) setError(true);
      }
    }
    void load();
    return () => controller.abort();
  }, []);

  if (error) return <p role="alert">Impossibile caricare il regolamento.</p>;
  if (!rules) return <p role="status">Caricamento…</p>;

  const groups = [
    { title: 'Bonus', kind: 'bonus', ruleKind: 'category' },
    { title: 'Malus', kind: 'malus', ruleKind: 'malus' },
    { title: 'Speciali', kind: 'special', ruleKind: 'special' },
  ] as const;
  return <div className={styles.ruleGroups}>
    {groups.map(group => <div key={group.title} className={styles.ruleGroup}>
      <h3 className={`${styles.ruleGroupTitle} ${styles[group.kind]}`}>{group.title}</h3>
      <ul className={styles.ruleList}>
        {rules.filter(rule => rule.active && rule.kind === group.ruleKind)
          .sort((a, b) => (group.ruleKind === 'category' ? (b.points ?? -Infinity) - (a.points ?? -Infinity) : 0)
            || a.order - b.order || a.key.localeCompare(b.key))
          .map(rule => <li key={rule.key} className={styles.ruleItem}>
            <div className={styles.ruleItemHeading}>
              <h4>{rule.label}</h4>
              {rule.points !== null && <span className={`${styles.rulePoints} ${styles[group.kind === 'special' && rule.points !== 0 ? (rule.points > 0 ? 'bonus' : 'malus') : group.kind]}`}>{rule.points > 0 ? '+' : rule.points < 0 ? '−' : ''}{Math.abs(rule.points)} <span>punti</span></span>}
            </div>
            <p>{description(rule)}</p>
            {rule.kind === 'special' && detail(rule) && <p className={styles.ruleDetail}>{detail(rule)}</p>}
          </li>)}
      </ul>
    </div>)}
  </div>;
}
