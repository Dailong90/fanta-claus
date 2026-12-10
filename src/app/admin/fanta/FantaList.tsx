'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Alert, Button, Stack, TextField } from '@mui/material';
import { requestJson } from '@/lib/clientApi';
import { parseFanta, type FantaSummary } from '@/lib/fanta-contracts';
import { useHydrated } from '@/lib/useHydrated';
export default function FantaList({ initial }: { initial: FantaSummary[] }) {
  const [name,setName] = useState(''); const [saving,setSaving] = useState(false); const [error,setError] = useState('');
  const hydrated = useHydrated(); const router = useRouter(); const busy = saving || !hydrated;
  return <Stack spacing={3}>
    <Link href="/admin">Amministrazione</Link>
    <Stack component="form" spacing={2} onSubmit={async e => { e.preventDefault(); if (busy) return; setSaving(true); setError(''); try {
      const trial = await requestJson('/api/admin/fanta',parseFanta,{ method:'POST',body:JSON.stringify({name}) }); router.push(`/admin/fanta/${trial.id}`);
    } catch (e) { setError(e instanceof Error ? e.message : 'Creazione non riuscita.'); setSaving(false); } }}>
      <TextField label="Nome simulazione" required value={name} onChange={e=>setName(e.target.value)} disabled={busy} slotProps={{htmlInput:{maxLength:100}}}/>
      <Button type="submit" variant="contained" disabled={busy || !name.trim()}>{saving ? 'Creazione…' : 'Crea simulazione Fanta'}</Button>
    </Stack>
    {error && <Alert severity="error">{error}</Alert>}
    {initial.map(item=><Button component={Link} href={`/admin/fanta/${item.id}`} key={item.id} variant="outlined" sx={{justifyContent:'flex-start',overflowWrap:'anywhere'}}>{item.name}</Button>)}
  </Stack>;
}
