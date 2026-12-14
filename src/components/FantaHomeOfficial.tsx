'use client';
import { useEffect, useState } from 'react';
import Image from 'next/image';
import LinkButton from '@/components/LinkButton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import type { OfficialFanta } from '@/lib/fanta-official-contracts';
import { parseOfficialFanta } from '@/lib/fanta-official-contracts';
import { requestJson } from '@/lib/clientApi';

export default function FantaHomeOfficial({ game: initial }: { game: OfficialFanta }) {
  const [game, setGame] = useState(initial);
  useEffect(() => {
    let active = true;
    const refresh = async () => {
      try {
        const fresh = await requestJson('/api/fanta/team', parseOfficialFanta);
        if (active && fresh?.id === initial.id) setGame(fresh);
      } catch { /* The next visit loads the authoritative state. */ }
    };
    const interval = window.setInterval(() => { void refresh(); }, 15000);
    const onFocus = () => { void refresh(); };
    window.addEventListener('focus', onFocus);
    return () => { active = false; window.clearInterval(interval); window.removeEventListener('focus', onFocus); };
  }, [initial.id]);
  const complete = game.team?.members.length === 7 && game.team.captainId !== null;
  return <Stack component="section" spacing={2} aria-label="Fanta Claus 2026" sx={{ textAlign: 'center' }}>
    <Typography component="h2" variant="h5">Fanta Claus 2026</Typography>
    <Typography role="status">{game.phase === 'teams' ? 'Composizione squadra' : 'Attesa votazioni'}</Typography>
    {game.phase === 'teams' && <Image src="/assets/illustrations/home-team-cards.webp" alt="Squadra di esempio: Marco capitano, Paolo, Sara, Anna, Bruno, Elena e Aldo." width={1100} height={540} sizes="(max-width: 600px) 85vw, 680px" style={{ width: '100%', maxWidth: 680, height: 'auto', alignSelf: 'center' }} />}
    {game.phase === 'teams' && <LinkButton href="/profilo/squadra" variant="contained">{complete ? 'Modifica squadra' : 'Crea squadra'}</LinkButton>}
    <LinkButton href="/profilo/regole" variant="outlined">Regole</LinkButton>
    <LinkButton href="/profilo" variant="contained">Vai al profilo</LinkButton>
  </Stack>;
}
