"use client";
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Alert, Button, FormControlLabel, Radio, RadioGroup, Stack, TextField, Typography } from '@mui/material';
import { notifyAuthChanged, requestJson } from '@/lib/clientApi';
import { isObject } from '@/lib/contracts';
import { useHydrated } from '@/lib/useHydrated';

export default function PasswordLoginForm({ registrationsOpen, register = false, invalidLink = false }: { registrationsOpen: boolean; register?: boolean; invalidLink?: boolean }) {
  const [intent, setIntent] = useState(register && registrationsOpen ? 'register' : 'login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState(invalidLink ? 'Link scaduto o non valido. Richiedine uno nuovo.' : '');
  const hydrated = useHydrated();
  const busy = saving || !hydrated;
  const router = useRouter();
  async function submit(event: React.FormEvent) {
    event.preventDefault(); if (busy) return;
    setSaving(true); setMessage(''); setError('');
    try {
      const checkEmail = await requestJson('/api/auth/password', value => {
        if (!isObject(value) || value.ok !== true || typeof value.checkEmail !== 'boolean') throw new Error('Risposta non valida.');
        return value.checkEmail;
      }, { method: 'POST', body: JSON.stringify({ email, password, intent }) });
      if (checkEmail) { setMessage('Controlla l’email per confermare il tuo account.'); setSaving(false); }
      else { notifyAuthChanged(); router.replace('/profilo'); router.refresh(); }
    } catch (failure) { setError(failure instanceof Error ? failure.message : 'Accesso non riuscito.'); setSaving(false); }
  }
  return <Stack component="form" method="post" onSubmit={submit} spacing={2.5}>
    <RadioGroup aria-label="Tipo di accesso" value={intent} onChange={event => { setIntent(event.target.value); setMessage(''); setError(''); }} sx={{ gap: .5 }}>
      <FormControlLabel value="login" control={<Radio disabled={busy}/>} label="Ho già un account"/>
      <FormControlLabel value="register" control={<Radio disabled={busy || !registrationsOpen}/>} label="Crea un nuovo account"/>
    </RadioGroup>
    {!registrationsOpen && <Typography variant="body2" color="text.secondary">Nuove iscrizioni chiuse</Typography>}
    <TextField name="email" type="email" label="Email" autoComplete="username" autoCapitalize="none" required value={email} onChange={event => setEmail(event.target.value)} disabled={busy} slotProps={{ htmlInput: { maxLength: 254 } }}/>
    <TextField name="password" type="password" label="Password" autoComplete={intent === 'register' ? 'new-password' : 'current-password'} required value={password} onChange={event => setPassword(event.target.value)} disabled={busy} helperText={intent === 'register' ? 'Almeno 8 caratteri' : undefined} slotProps={{ htmlInput: { minLength: intent === 'register' ? 8 : 1, maxLength: intent === 'register' ? 72 : 1024 } }}/>
    <Button type="submit" variant="contained" size="large" disabled={busy}>{!hydrated ? 'Caricamento…' : saving ? 'Accesso in corso…' : intent === 'register' ? 'Crea account' : 'Accedi'}</Button>
    {intent === 'login' && <Button component={Link} href="/login?mode=recovery" color="inherit">Password dimenticata?</Button>}
    <Button component={Link} href={intent === 'register' ? '/login?method=link&mode=register' : '/login?method=link'} variant="outlined">Accedi con un link via email</Button>
    {message && <Alert severity="success" role="status">{message}</Alert>}{error && <Alert severity="error">{error}</Alert>}
  </Stack>;
}
