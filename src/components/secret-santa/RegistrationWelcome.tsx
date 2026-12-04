'use client';
import { useEffect, useState } from 'react';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import LinkButton from '@/components/LinkButton';
import { requestJson } from '@/lib/clientApi';
import { parseEdition, type EditionStatus } from '@/lib/identity-contracts';
import { fantaPalette } from '@/theme/fantaPalette';

const dateFormat = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Rome' });
const timeFormat = new Intl.DateTimeFormat('it-IT', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Rome' });

export default function RegistrationWelcome({ initialEdition, initialNow, signedIn, isAdmin }: {
  initialEdition: EditionStatus; initialNow: number; signedIn: boolean; isAdmin: boolean;
}) {
  const [edition, setEdition] = useState(initialEdition);
  const [now, setNow] = useState(initialNow);
  const closesAt = edition.closesAt ? Date.parse(edition.closesAt) : null;
  const open = edition.registrationsOpen && (closesAt === null || closesAt > now);

  useEffect(() => {
    if (!edition.registrationsOpen || closesAt === null) return;
    const tick = () => setNow(Date.now());
    const startup = setTimeout(tick, 0);
    const interval = setInterval(tick, 1000);
    window.addEventListener('focus', tick);
    return () => { clearTimeout(startup); clearInterval(interval); window.removeEventListener('focus', tick); };
  }, [edition.registrationsOpen, closesAt]);

  useEffect(() => {
    let active = true;
    let controller: AbortController | null = null;
    let loading = false;
    async function refresh() {
      if (loading || document.visibilityState === 'hidden') return;
      loading = true;
      controller = new AbortController();
      try {
        const updated = await requestJson('/api/edition', parseEdition, { signal: controller.signal });
        if (active) { setEdition(updated); setNow(Date.now()); }
      } catch { /* Keep the last confirmed state; the local deadline still expires. */ }
      finally { loading = false; }
    }
    const reload = () => { void refresh(); };
    const startup = setTimeout(reload, 0);
    const interval = setInterval(reload, 15000);
    window.addEventListener('focus', reload);
    document.addEventListener('visibilitychange', reload);
    return () => { active = false; controller?.abort(); clearTimeout(startup); clearInterval(interval); window.removeEventListener('focus', reload); document.removeEventListener('visibilitychange', reload); };
  }, []);

  const seconds = closesAt === null ? 0 : Math.max(0, Math.ceil((closesAt - now) / 1000));
  const units = [
    { label: 'Giorni', value: Math.floor(seconds / 86400) },
    { label: 'Ore', value: Math.floor(seconds / 3600) % 24 },
    { label: 'Minuti', value: Math.floor(seconds / 60) % 60 },
    { label: 'Secondi', value: seconds % 60 },
  ];
  return <Stack spacing={3} alignItems="center">
    {open && closesAt !== null ? <Stack spacing={2} sx={{ width: '100%', maxWidth: '34rem', color: fantaPalette.timerGreenTitle }}>
      <Typography sx={{ fontSize: { xs: '1.125rem', sm: '1.25rem' }, fontWeight: 600 }}>
        Iscrizioni aperte fino al{' '}
        <Box component="time" dateTime={edition.closesAt ?? undefined} sx={{ display: 'block', mt: .5, fontFamily: 'Georgia, "Times New Roman", serif', fontSize: { xs: '1.5rem', sm: '2rem' }, fontWeight: 700, lineHeight: 1.25, textWrap: 'balance' }}>
          {dateFormat.format(closesAt)} alle {timeFormat.format(closesAt)}
        </Box>
      </Typography>
      <Box role="timer" aria-label="Tempo rimanente per iscriversi" aria-live="off" sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: { xs: .75, sm: 1.25 } }}>
        {units.map(unit => <Stack key={unit.label} spacing={.5} sx={{ py: { xs: 1.5, sm: 2 }, px: .25, alignItems: 'center', borderRadius: { xs: 2, sm: 3 }, border: '1px solid rgba(22,101,52,.16)', background: 'linear-gradient(180deg, rgba(22,163,74,.09), rgba(22,101,52,.025))', boxShadow: '0 5px 16px rgba(22,101,52,.045)' }}>
          <Typography component="span" sx={{ fontFamily: 'Georgia, "Times New Roman", serif', fontSize: { xs: 'clamp(1.75rem, 8vw, 2.5rem)', sm: '3.25rem' }, fontWeight: 700, fontVariantNumeric: 'tabular-nums lining-nums', lineHeight: 1 }}>{String(unit.value).padStart(2, '0')}</Typography>
          <Typography component="span" sx={{ fontSize: '.875rem', fontWeight: 600 }}>{unit.label}</Typography>
        </Stack>)}
      </Box>
    </Stack> : <Chip label={open ? 'Iscrizioni aperte' : 'Iscrizioni chiuse'} />}
    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} justifyContent="center" sx={{ width: '100%' }}>
      {open && <LinkButton href={signedIn ? '/profilo' : '/login?mode=register'} variant="contained" size="large">Iscriviti</LinkButton>}
      <LinkButton href={signedIn ? '/profilo' : '/login'} variant={open ? 'outlined' : 'contained'} size="large">{signedIn ? 'Vai al profilo' : 'Accedi con la tua email'}</LinkButton>
      {isAdmin && <LinkButton href="/admin" variant="outlined">Amministrazione 2026</LinkButton>}
    </Stack>
  </Stack>;
}
