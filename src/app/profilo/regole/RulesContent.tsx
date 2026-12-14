import Link from 'next/link';
import Image from 'next/image';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import type { FantaAward } from '@/lib/fanta-contracts';
import RulesBackButton from './RulesBackButton';
import { giftCategories, classicPenalties, specialBonuses, specialPenalties } from './rulebook';
import styles from './Rules.module.css';

const categoryNames = giftCategories.map(rule => ({ id: rule.id, label: rule.label, kind: 'bonus', kindLabel: 'Bonus' }));
const penaltyNames = classicPenalties.map(rule => ({ id: rule.id, label: rule.label, kind: 'malus', kindLabel: 'Malus' }));
const specialNames = [...specialBonuses, ...specialPenalties].map(rule => ({ id: rule.id, label: rule.label, kind: 'special', kindLabel: 'Speciale' }));
const mixOrder = [
  'bonus', 'special', 'malus', 'bonus', 'bonus', 'malus', 'special', 'bonus', 'malus',
  'bonus', 'special', 'malus', 'bonus', 'malus', 'bonus', 'special', 'malus', 'bonus',
  'special', 'malus', 'bonus', 'malus', 'bonus', 'special', 'bonus', 'bonus',
] as const;
const rulePools = { bonus: categoryNames, malus: penaltyNames, special: specialNames };
const poolIndexes = { bonus: 0, malus: 0, special: 0 };
const ruleNames = mixOrder.map(kind => rulePools[kind][poolIndexes[kind]++]);

const ornaments: Record<number, 'bell' | 'bauble' | 'candy'> = { 1: 'bell', 5: 'bauble', 10: 'candy', 15: 'bauble', 19: 'bell', 23: 'candy' };

function RuleOrnament({ kind }: { kind: 'bell' | 'bauble' | 'candy' }) {
  return <svg viewBox="0 0 32 32" aria-hidden="true" focusable="false">
    {kind === 'bell' ? <>
      <path d="M7 23h18l-3-5v-6a6 6 0 0 0-12 0v6l-3 5ZM13 27a3 3 0 0 0 6 0M16 3v3" />
      <path d="m4 10-2-2m26 2 2-2" />
    </> : kind === 'bauble' ? <>
      <circle cx="16" cy="19" r="10" /><path d="M12 9V5h8v4M16 5V2M7 15c5 5 13 5 18 0M7 23c5-5 13-5 18 0" />
    </> : <>
      <path d="M10 28V10a7 7 0 0 1 14 0v2h-5v-2a2 2 0 0 0-4 0v18ZM10 15l5 3m-5 4 5 3M12 5l4 4m4-5-2 4" />
    </>}
  </svg>;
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
          <p>I regali dei colleghi che hai scelto possono farti guadagnare o perdere punti. Per ogni regalo si applica una sola categoria positiva; sullo stesso regalo possono per? aggiungersi categorie negative e speciali. I punti si attribuiscono a chi fa il regalo, non a chi lo riceve. Quanto vale ogni categoria lo sveleremo pi? avanti: per ora, spazio alle ipotesi!</p>
        </div>
        <ul className={styles.wordCloud} aria-label="Bonus, malus e speciali">
          {ruleNames.map((rule, index) => <li key={rule.id} className={`${styles.word} ${styles[rule.kind]}`}>
              <span className={styles.visuallyHidden}>{rule.kindLabel}: </span>
              <span>{rule.label}</span>
              {ornaments[index] && <span className={`${styles.ornament} ${styles[ornaments[index]]}`} aria-hidden="true"><RuleOrnament kind={ornaments[index]} /></span>}
            </li>)}
        </ul>
      </section>

      <section id="votazioni" className={styles.voting} aria-labelledby="voting-title">
        <div className={styles.sectionHeading}>
          <h2 id="voting-title">Premi e votazioni</h2>
          <p>Quando si apriranno le votazioni, potrai scegliere un collega per ciascun premio (te stesso escluso!).</p>
        </div>
        <ul className={styles.awards}>{awards.map(award => <li key={award.code}>
          <span className={styles.awardSeal} aria-hidden="true"><svg viewBox="0 0 40 40" focusable="false"><path d="m20 3 4.5 10 11 1.2-8.2 7.5 2.3 10.8L20 27l-9.6 5.5 2.3-10.8-8.2-7.5 11-1.2L20 3Z" /></svg></span>
          <span>{award.label}</span>
        </li>)}</ul>
        <p className={styles.scoring}>Se pi? colleghi arrivano primi a pari voti, ognuno riceve per intero il bonus o il malus previsto.</p>
      </section>

      <footer className={styles.footer}><RulesBackButton prefetch={prefetchProfile}/></footer>
    </div>
  </main>;
}
