import Link from 'next/link';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import { AlbumPortrait } from '@/components/team-album/TeamFormation';
import type { ChristmasAvatarId } from '@/lib/avatars';
import type { FantaAward, FantaCategory } from '@/lib/fanta-contracts';
import albumStyles from '@/components/team-album/TeamAlbum.module.css';
import styles from './Rules.module.css';

// Decorative selection from the unassigned avatars, checked on 10 December 2026.
const heroAvatars = ['007', '012', '024', '032', '036', '037', '046'] as const satisfies readonly ChristmasAvatarId[];
const pointsFormat = new Intl.NumberFormat('it-IT', { signDisplay: 'exceptZero', maximumFractionDigits: 2 });

function Points({ value }: { value: number }) {
  return <span className={`${styles.points} ${value < 0 ? styles.negative : ''}`}>
    {pointsFormat.format(value)}<span>punti</span>
  </span>;
}

export default function RulesContent({ categories, awards }: { categories: FantaCategory[]; awards: FantaAward[] }) {
  return <main id="contenuto" className={styles.rules}>
    <header className={styles.hero}>
      <div className={styles.heroInner}>
        <Link href="/profilo" className={styles.back}><ArrowBackRoundedIcon aria-hidden="true" />Profilo</Link>
        <div className={styles.titleRow}>
          <h1>Regole<br /><span>Fanta Claus</span></h1>
          <div className={`${albumStyles.album} ${styles.avatarCards}`} aria-hidden="true">
            {heroAvatars.map(avatar => <span key={avatar} className={`${albumStyles.person} ${styles.avatarCard}`}>
              <span className={`${albumStyles.portrait} ${styles.avatarPortrait}`}><AlbumPortrait person={{id:avatar,firstName:'',lastName:'',avatarId:avatar}} /></span>
            </span>)}
          </div>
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
          <p>Fai punti con i regali che i colleghi della tua squadra <strong>faranno</strong>.</p>
        </div>
        <ol className={styles.steps}>
          <li><h3>Scegli 7 colleghi</h3><p>Puoi scegliere tra i partecipanti, escluso te stesso.</p></li>
          <li><h3>Nomina il capitano <span className={styles.multiplier}>×1,5</span></h3><p>I suoi punti valgono una volta e mezza, anche quando sono negativi.</p></li>
          <li><h3>Conferma squadra</h3><p>Le scelte si salvano automaticamente. Puoi cambiarle fino alla chiusura delle squadre.</p></li>
        </ol>
      </section>

      <section id="regali" className={styles.gifts} aria-labelledby="gifts-title">
        <div className={styles.sectionHeading}>
          <h2 id="gifts-title">Regali e punti</h2>
          <p>I punti del regalo vanno a chi lo fa. Se rientra in più categorie, vale quella con il punteggio più alto: le categorie non si sommano.</p>
        </div>
        {categories.length > 0 ? <table className={styles.scoreTable}>
          <caption className={styles.visuallyHidden}>Categorie dei regali e relativi punti</caption>
          <thead><tr><th scope="col">Tipo di regalo</th><th scope="col">Punteggio</th></tr></thead>
          <tbody>{categories.map(category => <tr key={category.id}>
            <th scope="row">{category.label}</th><td><Points value={category.points} /></td>
          </tr>)}</tbody>
        </table> : <p className={styles.empty}>Nessuna categoria configurata.</p>}
        <p className={styles.scoring}>Al punteggio della categoria si aggiungono gli eventuali bonus o malus assegnati dall’admin.</p>
      </section>

      <section id="votazioni" className={styles.voting} aria-labelledby="voting-title">
        <div className={styles.sectionHeading}>
          <h2 id="voting-title">I premi delle votazioni</h2>
          <p>Un voto per ogni premio, senza votare te stesso. Puoi cambiarlo finché le votazioni sono aperte.</p>
        </div>
        <dl className={styles.awards}>{awards.map(award => <div key={award.code}>
          <dt>{award.label}</dt><dd><Points value={award.points} /></dd>
        </div>)}</dl>
        <p className={styles.scoring}>Ogni premio si assegna una sola volta a chi riceve più voti. In caso di parità, tutti i vincitori ricevono il punteggio intero.</p>
      </section>

      <footer className={styles.total}>
        <h2>Il totale della squadra</h2>
        <p>Somma i punti dei regali e i premi dei tuoi colleghi, applicando il ×1,5 al capitano. Anche una squadra incompleta partecipa con i membri scelti.</p>
        <Link href="/profilo" className={styles.returnLink}><ArrowBackRoundedIcon aria-hidden="true" />Torna al profilo</Link>
      </footer>
    </div>
  </main>;
}
