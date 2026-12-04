'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import { requestJson } from '@/lib/clientApi';
import { isObject } from '@/lib/contracts';
import { useHydrated } from '@/lib/useHydrated';

export default function InvitationJoin({ token, resume, label = 'Iscriviti' }: { token: string; resume: boolean; label?: 'Iscriviti' | 'Accedi' }) {
  const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const running = useRef(false); const started = useRef(false); const router = useRouter(); const hydrated = useHydrated();
  const join = useCallback(async () => {
    if (running.current) return;
    running.current = true; setBusy(true); setError('');
    try {
      const next = await requestJson(`/api/invitations/${token}`, value => {
        if (!isObject(value) || typeof value.next !== 'string' || !/^(?:\/login(?:\?mode=register)?|\/profilo|\/partite\/[0-9a-f-]{36})$/.test(value.next)) throw new Error('Iscrizione non riuscita.');
        return value.next;
      }, { method: 'POST', body: '{}' });
      router.replace(next); router.refresh();
    } catch (e) { setError(e instanceof Error ? e.message : 'Iscrizione non riuscita.'); setBusy(false); running.current = false; }
  }, [token, router]);
  useEffect(() => {
    if (!resume || started.current) return;
    started.current = true;
    const timer = setTimeout(() => { void join(); }, 0);
    return () => { clearTimeout(timer); started.current = false; };
  }, [resume, join]);
  return <Stack spacing={2}>
    <Button variant="contained" size="large" disabled={!hydrated || busy} onClick={() => void join()}>{busy ? 'Accesso in corso…' : label}</Button>
    {error && <Alert severity="error">{error}</Alert>}
  </Stack>;
}
