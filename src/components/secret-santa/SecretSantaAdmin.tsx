'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { requestJson } from '@/lib/clientApi';
import { parseSecretStatus, type SecretStatus, type SecretAction } from '@/lib/secret-santa-contracts';
import { fantaPrimaryButtonSx } from '@/theme/fantaPalette';
import GiftDeliveryDeadlineForm from './GiftDeliveryDeadlineForm';

const labels = { draw: 'Avvia sorteggio', cancel: 'Annulla sorteggio', unlock: 'Sblocca risultati' } as const;
export function localDate(value: string | null) { if (!value) return ''; const d = new Date(value); return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16); }
export function eventDate(value: string | null) { return value ? new Date(value).toLocaleString('it-IT', { dateStyle: 'medium', timeStyle: 'short' }) : 'Non programmato'; }
export default function SecretSantaAdmin({ initial, endpoint = '/api/admin/secret-santa', onChange, refreshKey = '', disabled = false,deliveryPreview=false }: { initial: SecretStatus; endpoint?: string; onChange?: (action: SecretAction) => void; refreshKey?: string; disabled?: boolean;deliveryPreview?:boolean }) {
  const [status, setStatus] = useState(initial); const [date, setDate] = useState(localDate(initial.scheduledAt)); const [saving, setBusy] = useState(false);
  const busy = saving || disabled;
  const [confirm, setConfirm] = useState<keyof typeof labels | null>(null); const [error, setError] = useState(''); const [message, setMessage] = useState('');
  const pending = useRef<{ action: SecretAction; secretRevision: number; requestId: string; scheduledAt: string | null } | null>(null); const running = useRef(false);
  const dateDirty = useRef(false);
  const readGeneration = useRef(0);
  const refresh = useCallback(async (signal?: AbortSignal) => {
    if (running.current) return;
    const request = ++readGeneration.current;
    try { const next = await requestJson(endpoint, parseSecretStatus, { signal }); if (!signal?.aborted && request === readGeneration.current && !running.current) { setStatus(next); if (!dateDirty.current) setDate(localDate(next.scheduledAt)); setError(''); } }
    catch (e) { if (!signal?.aborted && request === readGeneration.current && !running.current) setError(e instanceof Error ? e.message : 'Aggiornamento non riuscito.'); }
  }, [endpoint]);
  useEffect(() => { const ctrl = new AbortController(); const startup = setTimeout(() => { void refresh(ctrl.signal); }, 0); const interval = setInterval(() => { if (document.visibilityState === 'visible') void refresh(ctrl.signal); }, 15_000); const focus = () => { void refresh(ctrl.signal); }; window.addEventListener('focus', focus); return () => { ctrl.abort(); clearTimeout(startup); clearInterval(interval); window.removeEventListener('focus', focus); }; }, [refresh, refreshKey]);
  async function act(action: SecretAction, at: string | null = null) {
    if (running.current || disabled) return; running.current = true; readGeneration.current++; setBusy(true); setError(''); setMessage('');
    if (!pending.current || pending.current.action !== action || pending.current.scheduledAt !== at) pending.current = { action, scheduledAt: at, secretRevision: status.revision, requestId: crypto.randomUUID() };
    try { const next = await requestJson(endpoint, parseSecretStatus, { method: 'POST', body: JSON.stringify(pending.current) }); setStatus(next); setDate(localDate(next.scheduledAt)); dateDirty.current = false; pending.current = null; setConfirm(null); setMessage(action === 'schedule' ? 'Programmazione salvata.' : action === 'draw' ? 'Sorteggio completato.' : action === 'cancel' ? 'Sorteggio annullato.' : 'Risultati sbloccati.'); onChange?.(action); }
    catch (e) { setError(e instanceof Error ? e.message : 'Operazione non riuscita.'); }
    finally { running.current = false; setBusy(false); }
  }
  const done = Boolean(status.drawnAt); const unlocked = Boolean(status.unlockedAt);
  const phase = unlocked ? 'Risultati sbloccati' : done ? 'Sorteggio completato' : status.registrationOpen ? 'Iscrizioni aperte' : 'In attesa del sorteggio';
  return <Stack component="section" aria-labelledby="secret-admin-title" spacing={2.5} sx={{ border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper', borderRadius: 4, p: { xs: 2, sm: 3 } }}>
    <Stack direction="row" justifyContent="space-between" alignItems="center" gap={2} flexWrap="wrap"><Typography component="h2" id="secret-admin-title" variant="h5" sx={{ fontWeight: 700 }}>Secret Santa</Typography><Chip label={phase} color={unlocked ? 'secondary' : 'default'} /></Stack>
    <Box sx={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}><Box><Typography variant="body2" color="text.secondary">Iscritti</Typography><Typography sx={{ fontSize: '2.5rem', fontWeight: 600, lineHeight: 1.2 }} data-testid="participant-count">{status.participantCount}</Typography></Box>{done && <Box><Typography variant="body2" color="text.secondary">Destinatari distinti</Typography><Typography sx={{ fontSize: '2.5rem', fontWeight: 600, lineHeight: 1.2 }}>{status.distinctRecipientCount}</Typography></Box>}</Box>
    {done && <Typography role="status">{status.assignmentCount} assegnazioni · {status.selfAssignmentCount} autoassegnazioni</Typography>}
    {!done && !unlocked && <Stack component="form" spacing={1.5} onSubmit={e => { e.preventDefault(); if (date && Number.isFinite(Date.parse(date))) void act('schedule', new Date(date).toISOString()); }}>
      <TextField label="Data e ora del sorteggio (ora del dispositivo)" type="datetime-local" value={date} onChange={e => { dateDirty.current = true; pending.current = null; setDate(e.target.value); }} disabled={busy} slotProps={{ inputLabel: { shrink: true } }} />
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}><Button type="submit" variant="outlined" disabled={busy || !date}>Programma sorteggio</Button>{status.scheduledAt && <Button disabled={busy} onClick={() => void act('schedule', null)}>Rimuovi programmazione</Button>}</Stack>
      {status.scheduledAt && <Typography variant="body2">Programmato per <time dateTime={status.scheduledAt}>{eventDate(status.scheduledAt)}</time></Typography>}
    </Stack>}
    {status.scheduleError && <Alert severity="warning">{status.scheduleError === 'insufficient_participants' ? 'Servono almeno due iscritti.' : status.scheduleError === 'registrations_open' ? 'Il sorteggio attende la chiusura delle iscrizioni.' : status.scheduleError === 'inactive' ? 'Edizione non attiva.' : 'Sorteggio non riuscito. Il prossimo tentativo è automatico.'}</Alert>}
    {!done && status.participantCount < 2 && <Typography variant="body2" color="text.secondary">Servono almeno due iscritti.</Typography>}
    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
      {!done && <Button variant="contained" disabled={busy || status.registrationOpen || status.participantCount < 2} onClick={() => setConfirm('draw')}>Avvia sorteggio</Button>}
      {done && !unlocked && <><Button variant="contained" onClick={() => setConfirm('unlock')} disabled={busy}>Sblocca risultati</Button><Button color="error" onClick={() => setConfirm('cancel')} disabled={busy}>Annulla sorteggio</Button></>}
      <Button color="secondary" disabled={busy} onClick={() => { pending.current = null; void refresh(); }}>Aggiorna stato</Button>
    </Stack>
    {deliveryPreview&&<GiftDeliveryDeadlineForm key={status.gameId} gameId={status.gameId} endpoint={endpoint+'/delivery'} disabled={busy}/>}
    {message && <Alert severity="success" role="status">{message}</Alert>}{error && <Alert severity="error">{error}</Alert>}
    <Dialog open={confirm !== null} onClose={() => { if (!busy) { setConfirm(null); pending.current = null; } }} aria-labelledby="secret-confirm-title" fullWidth maxWidth="xs">
      <DialogTitle id="secret-confirm-title">{confirm && labels[confirm]}</DialogTitle><DialogContent><Typography>{confirm === 'draw' ? 'Confermi il sorteggio per tutti gli iscritti?' : confirm === 'cancel' ? 'Le assegnazioni saranno eliminate. Le iscrizioni resteranno chiuse.' : 'Ogni iscritto potrà scoprire il proprio destinatario. Lo sblocco è definitivo.'}</Typography>{error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}</DialogContent>
      <DialogActions sx={{ p: 2 }}><Button autoFocus disabled={busy} onClick={() => { setConfirm(null); pending.current = null; }}>Indietro</Button><Button variant="contained" sx={fantaPrimaryButtonSx} disabled={busy} onClick={() => { if (confirm) void act(confirm); }}>Conferma</Button></DialogActions>
    </Dialog>
  </Stack>;
}
