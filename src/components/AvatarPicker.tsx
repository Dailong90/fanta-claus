'use client';
import { useId } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { CHRISTMAS_AVATARS, type ChristmasAvatarId } from '@/lib/avatars';
import AvatarImage from './AvatarImage';
import { fantaPalette } from '@/theme/fantaPalette';

export default function AvatarPicker({ value, available, onChange, disabled, automatic = false }: {
  value: ChristmasAvatarId | null; available: readonly ChristmasAvatarId[];
  onChange: (id: ChristmasAvatarId | null) => void; disabled?: boolean; automatic?: boolean;
}) {
  const group = useId();
  return <Box component="fieldset" disabled={disabled} sx={{ border: 0, p: 0, m: 0, minWidth: 0 }}>
    <Typography component="legend" sx={{ mb: 1.5, fontSize: '.875rem' }}>Avatar</Typography>
    {automatic && <Box component="label" sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2, minHeight: 44, cursor: 'pointer' }}>
      <input type="radio" name={group} checked={value === null} onChange={() => onChange(null)} />Automatico
    </Box>}
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(3, minmax(0, 1fr))', sm: 'repeat(5, minmax(0, 1fr))' }, gap: 1 }}>
      {CHRISTMAS_AVATARS.map(([id]) => {
        const occupied = !available.includes(id); const selected = value === id;
        return <Box component="label" key={id} sx={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', cursor: disabled || occupied ? 'default' : 'pointer', border: '2px solid', borderColor: selected ? fantaPalette.inputBorderHover : fantaPalette.inputBorder, borderRadius: 3, p: 1, bgcolor: fantaPalette.inputBg, backgroundImage: selected ? fantaPalette.buttonGradient : 'none', '&:focus-within': { outline: `3px solid ${fantaPalette.timerLockedRed}`, outlineOffset: 2 } }}>
          <input type="radio" name={group} value={id} checked={selected} disabled={disabled || occupied} onChange={() => onChange(id)} aria-label={`Avatar ${id}${occupied ? ', occupato' : ''}`} style={{ position: 'absolute', opacity: 0, inset: 0, width: '100%', height: '100%', cursor: 'inherit' }} />
          <Box sx={{ opacity: occupied ? .4 : 1, width: '100%', maxWidth: 80 }}><AvatarImage avatarId={id} size={80} /></Box>
          <Typography component="span" sx={{ mt: .5, fontSize: '.75rem' }}>{occupied ? 'Occupato' : selected ? 'Selezionato' : id}</Typography>
        </Box>;
      })}
    </Box>
  </Box>;
}
