'use client';

import { useRulebook } from './RulebookProvider';
import styles from './Rules.module.css';

export default function VotingRules() {
  const { data, error } = useRulebook();

  if (error) return <p role="alert">Impossibile caricare le categorie di voto.</p>;
  if (!data) return <p role="status">Caricamento…</p>;

  return <ul className={`${styles.ruleList} ${styles.votingRules}`} aria-label="Categorie delle votazioni">
    {data.awards.map(award => <li key={award.code} className={styles.ruleItem}>
      <div className={styles.ruleItemHeading}>
        <h3>{award.label}</h3>
        <span className={`${styles.rulePoints} ${award.points < 0 ? styles.malus : styles.bonus}`}>
          {award.points > 0 ? '+' : award.points < 0 ? '−' : ''}{Math.abs(award.points)} <span>punti</span>
        </span>
      </div>
    </li>)}
  </ul>;
}
