'use client';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import AvatarImage from '@/components/AvatarImage';
import WaitingAnimation from './WaitingAnimation';
import GiftAnimation from './GiftAnimation';
import { requestJson } from '@/lib/clientApi';
import { parsePersonalSecret, type PersonalSecret } from '@/lib/secret-santa-contracts';
import { fantaPalette, fantaPrimaryButtonSx } from '@/theme/fantaPalette';
import styles from './RecipientReveal.module.css';

export function LetterArtwork() {
  return <div className={styles.letter} aria-hidden="true"><span className={styles.back} /><span className={styles.paper}>✦</span><span className={styles.front} /><span className={styles.flap} /><span className={styles.seal}>✦</span></div>;
}
export default function RecipientReveal({ endpoint = '/api/secret-santa', participantName, embedded = false, initiallyClosed = false }: { endpoint?: string; participantName?: string; embedded?: boolean; initiallyClosed?: boolean }) {
  const [secret, setSecret] = useState<PersonalSecret | null>(null); const [error, setError] = useState('');
  const [opening, setOpening] = useState(false); const [animating, setAnimating] = useState(false); const [loading, setLoading] = useState(true);
  const [closed, setClosed] = useState(initiallyClosed);
  const [openingEffects, setOpeningEffects] = useState(false);
  const letterId = useId();
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)', { noSsr: true });
  const active = useRef(false); const busy = useRef(false); const generation = useRef(0); const controller = useRef<AbortController | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null); const heading = useRef<HTMLHeadingElement>(null); const shouldFocus = useRef(false);
  const finish = useCallback(() => { if (timer.current) clearTimeout(timer.current); timer.current = null; busy.current = false; if (active.current) {setAnimating(false);setOpeningEffects(false);} }, []);
  const load = useCallback(async () => {
    if (!active.current || busy.current) return;
    controller.current?.abort(); const ctrl = new AbortController(); controller.current = ctrl; const request = ++generation.current;
    try { const data = await requestJson(endpoint, parsePersonalSecret, { signal: ctrl.signal }); if (active.current && request === generation.current) { setSecret(data); setError(''); } }
    catch (e) { if (active.current && !ctrl.signal.aborted && request === generation.current) setError(e instanceof Error ? e.message : 'Caricamento non riuscito.'); }
    finally { if (active.current && request === generation.current) setLoading(false); }
  }, [endpoint]);
  useEffect(() => {
    active.current = true; const startup = setTimeout(() => { if(initiallyClosed)setClosed(true);void load(); }, 0); const focus = () => { void load(); };
    const interval = setInterval(() => { if (document.visibilityState === 'visible') void load(); }, 20_000);
    window.addEventListener('focus', focus);
    return () => { active.current = false; controller.current?.abort(); if (timer.current) clearTimeout(timer.current); clearTimeout(startup); clearInterval(interval); window.removeEventListener('focus', focus); };
  }, [load,initiallyClosed]);
  useEffect(() => { if (reduced && animating) finish(); }, [reduced, animating, finish]);
  useEffect(() => { if (!animating && secret?.phase === 'revealed' && shouldFocus.current) { shouldFocus.current = false; heading.current?.focus({ preventScroll: true }); } }, [secret, animating]);
  async function reveal() {
    if (busy.current || secret?.phase !== 'ready') return;
    busy.current = true; controller.current?.abort(); generation.current++; setOpening(true); setError('');
    const ctrl = new AbortController(); controller.current = ctrl;
    try {
      const data = await requestJson(endpoint, parsePersonalSecret, { method: 'POST', body: '{}', signal: ctrl.signal });
      if (!active.current) return;
      if (data.phase !== 'revealed' || !data.recipient) throw new Error('Il destinatario non è ancora disponibile.');
      shouldFocus.current = true; setClosed(false); setOpeningEffects(true); setSecret(data);
      if (!reduced) { setAnimating(true); timer.current = setTimeout(finish, 1400); } else busy.current = false;
    } catch (e) { if (active.current && !ctrl.signal.aborted) { setError(e instanceof Error ? e.message : 'Apertura non riuscita.'); busy.current = false; } }
    finally { if (active.current) setOpening(false); }
  }
  const recipient = secret?.recipient;
  const recipientVisible = !!recipient && !animating && !closed;
  return <Box component="section" className={embedded ? `${styles.card} ${styles.embedded}` : styles.card} aria-label="Secret Santa" data-reveal-state={animating ? 'revealing' : secret?.phase ?? 'loading'} sx={{ '--secret-card': fantaPalette.cardBg, '--secret-border': fantaPalette.cardBorder, '--secret-text': fantaPalette.textPrimary, '--secret-muted': fantaPalette.textSecondary, '--secret-envelope': fantaPalette.timerCardGradient, '--secret-green': fantaPalette.timerGreenTitle, '--secret-paper': fantaPalette.inputBg, '--secret-gold': fantaPalette.buttonGradient, '--secret-shadow': fantaPalette.timerShadow }}>
    {!embedded && <Typography component="h2" variant="h5" className={styles.title}>Secret Santa</Typography>}{participantName && <Typography className={styles.participant}>{participantName}</Typography>}
    {recipient && !animating && <div className={styles.gift}><div className={styles.giftAnimation}><GiftAnimation /></div><Typography component="p" className={styles.giftMessage}>Prepara il regalo con cura: il nome resta un segreto tra te e <span className={styles.keepTogether}>gli elfi!</span></Typography></div>}
    <div className={styles.stage} style={!secret && !loading ? { minHeight: 100 } : undefined}>
      {loading ? <div role="status"><CircularProgress size={24} color="secondary" /><Typography>Caricamento…</Typography></div>
        : recipient ? <div className={`${styles.recipientPresentation} ${closed ? styles.letterClosed : styles.letterOpen} ${openingEffects ? styles.openEffects : ''}`} data-letter-state={animating ? 'opening' : closed ? 'closed' : 'open'}>
          {animating ? <Button onClick={finish} variant="contained" size="large" sx={fantaPrimaryButtonSx}>Mostra subito</Button> : <Button variant="contained" size="large" sx={fantaPrimaryButtonSx} onClick={() => {setOpeningEffects(true);setClosed(value => !value);}} aria-expanded={!closed} aria-controls={letterId}>{closed ? 'Apri lettera' : 'Chiudi lettera'}</Button>}
          <div className={`${styles.letter} ${styles.recipientLetter}`}>
            <span className={styles.back} aria-hidden="true"/>
            <div className={styles.paper}>
              <div id={letterId} className={styles.recipient} aria-hidden={!recipientVisible} style={{visibility:recipientVisible?'visible':'hidden'}}>
                <span className={styles.avatar}><AvatarImage avatarId={recipient.avatarId} size={80}/></span>
                <Typography className={styles.caption}>Devi fare il regalo a…</Typography>
                <Typography component="h3" tabIndex={-1} ref={heading} className={styles.name} aria-label={recipient.firstName + ' ' + recipient.lastName}>{recipient.firstName} {recipient.lastName}</Typography>
              </div>
            </div>
            <span className={styles.front} aria-hidden="true"/><span className={styles.flap} aria-hidden="true"/><span className={styles.seal} aria-hidden="true">✦</span>
            <span className={styles.openingEffects} aria-hidden="true"><i/><i/><i/><i/></span>
          </div>
        </div>
        : secret?.phase === 'ready' ? <div className={`${styles.waiting} ${styles.inviting}`}><LetterArtwork /><Button variant="contained" size="large" fullWidth disabled={opening} onClick={() => void reveal()} aria-label="Scopri il destinatario" aria-busy={opening} sx={{...fantaPrimaryButtonSx, mt: 3 }}>{opening ? 'Apertura…' : 'Scopri il destinatario'}</Button></div>
        : secret ? <div className={styles.waiting}>{secret.phase === 'waiting' ? <WaitingAnimation /> : <LetterArtwork />}<Typography sx={{ mt: 3, fontWeight: 600 }}>{secret.phase === 'not_enrolled' ? 'Iscrizione non confermata' : 'Gli elfi stanno preparando il sorteggio… ancora un po’ di pazienza!'}</Typography>{secret.scheduledAt && <Typography sx={{ mt: 1, fontSize: '.875rem', color: 'text.secondary' }}>Sorteggio: <time dateTime={secret.scheduledAt}>{new Date(secret.scheduledAt).toLocaleString('it-IT', { dateStyle: 'medium', timeStyle: 'short' })}</time></Typography>}</div> : null}
    </div>
    {error && <Alert severity="error" action={<Button color="inherit" onClick={() => void load()}>Riprova</Button>}>{error}</Alert>}
    {!loading && !recipient && !animating && !opening && <Button color="secondary" onClick={() => void load()}>Aggiorna</Button>}
    <span className={styles.sr} role="status" aria-atomic="true">{animating ? 'Rivelazione in corso' : recipientVisible ? 'Devi fare il regalo a ' + recipient.firstName + ' ' + recipient.lastName : ''}</span>
  </Box>;
}
