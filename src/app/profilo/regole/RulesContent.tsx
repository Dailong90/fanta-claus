import Link from 'next/link';
import Image from 'next/image';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import RulesBackButton from './RulesBackButton';
import DetailedRules from './DetailedRules';
import VotingRules from './VotingRules';
import { RulebookProvider } from './RulebookProvider';
import styles from './Rules.module.css';

export default function RulesContent({ prefetchProfile = true, contentId = 'contenuto', signedIn = true }: { prefetchProfile?: boolean; contentId?: string; signedIn?: boolean }) {
  return <RulebookProvider><main id={contentId} className={styles.rules}>
    <header className={styles.hero}>
      <div className={styles.heroInner}>
        <Link href={signedIn ? '/profilo' : '/'} prefetch={prefetchProfile} className={styles.back}><ArrowBackRoundedIcon aria-hidden="true" />{signedIn ? 'Profilo' : 'Home'}</Link>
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
          <p>I regali dei colleghi che hai scelto possono farti guadagnare o perdere punti. Per ogni regalo si applica una sola categoria positiva; sullo stesso regalo possono però aggiungersi categorie negative e speciali. I punti si attribuiscono a chi fa il regalo, non a chi lo riceve.</p>
        </div>
        <DetailedRules />
      </section>

      <section id="votazioni" className={styles.voting} aria-labelledby="voting-title">
        <div className={styles.sectionHeading}>
          <h2 id="voting-title">Pronto a votare?</h2>
          <p>Quando si apriranno le votazioni, la parola passerà a voi: potrai votare chi ha ricevuto il regalo per ciascun premio. I punti andranno a chi lo ha fatto. Se più colleghi arriveranno primi a pari voti, ognuno riceverà per intero il bonus o il malus previsto.</p>
        </div>
        <VotingRules />
      </section>

      <footer className={styles.footer}><RulesBackButton prefetch={prefetchProfile} signedIn={signedIn}/></footer>
    </div>
  </main></RulebookProvider>;
}
