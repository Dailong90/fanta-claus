'use client';

import Link from 'next/link';
import Button from '@mui/material/Button';
import { fantaRulesButtonSx } from '@/theme/fantaPalette';

export default function RulesBackButton({ prefetch = true }: { prefetch?: boolean }) {
  return <Button component={Link} href="/profilo" prefetch={prefetch} variant="contained" sx={{...fantaRulesButtonSx,minWidth:220,minHeight:52,fontWeight:800}}>Torna al profilo</Button>;
}
