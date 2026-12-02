'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Alert, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { AVATARS, type AvatarId } from '@/lib/identity-contracts';
import { PHASES, parseSimulation, type Simulation, type SimulatedParticipant } from '@/lib/simulation-contracts';
import { requestJson } from '@/lib/clientApi';
import { useHydrated } from '@/lib/useHydrated';
function localDate(value: string | null) {
  if (!value) return ''; const date = new Date(value); return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0,16);
}
export default function SimulationEditor({ initial }: { initial: Simulation }) {
  const [sim, setSim] = useState(initial); const [saving, setBusy] = useState(false); const [error, setError] = useState(''); const [message, setMessage] = useState('');
  const hydrated = useHydrated(); const busy = saving || !hydrated;
  const [remove, setRemove] = useState(false); const [confirmation, setConfirmation] = useState(''); const router = useRouter();
  const path = `/api/admin/simulations/${sim.id}`;
  async function mutate(url: string, method: string, body: Record<string, unknown>) {
    if (busy) return; setBusy(true); setError(''); setMessage('');
    try { setSim(await requestJson(url, parseSimulation, { method, body: JSON.stringify({ ...body, revision: sim.revision }) })); setMessage('Modifiche salvate.'); }
    catch (error) { setError(error instanceof Error ? error.message : 'Salvataggio non riuscito.'); } finally { setBusy(false); }
  }
  async function reload() {
    setBusy(true); setError(''); setMessage(''); try { setSim(await requestJson(path, parseSimulation)); setMessage('Stato ricaricato dal database.'); }
    catch (error) { setError(error instanceof Error ? error.message : 'Caricamento non riuscito.'); } finally { setBusy(false); }
  }
  async function deleteSimulation() {
    if (busy) return; setBusy(true); setError('');
    try { await requestJson(path, () => undefined, { method: 'DELETE', body: JSON.stringify({ revision: sim.revision, confirmation }) }); router.replace('/admin/simulazioni'); router.refresh(); }
    catch (error) { setError(error instanceof Error ? error.message : 'Eliminazione non riuscita.'); setRemove(false); setBusy(false); }
  }
  function clock(frozenAt: string | null) { void mutate(path, 'PATCH', { name: sim.name, registrationsOpen: sim.registrationsOpen, closesAt: sim.closesAt, frozenAt }); }
  return <Stack spacing={3}>
    <Link href="/admin/simulazioni">Tutte le simulazioni</Link>
    <Typography component="h2" variant="h5">{sim.name}</Typography>
    <Alert severity="info">{PHASES[sim.phase]} · {sim.participants.length} partecipanti fittizi</Alert>
    <Typography>Tempo autorevole (UTC): {new Date(sim.now).toISOString()} · {sim.frozenAt ? 'congelato' : 'orologio database'}. Versione {sim.revision}.</Typography>
    <Typography variant="body2">Lo stato è aggiornato alla lettura dal database. Ricarica per verificare le scadenze con orologio reale.</Typography>
    <Button disabled={busy} onClick={() => void reload()}>Ricarica stato</Button>
    {busy && <Typography role="status">Operazione in corso…</Typography>}{message && <Alert severity="success" role="status">{message}</Alert>}{error && <Alert severity="error">{error}</Alert>}
    <SimulationConfig key={`${sim.revision}:${sim.now}`} sim={sim} busy={busy} save={body => mutate(path,'PATCH',body)} />
    <Stack spacing={1}>
      <Typography component="h2" variant="h6">Tempo simulato</Typography>
      <Typography variant="body2">Questi comandi usano la configurazione salvata. Nessun’altra partita cambia orologio.</Typography>
      <Button disabled={busy} onClick={() => clock(new Date(Date.parse(sim.now) + 3600_000).toISOString())}>Avanza di un’ora</Button>
      <Button disabled={busy} onClick={() => clock(new Date(Date.parse(sim.now) + 86400_000).toISOString())}>Avanza di un giorno</Button>
      <Button disabled={busy || !sim.frozenAt} onClick={() => clock(null)}>Usa orologio reale</Button>
    </Stack>
    <Typography component="h2" variant="h6">Partecipanti fittizi</Typography>
    <Typography variant="body2">Per aggiungerli, apri le iscrizioni con una scadenza successiva al tempo della simulazione. Non vengono creati account o email.</Typography>
    {sim.phase === 'registration_open' && <ParticipantForm key={`new:${sim.revision}`} busy={busy} submit={body => mutate(`${path}/participants`,'POST',body)} />}
    {sim.participants.length === 0 && <Typography>Nessun partecipante fittizio.</Typography>}
    {sim.participants.map(p => <Stack key={`${p.id}:${sim.revision}`} spacing={1}>
      <ParticipantForm participant={p} busy={busy} submit={body => mutate(`${path}/participants`,'PATCH',{ ...body, participantId:p.id })} />
      <Button disabled={busy || sim.locked} color="error" onClick={() => void mutate(`${path}/participants`,'DELETE',{ participantId:p.id })}>Rimuovi {p.firstName} {p.lastName}</Button>
    </Stack>)}
    <Alert severity="info">Disponibili preparazione e iscrizioni. Secret Santa, squadre, regali, voti e classifica richiedono B07–B09.</Alert>
    <Button color="error" disabled={busy} onClick={() => { setRemove(true); setConfirmation(''); }}>Elimina simulazione</Button>
    <Dialog open={remove} onClose={() => { if (!busy) setRemove(false); }} aria-labelledby="delete-simulation-title">
      <DialogTitle id="delete-simulation-title">Elimina {sim.name}</DialogTitle>
      <DialogContent><Typography>Elimina soltanto questa simulazione e i suoi partecipanti. Scrivi il nome per confermare.</Typography><TextField autoFocus fullWidth margin="normal" label="Conferma nome simulazione" value={confirmation} onChange={e => setConfirmation(e.target.value)} disabled={busy} /></DialogContent>
      <DialogActions><Button disabled={busy} onClick={() => setRemove(false)}>Annulla</Button><Button color="error" disabled={busy || confirmation !== sim.name} onClick={() => void deleteSimulation()}>Conferma eliminazione</Button></DialogActions>
    </Dialog>
  </Stack>;
}
function SimulationConfig({ sim, busy, save }: { sim: Simulation; busy: boolean; save: (body: Record<string,unknown>) => Promise<void> }) {
  const [name,setName] = useState(sim.name); const [open,setOpen] = useState(sim.registrationsOpen); const [deadline,setDeadline] = useState(localDate(sim.closesAt)); const [frozen,setFrozen] = useState(Boolean(sim.frozenAt)); const [time,setTime] = useState(localDate(sim.frozenAt ?? sim.now));
  return <Stack component="form" spacing={2} onSubmit={e => { e.preventDefault(); void save({ name, registrationsOpen:open, closesAt:deadline ? new Date(deadline).toISOString() : null, frozenAt:frozen ? new Date(time).toISOString() : null }); }}>
    <Typography component="h2" variant="h6">Configurazione</Typography>
    <TextField required label="Nome simulazione" value={name} onChange={e => setName(e.target.value)} disabled={busy} slotProps={{ htmlInput:{ maxLength:100 } }} />
    <FormControlLabel label="Iscrizioni aperte" control={<Checkbox checked={open} disabled={busy || sim.locked} onChange={e => setOpen(e.target.checked)} />} />
    <TextField type="datetime-local" required={open} label="Chiusura iscrizioni (ora del dispositivo)" value={deadline} onChange={e => setDeadline(e.target.value)} disabled={busy} slotProps={{ inputLabel:{ shrink:true } }} />
    <FormControlLabel label="Congela tempo della simulazione" control={<Checkbox checked={frozen} disabled={busy} onChange={e => setFrozen(e.target.checked)} />} />
    {frozen && <TextField type="datetime-local" required label="Tempo simulato (ora del dispositivo)" value={time} onChange={e => setTime(e.target.value)} disabled={busy} slotProps={{ inputLabel:{ shrink:true } }} />}
    <Button type="submit" variant="contained" disabled={busy}>Salva configurazione</Button>
  </Stack>;
}
function ParticipantForm({ participant, busy, submit }: { participant?: SimulatedParticipant; busy: boolean; submit:(body:Record<string,unknown>)=>Promise<void> }) {
  const [firstName,setFirstName] = useState(participant?.firstName ?? ''); const [lastName,setLastName] = useState(participant?.lastName ?? ''); const [avatarId,setAvatarId] = useState<AvatarId>(participant?.avatarId ?? 'santa');
  const suffix = participant ? ` di ${participant.firstName} ${participant.lastName}` : ' fittizio';
  return <Stack component="form" spacing={1} onSubmit={e => { e.preventDefault(); void submit({ firstName,lastName,avatarId }); }}>
    <TextField label={`Nome${suffix}`} required value={firstName} onChange={e => setFirstName(e.target.value)} disabled={busy} slotProps={{ htmlInput:{ maxLength:80 } }} />
    <TextField label={`Cognome${suffix}`} required value={lastName} onChange={e => setLastName(e.target.value)} disabled={busy} slotProps={{ htmlInput:{ maxLength:80 } }} />
    <TextField select label={`Avatar${suffix}`} value={avatarId} onChange={e => { const avatar=AVATARS.find(a => a.id===e.target.value); if (avatar) setAvatarId(avatar.id); }} disabled={busy}>{AVATARS.map(a => <MenuItem key={a.id} value={a.id}>{a.symbol} {a.label}</MenuItem>)}</TextField>
    <Button type="submit" disabled={busy}>{participant ? `Salva ${participant.firstName} ${participant.lastName}` : 'Aggiungi partecipante fittizio'}</Button>
  </Stack>;
}
