import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import WelcomeSanta from './WelcomeSanta';
import { fantaPalette } from '@/theme/fantaPalette';

export default function SecretSantaWelcome({ children, headingLevel = 'h2' }: { children: React.ReactNode; headingLevel?: 'h1' | 'h2' }) {
  return <Stack spacing={2.5} sx={{ textAlign: 'center' }}>
    <WelcomeSanta />
    <Typography component={headingLevel} variant="h3" sx={{ lineHeight: 1.1 }}>
      <Box component="span" sx={{ display: 'block', fontFamily: 'inherit', fontSize: { xs: '1rem', sm: '1.125rem' }, fontWeight: 600, letterSpacing: '.08em', color: fantaPalette.timerGreenTitle }}>Benvenuto al</Box>{' '}
      <Box component="span" sx={{ display: 'block', mt: .75, fontFamily: 'Georgia, "Times New Roman", serif', fontSize: { xs: '2.75rem', sm: '3.75rem' }, fontStyle: 'italic', fontWeight: 800, letterSpacing: '-.045em', color: fantaPalette.timerLockedRed, textShadow: '0 3px 0 rgba(250,204,21,.3)' }}>Secret Santa</Box>
    </Typography>
    {children}
  </Stack>;
}
