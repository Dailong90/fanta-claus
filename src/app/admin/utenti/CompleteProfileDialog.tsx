'use client';
import { useEffect, useRef, useState } from 'react';
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, TextField, Typography } from '@mui/material';
import AvatarPicker from '@/components/AvatarPicker';
import { requestJson } from '@/lib/clientApi';
import { parseUserSaved, type ManagedUser } from '@/lib/admin-user-contracts';
import { parseAvailableAvatars, type ChristmasAvatarId } from '@/lib/avatars';
import { fantaPrimaryButtonSx } from '@/theme/fantaPalette';

export default function CompleteProfileDialog({ user, onClose, onSaved }: {
  user: ManagedUser; onClose: () => void; onSaved: () => void;
}) {
  const [firstName, setFirstName] = useState(''), [lastName, setLastName] = useState('');
  const [avatarId, setAvatarId] = useState<ChristmasAvatarId | null>(null);
  const [available, setAvailable] = useState<ChristmasAvatarId[]>([]);
  const [loading, setLoading] = useState(true), [busy, setBusy] = useState(false);
  const [error, setError] = useState(''), [reload, setReload] = useState(0);
  const firstField = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const controller = new AbortController();
    requestJson('/api/admin/users/avatars', parseAvailableAvatars, { signal: controller.signal })
      .then(ids => { if (!controller.signal.aborted) { setAvailable(ids); setAvatarId(id => id && ids.includes(id) ? id : null); } })
      .catch(e => { if (!controller.signal.aborted) setError(e instanceof Error ? e.message : 'Caricamento non riuscito.'); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [reload]);
  function refreshAvatars(preserveError = false) { if (!preserveError) setError(''); setLoading(true); setReload(n => n + 1); }
  async function save(event: React.FormEvent) {
    event.preventDefault(); if (busy || loading || !avatarId || !available.includes(avatarId)) return;
    setBusy(true); setError('');
    try {
      await requestJson(`/api/admin/users/${user.id}/profile`, parseUserSaved, {
        method: 'POST', body: JSON.stringify({ firstName, lastName, avatarId }),
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Salvataggio non riuscito.');
      setBusy(false); refreshAvatars(true); return;
    }
    onSaved();
  }
  return <Dialog open onClose={() => { if (!busy) onClose(); }} fullWidth maxWidth="sm" aria-labelledby="complete-profile-title"
    slotProps={{ transition: { onEntered: () => firstField.current?.focus() } }}>
    <Stack component="form" method="post" onSubmit={save} sx={{ minHeight: 0 }}>
      <DialogTitle id="complete-profile-title">Completa profilo</DialogTitle>
      <DialogContent><Stack spacing={2} sx={{ pt: 1 }}>
        <Typography sx={{ overflowWrap: 'anywhere' }}>{user.email}</Typography>
        <TextField autoFocus inputRef={firstField} required label="Nome" autoComplete="off" value={firstName} onChange={e => setFirstName(e.target.value)} disabled={busy} slotProps={{ htmlInput: { maxLength: 80 } }}/>
        <TextField required label="Cognome" autoComplete="off" value={lastName} onChange={e => setLastName(e.target.value)} disabled={busy} slotProps={{ htmlInput: { maxLength: 80 } }}/>
        {loading && <Typography role="status">Caricamento…</Typography>}
        {error && <Alert severity="error">{error}</Alert>}
        {!loading && !available.length && !error && <Alert severity="info">Tutti gli avatar sono occupati.</Alert>}
        <AvatarPicker value={avatarId} available={available} onChange={setAvatarId} disabled={loading || busy}/>
      </Stack></DialogContent>
      <DialogActions sx={{ flexWrap: 'wrap' }}>
        <Button disabled={busy} onClick={onClose}>Annulla</Button>
        <Button color="secondary" disabled={busy || loading} onClick={() => refreshAvatars()}>Aggiorna</Button>
        <Button type="submit" variant="contained" sx={fantaPrimaryButtonSx} disabled={busy || loading || !firstName.trim() || !lastName.trim() || !avatarId || !available.includes(avatarId)}>{busy ? 'Salvataggio…' : 'Salva profilo'}</Button>
      </DialogActions>
    </Stack>
  </Dialog>;
}
