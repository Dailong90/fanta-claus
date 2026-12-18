'use client';

import { useEffect, useState } from 'react';
import { parseVotingAdmin, type VotingAdmin } from '@/lib/official-voting-contracts';
import styles from './Rules.module.css';

export default function VotingRules() {
  const [voting, setVoting] = useState<VotingAdmin | null | undefined>(undefined);
  const [error, setError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch('/api/admin/fanta-official/voting', { cache: 'no-store', signal: controller.signal });
        if (!response.ok) throw new Error('Votazioni non disponibili');
        setVoting(parseVotingAdmin(await response.json()));
      } catch {
        if (!controller.signal.aborted) setError(true);
      }
    }
    void load();
    return () => controller.abort();
  }, []);

  if (error) return <p role="alert">Impossibile caricare le categorie di voto.</p>;
  if (voting === undefined) return <p role="status">Caricamento…</p>;
  if (!voting) return <p>Nessuna categoria disponibile.</p>;

  return <ul className={`${styles.ruleList} ${styles.votingRules}`} aria-label="Categorie delle votazioni">
    {voting.awards.map(award => <li key={award.code} className={styles.ruleItem}>
      <div className={styles.ruleItemHeading}>
        <h3>{award.label}</h3>
        <span className={`${styles.rulePoints} ${award.points < 0 ? styles.malus : styles.bonus}`}>
          {award.points > 0 ? '+' : award.points < 0 ? '−' : ''}{Math.abs(award.points)} <span>punti</span>
        </span>
      </div>
    </li>)}
  </ul>;
}
