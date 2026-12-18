'use client';

import Link from 'next/link';
import { Box, Button, Typography } from '@mui/material';
import { fantaRulesButtonSx } from '@/theme/fantaPalette';

export default function RulesAnnouncement() {
  return <Box component="section" sx={{ textAlign: 'center', p: { xs: 2, sm: 2.5 }, borderRadius: 3, bgcolor: '#e5f2e5', color: '#14532d' }}>
    <Typography component="h2" sx={{ fontFamily: 'Nunito, sans-serif', fontWeight: 900, fontSize: { xs: 19, sm: 22 }, lineHeight: 1.25, mb: 1.5 }}>Le categorie sono disponibili!</Typography>
    <Button component={Link} href="/profilo/regole" variant="contained" sx={fantaRulesButtonSx}>Scopri le categorie</Button>
  </Box>;
}
