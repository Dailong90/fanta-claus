import Link from 'next/link';
import Image from 'next/image';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import type { FantaAward } from '@/lib/fanta-contracts';
import RulesBackButton from './RulesBackButton';
import { giftCategories, classicPenalties, specialBonuses, specialPenalties } from './rulebook';
import styles from './Rules.module.css';

const pointsFormat = new Intl.NumberFormat('it-IT', { signDisplay: 'exceptZero', maximumFractionDigits: 2 });

function Points({ value }: { value: number }) {
  return <span className={`${styles.points} ${value < 0 ? styles.negative : ''}`}>
    {pointsFormat.format(value)}<span>punti</span>
  </span>;
}

export default function RulesContent({ awards, prefetchProfile = true, contentId = 'contenuto' }: { awards: FantaAward[]; prefetchProfile?: boolean; contentId?: string }) {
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
          <a href="#malus">Malus</a>
          <a href="#speciali">Speciali</a>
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
          <p>Il budget del regalo è <strong>20 €</strong>.</p>
          <p>I punti sono attribuiti a chi fa il regalo, non a chi lo riceve. I colleghi della tua squadra ti faranno guadagnare o perdere punti in base ai regali che faranno.</p>
          <p>Ogni regalo consegnato appartiene a una sola categoria: i punti di categorie diverse non si sommano.</p>
        </div>
        <table className={styles.scoreTable}>
          <caption className={styles.visuallyHidden}>Categorie dei regali e relativi punti</caption>
          <thead><tr><th scope="col">Tipo di regalo</th><th scope="col">Punteggio</th></tr></thead>
          <tbody>{giftCategories.map(category => <tr key={category.id}>
            <th scope="row">{category.label}<span className={styles.ruleDescription}>{category.description}</span></th><td><Points value={category.points} /></td>
          </tr>)}</tbody>
        </table>
      </section>

      <section id="malus" className={styles.gifts} aria-labelledby="penalties-title">
        <div className={styles.sectionHeading}>
          <h2 id="penalties-title">Malus classici</h2>
          <p>I malus si sommano tra loro e agli speciali. Ogni malus si applica al massimo una volta per donatore e il punteggio personale può diventare negativo.</p>
        </div>
        <table className={styles.scoreTable}>
          <caption className={styles.visuallyHidden}>Malus classici e relativi punti</caption>
          <thead><tr><th scope="col">Malus</th><th scope="col">Punteggio</th></tr></thead>
          <tbody>{classicPenalties.map(penalty => <tr key={penalty.id}>
            <th scope="row">{penalty.label}<span className={styles.ruleDescription}>{penalty.description}</span></th><td><Points value={penalty.points} /></td>
          </tr>)}</tbody>
        </table>
      </section>

      <section id="speciali" className={styles.gifts} aria-labelledby="specials-title">
        <div className={styles.sectionHeading}>
          <h2 id="specials-title">Gli speciali</h2>
          <p>I bonus e i malus speciali si sommano tra loro e ai malus classici, secondo le condizioni di ciascuno.</p>
        </div>
        {[{ title: 'Bonus speciali', rules: specialBonuses }, { title: 'Malus speciali', rules: specialPenalties }].map(group => <div key={group.title} className={styles.specialGroup}>
          <h3>{group.title}</h3>
          <dl className={styles.specialRules}>{group.rules.map(rule => <div key={rule.id}>
            <dt>{rule.label}{rule.points !== null && <Points value={rule.points} />}</dt>
            <dd><p>{rule.description}</p><p>{rule.detail}</p></dd>
          </div>)}</dl>
        </div>)}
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
