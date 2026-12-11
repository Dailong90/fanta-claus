import Stack from '@mui/material/Stack';
import Box from '@mui/material/Box';
import WelcomeSanta from './WelcomeSanta';
import { fantaPalette } from '@/theme/fantaPalette';
import SecretSantaTitle from './SecretSantaTitle';

export default function SecretSantaWelcome({ children, headingLevel = 'h2' }: { children: React.ReactNode; headingLevel?: 'h1' | 'h2' }) {
  return <Stack spacing={2.5} sx={{ textAlign: 'center' }}>
    <WelcomeSanta />
    <Box>
      <Box component="span" sx={{ display: 'block', fontFamily: 'inherit', fontSize: { xs: '1rem', sm: '1.125rem' }, fontWeight: 600, letterSpacing: '.08em', color: fantaPalette.timerGreenTitle }}>Benvenuto al</Box>{' '}
      <Box sx={{ mt: .75 }}><SecretSantaTitle headingLevel={headingLevel}/></Box>
    </Box>
    {children}
  </Stack>;
}
