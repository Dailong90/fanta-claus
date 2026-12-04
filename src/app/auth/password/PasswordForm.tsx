"use client";
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Alert, Button, Stack, TextField } from '@mui/material';
import { notifyAuthChanged, requestJson } from '@/lib/clientApi';
import { isObject } from '@/lib/contracts';
import { useHydrated } from '@/lib/useHydrated';

export default function PasswordForm({ email }: { email: string }) {
  const [password, setPassword] = useState(''); const [confirmation, setConfirmation] = useState('');
  const [saving, setSaving] = useState(false); const [error, setError] = useState(''); const [saved, setSaved] = useState(false);
  const hydrated = useHydrated(); const busy = saving || !hydrated; const router = useRouter();
  async function submit(event: React.FormEvent) {
    event.preventDefault(); if (busy || saved) return; setError('');
    if (password !== confirmation) { setError('Le password non coincidono.'); return; }
    setSaving(true);
    try {
      await requestJson('/api/auth/password', value => {
        if (!isObject(value) || value.ok !== true) throw new Error('Risposta non valida.');
      }, { method: 'PATCH', body: JSON.stringify({ password }) });
      setSaved(true); notifyAuthChanged(); router.refresh();
    } catch (failure) { setError(failure instanceof Error ? failure.message : 'Salvataggio non riuscito.'); }
    finally { setSaving(false); }
  }
  return <Stack component="form" method="post" onSubmit={submit} spacing={2.5}>
    <TextField name="email" label="Email" type="email" autoComplete="username" value={email} slotProps={{ input: { readOnly: true } }}/>
    {!saved && <><TextField name="password" label="Nuova password" type="password" autoComplete="new-password" helperText="Almeno 8 caratteri" required value={password} onChange={event => setPassword(event.target.value)} disabled={busy} slotProps={{ htmlInput: { minLength: 8, maxLength: 72 } }}/>
      <TextField name="passwordConfirmation" label="Conferma password" type="password" autoComplete="new-password" required value={confirmation} onChange={event => setConfirmation(event.target.value)} disabled={busy} slotProps={{ htmlInput: { minLength: 8, maxLength: 72 } }}/>
      <Button type="submit" variant="contained" disabled={busy}>{!hydrated ? 'Caricamento…' : saving ? 'Salvataggio…' : 'Salva password'}</Button></>}
    {saved && <Alert severity="success" role="status">Password salvata.</Alert>}{error && <Alert severity="error">{error}</Alert>}
    {error && <Button component={Link} href="/login?mode=recovery">Password dimenticata?</Button>}
    <Button component={Link} href="/profilo" variant={saved ? 'contained' : 'text'}>Vai al profilo</Button>
  </Stack>;
}
