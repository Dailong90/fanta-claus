import Link from 'next/link';
import Image from 'next/image';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import type { FantaAward, FantaCategory } from '@/lib/fanta-contracts';
import RulesBackButton from './RulesBackButton';
import styles from './Rules.module.css';

const pointsFormat = new Intl.NumberFormat('it-IT', { signDisplay: 'exceptZero', maximumFractionDigits: 2 });

function Points({ value }: { value: number }) {
  return <span className={`${styles.points} ${value < 0 ? styles.negative : ''}`}>
    {pointsFormat.format(value)}<span>punti</span>
  </span>;
}

export default function RulesContent({ categories, awards, prefetchProfile = true, contentId = 'contenuto' }: { categories: FantaCategory[]; awards: FantaAward[]; prefetchProfile?: boolean; contentId?: string }) {
  return <main id={contentId} className={styles.rules}>
    <header className={styles.hero}>
      <div className={styles.heroInner}>
        <Link href="/profilo" prefetch={prefetchProfile} className={styles.back}><ArrowBackRoundedIcon aria-hidden="true" />Profilo</Link>
        <div className={styles.titleRow}>
          <h1 tabIndex={-1}>Regole<br /><span>Fanta Claus</span></h1>
          <Image className={styles.teamScene} src="/assets/illustrations/rules-team.webp" alt="Sette colleghi preparano insieme un regalo natalizio; il capitano porta una stella dorata." width={1536} height={1024} sizes="(max-width: 587px) 46vw, (max-width: 639px) 270px, (max-width: 1160px) 50vw, 580px" priority />
        </div>
        <nav className={styles.contents} aria-label="Sezioni del regolamento">
          <a href="#squadra">La squadra</a>
          <a href="#regali">Regali e punti</a>
          <a href="#votazioni">Votazioni</a>
        </nav>
      </div>
    </header>

    <div className={styles.sheet}>
      <section id="squadra" className={styles.team} aria-labelledby="team-title">
        <div className={styles.sectionHeading}>
          <h2 id="team-title">La tua squadra,<br /><span>i loro regali.</span></h2>
        </div>
        <ol className={styles.steps}>
          <li><h3>Scegli 7 colleghi</h3><p>Puoi scegliere tra i partecipanti, escluso te stesso.</p></li>
          <li><h3>Nomina il capitano <span className={styles.multiplier}>×1,5</span></h3><p>I suoi punti valgono una volta e mezza, anche quando sono negativi.</p></li>
        </ol>
      </section>

      <section id="regali" className={styles.gifts} aria-labelledby="gifts-title">
        <div className={styles.sectionHeading}>
          <h2 id="gifts-title">Regali e punti</h2>
          <p>I colleghi della tua squadra ti faranno guadagnare o perdere punti in base ai regali che faranno.</p>
          <p>Se un regalo rientra in più categorie, si contano solo il bonus più alto e il malus più pesante. Se sono presenti entrambi, il malus viene sottratto al bonus.</p>
          <p>Ad esempio, un regalo a cui vengono assegnati +15, +10 e -7 punti contribuirà al punteggio della tua squadra con <strong>+8 punti</strong>.</p>
        </div>
        {categories.length > 0 ? <table className={styles.scoreTable}>
          <caption className={styles.visuallyHidden}>Categorie dei regali e relativi punti</caption>
          <thead><tr><th scope="col">Tipo di regalo</th><th scope="col">Punteggio</th></tr></thead>
          <tbody>{categories.map(category => <tr key={category.id}>
            <th scope="row">{category.label}</th><td><Points value={category.points} /></td>
          </tr>)}</tbody>
        </table> : <p className={styles.empty}>Nessuna categoria configurata.</p>}
      </section>

      <section id="votazioni" className={styles.voting} aria-labelledby="voting-title">
        <div className={styles.sectionHeading}>
          <h2 id="voting-title">I premi delle votazioni</h2>
          <p>All’apertura delle votazioni, ogni partecipante potrà votare un collega per ciascuna categoria, senza poter scegliere se stesso.</p>
        </div>
        <dl className={styles.awards}>{awards.map(award => <div key={award.code}>
          <dt>{award.label}</dt><dd><Points value={award.points} /></dd>
        </div>)}</dl>
        <p className={styles.scoring}><strong>In caso di parità nelle categorie a votazione,</strong> tutti i partecipanti a pari merito al primo posto ricevono l&apos;intero bonus o malus previsto.</p>
      </section>

      <footer className={styles.footer}><RulesBackButton prefetch={prefetchProfile}/></footer>
    </div>
  </main>;
}
