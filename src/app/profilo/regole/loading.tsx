import styles from './Rules.module.css';

export default function LoadingRules() {
  return <main id="contenuto" className={styles.page} aria-busy="true" aria-label="Caricamento regole">
    <div className={styles.loadingHero} aria-hidden="true" />
    <div className={styles.loadingLines} aria-hidden="true"><span /><span /><span /></div>
  </main>;
}
