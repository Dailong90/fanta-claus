"use client";
import { useState } from 'react';
import Link from 'next/link';
import { Alert, Button, Stack, TextField } from '@mui/material';
import { requestJson } from '@/lib/clientApi';
import { isObject } from '@/lib/contracts';
import { useHydrated } from '@/lib/useHydrated';

export default function PasswordRecoveryForm() {
  const [email, setEmail] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const hydrated = useHydrated(); const busy = saving || !hydrated;
  async function submit(event: React.FormEvent) {
    event.preventDefault(); if (busy) return;
    setSaving(true); setMessage(''); setError('');
    try {
      setMessage(await requestJson('/api/auth/password-reset', value => {
        if (!isObject(value) || value.ok !== true || typeof value.message !== 'string') throw new Error('Risposta non valida.');
        return value.message;
      }, { method: 'POST', body: JSON.stringify({ email }) }));
    } catch (failure) { setError(failure instanceof Error ? failure.message : 'Invio non riuscito.'); }
    finally { setSaving(false); }
  }
  return <Stack component="form" method="post" onSubmit={submit} spacing={2.5}>
    <TextField name="email" type="email" label="Email" autoComplete="email" autoCapitalize="none" required value={email} onChange={event => setEmail(event.target.value)} disabled={busy} slotProps={{ htmlInput: { maxLength: 254 } }}/>
    <Button type="submit" variant="contained" size="large" disabled={busy}>{!hydrated ? 'Caricamento…' : saving ? 'Invio in corso…' : 'Invia link per la password'}</Button>
    {message && <Alert severity="success" role="status">{message}</Alert>}{error && <Alert severity="error">{error}</Alert>}
    <Button component={Link} href="/login" color="inherit">Torna all’accesso</Button>
  </Stack>;
}
