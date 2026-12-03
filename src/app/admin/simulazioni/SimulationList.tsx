'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Alert, Button, Checkbox, FormControlLabel, Stack, TextField, Typography } from '@mui/material';
import { parseSimulation, parseSimulations, type SimulationSummary } from '@/lib/simulation-contracts';
import { requestJson } from '@/lib/clientApi';
import { useHydrated } from '@/lib/useHydrated';
export default function SimulationList({ initial }: { initial: SimulationSummary[] }) {
  const [items, setItems] = useState(initial); const [name, setName] = useState(''); const [saving, setBusy] = useState(false); const [error, setError] = useState(''); const router = useRouter();
  const hydrated = useHydrated(); const busy = saving || !hydrated;
  const [participate, setParticipate] = useState(true);
  async function create(event: React.FormEvent) {
    event.preventDefault(); if (busy) return; setBusy(true); setError('');
    try {
      const simulation = await requestJson('/api/admin/simulations', parseSimulation, { method: 'POST', body: JSON.stringify({ name, participate }) });
      setItems(current => [simulation,...current]); setName(''); router.push(`/admin/simulazioni/${simulation.id}`);
    }
    catch (error) { setError(error instanceof Error ? error.message : 'Creazione non riuscita.'); }
    finally { setBusy(false); }
  }
  async function reload() {
    setBusy(true); setError(''); try { setItems(await requestJson('/api/admin/simulations', parseSimulations)); }
    catch (error) { setError(error instanceof Error ? error.message : 'Caricamento non riuscito.'); } finally { setBusy(false); }
  }
  return <Stack spacing={3}>
    <Link href="/admin">Amministrazione 2026</Link>
    <Stack component="form" spacing={2} onSubmit={create}>
      <TextField required label="Nome simulazione" value={name} onChange={e => setName(e.target.value)} disabled={busy} slotProps={{ htmlInput: { maxLength: 100 } }} />
      <FormControlLabel label="Partecipo anch’io" control={<Checkbox checked={participate} disabled={busy} onChange={e => setParticipate(e.target.checked)} />} />
      <Button type="submit" variant="contained" disabled={busy || !name.trim()}>Crea simulazione</Button>
    </Stack>
    {busy && <Typography role="status">Caricamento…</Typography>}{error && <Alert severity="error">{error}</Alert>}
    <Button disabled={busy} onClick={() => void reload()}>Aggiorna elenco</Button>
    {items.length === 0 && <Typography>Nessuna simulazione</Typography>}
    {items.map(item => <Stack key={item.id}><Link href={`/admin/simulazioni/${item.id}`}>{item.name}</Link><Typography variant="body2">Creata: {new Date(item.createdAt).toLocaleString('it-IT')}</Typography></Stack>)}
  </Stack>;
}
