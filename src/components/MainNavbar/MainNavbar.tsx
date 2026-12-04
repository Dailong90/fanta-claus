'use client';
import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Drawer from '@mui/material/Drawer';
import Stack from '@mui/material/Stack';
import Alert from '@mui/material/Alert';
import MenuIcon from '@mui/icons-material/Menu';
import CloseIcon from '@mui/icons-material/Close';
import { useAuth } from '@/lib/useAuth';
import { logout } from '@/lib/clientApi';
import { fantaPalette } from '@/theme/fantaPalette';
export default function MainNavbar() {
  const { player } = useAuth(); const pathname = usePathname(); const router = useRouter();
  const [open, setOpen] = useState(false); const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const links = [{ label: 'Home', href: '/' }, ...(player ? [{ label: 'Profilo', href: '/profilo' }] : [{ label: 'Accedi', href: '/login' }]), ...(player?.isAdmin ? [{ label: 'Admin', href: '/admin' }, { label: 'Utenti', href: '/admin/utenti' }, { label: 'Simulazioni', href: '/admin/simulazioni' }] : [])];
  async function exit() { setBusy(true); setError(''); try { await logout(); setOpen(false); router.replace('/login'); router.refresh(); } catch { setError('Accesso non terminato. Riprova.'); } finally { setBusy(false); } }
  const isActive = (href: string) => pathname === href || (href !== '/' && href !== '/admin' && pathname.startsWith(`${href}/`));
  const items = <>{links.map(item => <Button key={item.href} component={Link} href={item.href} aria-current={isActive(item.href) ? 'page' : undefined} onClick={() => setOpen(false)} size="small" sx={{ borderRadius: 999, px: 2.5, py: .75, minHeight: 44, fontWeight: 500, color: isActive(item.href) ? fantaPalette.buttonText : fantaPalette.textSecondary, backgroundImage: isActive(item.href) ? fantaPalette.buttonGradient : 'none', boxShadow: isActive(item.href) ? '0 6px 18px rgba(0,0,0,0.18)' : 'none', '&:hover': { backgroundImage: fantaPalette.buttonGradientHover, color: fantaPalette.buttonText, boxShadow: '0 8px 22px rgba(0,0,0,0.22)' } }}>{item.label}</Button>)}{player && <Button disabled={busy} color="inherit" onClick={() => void exit()} sx={{ color: fantaPalette.textSecondary, px: 2.5, minHeight: 44 }}>Esci</Button>}</>;
  return <><a href="#contenuto" className="skip-link">Vai al contenuto</a><Box component="header" sx={{ position: 'sticky', top: 0, zIndex: 1100, bgcolor: 'rgba(3, 123, 45, 0.1)' }}>
    <Box sx={{ maxWidth: 1200, mx: 'auto', px: { xs: 2, sm: 3 }, py: 1.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
      <Link href="/" aria-label="Fanta Claus, home" style={{ display: 'flex', alignItems: 'center' }}><Image src="/logo/fantaclaus.png" alt="Fanta Claus" width={80} height={80} style={{ width: 'auto', height: 52 }} priority /></Link>
      <Stack component="nav" aria-label="Navigazione principale" direction="row" spacing={1.5} sx={{ display: { xs: 'none', md: 'flex' } }}>{items}</Stack>
      <IconButton aria-label="Apri menu" aria-expanded={open} aria-controls={open ? 'menu-mobile' : undefined} onClick={() => setOpen(true)} sx={{ display: { xs: 'inline-flex', md: 'none' }, color: '#facc15', width: 48, height: 48 }}><MenuIcon /></IconButton>
    </Box>{error && <Alert severity="error">{error}</Alert>}
  </Box><Drawer anchor="right" open={open} onClose={() => setOpen(false)} slotProps={{ paper: { sx: { bgcolor: fantaPalette.cardBg } } }}><Stack id="menu-mobile" component="nav" aria-label="Menu" spacing={2} sx={{ p: 3, width: 260 }}><IconButton aria-label="Chiudi menu" onClick={() => setOpen(false)} sx={{ alignSelf: 'flex-end' }}><CloseIcon /></IconButton>{items}</Stack></Drawer></>;
}
