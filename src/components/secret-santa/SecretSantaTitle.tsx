import Typography from '@mui/material/Typography';
import { fantaPalette } from '@/theme/fantaPalette';

export default function SecretSantaTitle({ headingLevel = 'h2' }: { headingLevel?: 'h1' | 'h2' }) {
  return <Typography component={headingLevel} variant="h3" sx={{ textAlign: 'center', fontFamily: 'Georgia, "Times New Roman", serif', fontSize: { xs: '2.75rem', sm: '3.75rem' }, lineHeight: 1.1, fontStyle: 'italic', fontWeight: 800, letterSpacing: '-.045em', color: fantaPalette.timerLockedRed, textShadow: '0 3px 0 rgba(250,204,21,.3)' }}>Secret Santa</Typography>;
}
