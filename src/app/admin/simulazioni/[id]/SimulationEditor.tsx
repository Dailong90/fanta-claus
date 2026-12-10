'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Alert, Avatar, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { AVATARS, type AvatarId } from '@/lib/identity-contracts';
import { PHASES, parseSimulation, type Simulation, type SimulatedParticipant } from '@/lib/simulation-contracts';
import { requestJson } from '@/lib/clientApi';
import { useHydrated } from '@/lib/useHydrated';
import SecretSantaAdmin from '@/components/secret-santa/SecretSantaAdmin';
import type { SecretStatus } from '@/lib/secret-santa-contracts';
import AvatarImage from '@/components/AvatarImage';
function localDate(value: string | null) {
  if (!value) return ''; const date = new Date(value); return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0,16);
}
export default function SimulationEditor({ initial, initialSecret, origin = '',deliveryPreview=false }: { initial: Simulation; initialSecret: SecretStatus; origin?: string;deliveryPreview?:boolean }) {
  const [sim, setSim] = useState(initial); const [saving, setBusy] = useState(false); const [error, setError] = useState(''); const [message, setMessage] = useState('');
  const hydrated = useHydrated(); const busy = saving || !hydrated;
  const [remove, setRemove] = useState(false); const [confirmation, setConfirmation] = useState(''); const router = useRouter();
  const path = `/api/admin/simulations/${sim.id}`;
  const realParticipants = sim.realParticipants ?? (sim.personalParticipant ? [sim.personalParticipant] : []);
  const invitationUrl = sim.invitationToken ? `${origin}/invito/${sim.invitationToken}` : '';
  async function copyInvitation() {
    setError(''); setMessage('');
    try { await navigator.clipboard.writeText(invitationUrl); setMessage('Link copiato.'); }
    catch { setError('Copia il link dal campo.'); }
  }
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
    <Alert severity="info">{PHASES[sim.phase]} · {sim.participants.length + realParticipants.length} {realParticipants.length ? 'partecipanti' : 'partecipanti fittizi'}</Alert>
    <Typography variant="body2">{new Date(sim.now).toLocaleString('it-IT')} · {sim.frozenAt ? 'Tempo congelato' : 'Tempo reale'}</Typography>
    <Button disabled={busy} onClick={() => void reload()}>Ricarica stato</Button>
    {busy && <Typography role="status">Operazione in corso…</Typography>}{message && <Alert severity="success" role="status">{message}</Alert>}{error && <Alert severity="error">{error}</Alert>}
    <SimulationConfig key={`configuration:${sim.revision}`} sim={sim} busy={busy} save={body => mutate(path,'PATCH',body)} />
    <Stack spacing={1.5}>
      {invitationUrl ? <><TextField label="Link d’invito" value={invitationUrl} fullWidth slotProps={{ htmlInput: { readOnly: true, onFocus: (e: React.FocusEvent<HTMLInputElement>) => e.target.select() } }}/><Button variant="outlined" disabled={busy} onClick={() => void copyInvitation()}>Copia link</Button></> : <Button variant="outlined" disabled={busy || sim.phase !== 'registration_open'} onClick={() => void mutate(`${path}/invitation`, 'POST', {})}>Crea link d’invito</Button>}
    </Stack>
    <SecretSantaAdmin key={`secret:${sim.id}:${sim.revision}`} initial={initialSecret} endpoint={`${path}/secret-santa`} deliveryPreview={deliveryPreview} disabled={busy} onChange={action => { if (action !== 'schedule') void reload(); }} />
    {realParticipants.length > 0 && <Stack spacing={1.5}><Typography component="h2" variant="h6">Partecipanti iscritti</Typography>{realParticipants.map(p => <Stack key={p.id} direction="row" spacing={1.5} alignItems="center"><AvatarImage avatarId={p.avatarId} size={40}/><Typography sx={{overflowWrap:'anywhere'}}>{p.firstName} {p.lastName}</Typography></Stack>)}{sim.participating && <Button component={Link} href={sim.invitationToken ? `/partite/${sim.id}` : `/profilo#simulazione-${sim.id}`} variant="outlined">{sim.invitationToken ? 'Apri partita' : 'Vai al mio profilo'}</Button>}</Stack>}
    <Stack spacing={1}>
      <Typography component="h2" variant="h6">Tempo simulato</Typography>
      <Button disabled={busy} onClick={() => clock(new Date(Date.parse(sim.now) + 3600_000).toISOString())}>Avanza di un’ora</Button>
      <Button disabled={busy} onClick={() => clock(new Date(Date.parse(sim.now) + 86400_000).toISOString())}>Avanza di un giorno</Button>
      <Button disabled={busy || !sim.frozenAt} onClick={() => clock(null)}>Usa orologio reale</Button>
    </Stack>
    <Typography component="h2" variant="h6">Partecipanti fittizi</Typography>
    {sim.phase === 'registration_open' && sim.participants.length === 0 && realParticipants.length < 30 && <Button variant="contained" disabled={busy} onClick={() => void mutate(`${path}/generate`,'POST',{})}>{realParticipants.length ? `Genera ${30 - realParticipants.length} partecipanti fittizi` : 'Genera 30 partecipanti'}</Button>}
    {sim.phase === 'registration_open' && <ParticipantForm key={`new:${sim.revision}`} busy={busy} submit={body => mutate(`${path}/participants`,'POST',body)} />}
    {sim.participants.length === 0 && <Typography>Nessun partecipante fittizio.</Typography>}
    {sim.participants.map(p => <SimulationParticipantRow key={`${p.id}:${sim.revision}`} participant={p} gameId={sim.id} busy={busy} locked={sim.locked} update={body => mutate(`${path}/participants`,'PATCH',{...body,participantId:p.id})} remove={() => mutate(`${path}/participants`,'DELETE',{participantId:p.id})} />)}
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
function SimulationParticipantRow({participant:p,gameId,busy,locked,update,remove}:{participant:SimulatedParticipant;gameId:string;busy:boolean;locked:boolean;update:(body:Record<string,unknown>)=>Promise<void>;remove:()=>Promise<void>}) {
  const [edit,setEdit]=useState(false);const [confirm,setConfirm]=useState(false);const name=p.firstName+' '+p.lastName;
  return <Stack spacing={1.5} sx={{borderBottom:'1px solid',borderColor:'divider',pb:2}}><Stack direction="row" alignItems="center" gap={1.5} flexWrap="wrap"><Avatar sx={{bgcolor:'background.default'}}>{AVATARS.find(a=>a.id===p.avatarId)?.symbol}</Avatar><Typography sx={{flex:1,minWidth:100,overflowWrap:'anywhere'}}>{name}</Typography><Button component={Link} href={`/admin/simulazioni/${gameId}/partecipanti/${p.id}`} color="secondary" aria-label={'Apri profilo di '+name}>Apri profilo</Button><Button disabled={busy} onClick={()=>setEdit(!edit)} aria-expanded={edit} aria-label={'Modifica '+name}>Modifica</Button></Stack>
    {edit && <><ParticipantForm participant={p} busy={busy} submit={update}/><Button color="error" disabled={busy || locked} onClick={()=>setConfirm(true)}>Rimuovi {name}</Button></>}
    <Dialog open={confirm} onClose={()=>{if(!busy)setConfirm(false);}} aria-labelledby={'remove-'+p.id}><DialogTitle id={'remove-'+p.id}>Rimuovi {name}</DialogTitle><DialogActions><Button autoFocus disabled={busy} onClick={()=>setConfirm(false)}>Indietro</Button><Button color="error" disabled={busy} onClick={()=>void remove()}>Conferma rimozione</Button></DialogActions></Dialog>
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
