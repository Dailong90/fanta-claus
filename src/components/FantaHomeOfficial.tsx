'use client';
import { useEffect, useState } from 'react';
import Image from 'next/image';
import LinkButton from '@/components/LinkButton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { fantaPalette } from '@/theme/fantaPalette';
import type { OfficialFanta } from '@/lib/fanta-official-contracts';
import { parseOfficialFanta } from '@/lib/fanta-official-contracts';
import { requestJson } from '@/lib/clientApi';
import styles from './FantaHomeOfficial.module.css';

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
  return <Stack component="section" spacing={2} aria-label="Fanta Claus 2026" sx={{ p: { xs: 2, sm: 3 }, borderRadius: '16px', bgcolor: fantaPalette.timerLockedRed, color: '#fff7f7', fontFamily: 'Nunito, Arial, sans-serif', textAlign: 'center', alignItems: 'center' }}>
    <Typography component="h2" sx={{ fontFamily: 'inherit', fontSize: { xs: 18, sm: 22 }, fontWeight: 900, lineHeight: 1.2, textWrap: 'balance' }}>{game.phase === 'teams' ? 'Componi la tua squadra!' : 'Attesa votazioni'}</Typography>
    {game.phase === 'teams' && <Image src="/assets/illustrations/home-team-cards.webp" alt="Squadra di esempio: Marco capitano, Paolo, Sara, Anna, Bruno, Elena e Aldo." width={1100} height={540} sizes="(max-width: 600px) 85vw, 680px" style={{ width: '100%', maxWidth: 680, height: 'auto', alignSelf: 'center' }} />}
    <span className={styles.profilePrompt}><LinkButton href="/profilo" variant="contained">Vai al profilo</LinkButton></span>
  </Stack>;
}
