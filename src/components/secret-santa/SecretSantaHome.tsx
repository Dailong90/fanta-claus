'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { requestJson } from '@/lib/clientApi';
import { parseSharedGame, type SharedGame } from '@/lib/invitation-contracts';

export default function SecretSantaHome({ initial, endpoint, profileHref }: { initial: SharedGame; endpoint: string; profileHref: string }) {
  const [game, setGame] = useState(initial); const [error, setError] = useState('');
  useEffect(() => {
    let active = true; let controller: AbortController | null = null; let loading = false;
    async function reload() {
      if (loading || document.visibilityState === 'hidden') return;
      loading = true; controller = new AbortController();
      try {
        const updated = await requestJson(endpoint, parseSharedGame, { signal: controller.signal });
        if (updated.id !== initial.id) throw new Error('Partita non valida.');
        if (active) { setGame(updated); setError(''); }
      } catch (e) { if (active && !controller.signal.aborted) setError(e instanceof Error ? e.message : 'Caricamento non riuscito.'); }
      finally { loading = false; }
    }
    const refresh = () => { void reload(); };
    const startup = setTimeout(refresh, 0); const interval = setInterval(refresh, 15000);
    window.addEventListener('focus', refresh); window.addEventListener('pageshow', refresh); document.addEventListener('visibilitychange', refresh);
    return () => { active = false; controller?.abort(); clearTimeout(startup); clearInterval(interval); window.removeEventListener('focus', refresh); window.removeEventListener('pageshow', refresh); document.removeEventListener('visibilitychange', refresh); };
  }, [endpoint, initial.id]);
  const message = game.revealed
    ? 'Prepara il regalo con cura. A breve partirà il Fanta Claus.'
    : game.phase === 'waiting_draw'
      ? 'Sei iscritto. In attesa dell’estrazione per scoprire a chi farai il regalo.'
      : game.phase === 'waiting_unlock'
        ? 'L’estrazione è stata effettuata. In attesa dello sblocco.'
        : 'È il momento di scoprire a chi fare il regalo.';
  return <Stack spacing={3}>
    <Typography component="h2" variant="h5" sx={{ textAlign: 'center', overflowWrap: 'anywhere' }}>{game.name}</Typography>
    <Typography role="status" sx={{ textAlign: 'center' }}>{message}</Typography>
    {error && <Alert severity="error">{error}</Alert>}
    <Button component={Link} href={profileHref} variant="contained" size="large">{game.phase === 'ready' && !game.revealed ? 'Scopri nel profilo' : 'Vai al profilo'}</Button>
  </Stack>;
}
