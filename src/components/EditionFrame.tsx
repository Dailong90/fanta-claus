"use client";
import { Box, Container, Paper, Typography } from "@mui/material";
import Image from 'next/image';
import { fantaPalette, fantaPrimaryButtonSx } from '@/theme/fantaPalette';
export default function EditionFrame({ title, children, wide = false, home = false, hideHeader = false }: { title: string; children: React.ReactNode; wide?: boolean; home?: boolean; hideHeader?: boolean }) {
  return <Box component="main" id="contenuto" sx={{ minHeight: home ? '100dvh' : 'calc(100dvh - 76px)', display: 'flex', alignItems: home ? 'center' : 'flex-start', py: { xs: 4, sm: 5 }, px: 2, backgroundImage: `${fantaPalette.bgGradient}, ${fantaPalette.snowDots}`, backgroundSize: 'cover, 180px 180px', backgroundPosition: 'center, 0 0', backgroundRepeat: 'no-repeat, repeat' }}>
    <Container maxWidth={home ? 'md' : wide ? 'lg' : 'sm'} sx={{ px: { xs: 0, sm: 3 } }}><Paper elevation={6} sx={{ p: { xs: 3, sm: 4, md: 5 }, borderRadius: 4, border: `1px solid ${fantaPalette.cardBorder}`, bgcolor: fantaPalette.cardBg, color: fantaPalette.textPrimary, boxShadow: fantaPalette.cardShadow,
      '& .MuiButton-root': { minHeight: 44 },
      '& .MuiButton-containedPrimary': fantaPrimaryButtonSx,
      '& .MuiButton-textSecondary, & .MuiButton-outlinedSecondary': { color: fantaPalette.timerGreenTitle },
    }}>
      {!hideHeader && (home ? <Box component="h1" sx={{ m: 0, mb: 3, textAlign: 'center' }}><Image src="/logo/fantaclaus.png" alt={title} width={240} height={240} style={{ maxWidth: '100%', height: 'auto', display: 'block', margin: '0 auto' }} priority /></Box> : <><Typography variant="overline">Fanta Claus · 2026</Typography><Typography component="h1" variant="h4" sx={{ mb: 3, overflowWrap: 'anywhere' }}>{title}</Typography></>)}{children}
    </Paper></Container>
  </Box>;
}
