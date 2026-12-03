'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import AvatarImage from '@/components/AvatarImage';
import { requestJson } from '@/lib/clientApi';
import { parsePersonalSecret, type PersonalSecret } from '@/lib/secret-santa-contracts';
import { fantaPalette } from '@/theme/fantaPalette';
import styles from './RecipientReveal.module.css';

export function LetterArtwork() {
  return <div className={styles.letter} aria-hidden="true"><span className={styles.back} /><span className={styles.paper}>✦</span><span className={styles.front} /><span className={styles.flap} /><span className={styles.seal}>✦</span></div>;
}
export default function RecipientReveal({ endpoint = '/api/secret-santa', participantName }: { endpoint?: string; participantName?: string }) {
  const [secret, setSecret] = useState<PersonalSecret | null>(null); const [error, setError] = useState('');
  const [opening, setOpening] = useState(false); const [animating, setAnimating] = useState(false); const [loading, setLoading] = useState(true);
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)', { noSsr: true });
  const active = useRef(false); const busy = useRef(false); const generation = useRef(0); const controller = useRef<AbortController | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null); const heading = useRef<HTMLHeadingElement>(null); const shouldFocus = useRef(false);
  const finish = useCallback(() => { if (timer.current) clearTimeout(timer.current); timer.current = null; busy.current = false; if (active.current) setAnimating(false); }, []);
  const load = useCallback(async () => {
    if (!active.current || busy.current) return;
    controller.current?.abort(); const ctrl = new AbortController(); controller.current = ctrl; const request = ++generation.current;
    try { const data = await requestJson(endpoint, parsePersonalSecret, { signal: ctrl.signal }); if (active.current && request === generation.current) { setSecret(data); setError(''); } }
    catch (e) { if (active.current && !ctrl.signal.aborted && request === generation.current) setError(e instanceof Error ? e.message : 'Caricamento non riuscito.'); }
    finally { if (active.current && request === generation.current) setLoading(false); }
  }, [endpoint]);
  useEffect(() => {
    active.current = true; const startup = setTimeout(() => { void load(); }, 0); const focus = () => { void load(); };
    const interval = setInterval(() => { if (document.visibilityState === 'visible') void load(); }, 20_000);
    window.addEventListener('focus', focus);
    return () => { active.current = false; controller.current?.abort(); if (timer.current) clearTimeout(timer.current); clearTimeout(startup); clearInterval(interval); window.removeEventListener('focus', focus); };
  }, [load]);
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
      shouldFocus.current = true; setSecret(data);
      if (!reduced) { setAnimating(true); timer.current = setTimeout(finish, 1100); } else busy.current = false;
    } catch (e) { if (active.current && !ctrl.signal.aborted) { setError(e instanceof Error ? e.message : 'Apertura non riuscita.'); busy.current = false; } }
    finally { if (active.current) setOpening(false); }
  }
  const recipient = !animating ? secret?.recipient : null;
  return <Box component="section" className={styles.card} aria-label="Secret Santa" data-reveal-state={animating ? 'revealing' : secret?.phase ?? 'loading'} sx={{ '--secret-card': fantaPalette.cardBg, '--secret-border': fantaPalette.cardBorder, '--secret-text': fantaPalette.textPrimary, '--secret-muted': fantaPalette.textSecondary, '--secret-envelope': fantaPalette.timerCardGradient, '--secret-green': fantaPalette.timerGreenTitle, '--secret-paper': fantaPalette.inputBg, '--secret-gold': fantaPalette.buttonGradient, '--secret-shadow': fantaPalette.timerShadow }}>
    <Typography component="h2" variant="h5" className={styles.title}>Secret Santa</Typography>{participantName && <Typography className={styles.participant}>{participantName}</Typography>}
    <div className={styles.stage} style={!secret && !loading ? { minHeight: 100 } : undefined}>
      {loading ? <div role="status"><CircularProgress size={24} color="secondary" /><Typography>Caricamento…</Typography></div>
        : animating ? <div className={styles.animating}><LetterArtwork /><Button onClick={finish} color="secondary">Mostra subito</Button></div>
        : recipient ? <div className={styles.recipient}><span className={styles.avatar}><AvatarImage avatarId={recipient.avatarId} size={88}/></span><Typography className={styles.caption}>Il tuo destinatario</Typography><Typography component="h3" tabIndex={-1} ref={heading} className={styles.name} aria-label={recipient.firstName + ' ' + recipient.lastName}>{recipient.firstName}<br />{recipient.lastName}</Typography><span className={styles.star} aria-hidden="true">✦</span></div>
        : secret?.phase === 'ready' ? <div className={styles.waiting}><LetterArtwork /><Button variant="contained" fullWidth disabled={opening} onClick={() => void reveal()} aria-label="Scopri il destinatario" aria-busy={opening} sx={{ mt: 3 }}>{opening ? 'Apertura…' : 'Scopri il destinatario'}</Button></div>
        : secret ? <div className={styles.waiting}><LetterArtwork /><Typography sx={{ mt: 3, fontWeight: 600 }}>{secret.phase === 'not_enrolled' ? 'Iscrizione non confermata' : 'In attesa dello sblocco'}</Typography>{secret.scheduledAt && <Typography sx={{ mt: 1, fontSize: '.875rem', color: 'text.secondary' }}>Sorteggio: <time dateTime={secret.scheduledAt}>{new Date(secret.scheduledAt).toLocaleString('it-IT', { dateStyle: 'medium', timeStyle: 'short' })}</time></Typography>}</div> : null}
    </div>
    {error && <Alert severity="error" action={<Button color="inherit" onClick={() => void load()}>Riprova</Button>}>{error}</Alert>}
    {!loading && !recipient && !animating && !opening && <Button color="secondary" onClick={() => void load()}>Aggiorna</Button>}
    <span className={styles.sr} role="status" aria-atomic="true">{animating ? 'Rivelazione in corso' : recipient ? 'Il tuo destinatario è ' + recipient.firstName + ' ' + recipient.lastName : ''}</span>
  </Box>;
}
