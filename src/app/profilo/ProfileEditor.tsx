"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Alert, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Divider, Stack, TextField, Typography } from "@mui/material";
import { parseAccount, type Account, type EditionStatus } from "@/lib/identity-contracts";
import { avatarKey, parseAvailableAvatars, type ChristmasAvatarId } from '@/lib/avatars';
import { logout, notifyAuthChanged, requestJson } from "@/lib/clientApi";
import { useHydrated } from '@/lib/useHydrated';
import AvatarPicker from '@/components/AvatarPicker';
import AvatarImage from '@/components/AvatarImage';
import { fantaPrimaryButtonSx } from '@/theme/fantaPalette';
import RecipientReveal from '@/components/secret-santa/RecipientReveal';
import type { SimulationSummary } from '@/lib/simulation-contracts';
export default function ProfileEditor({ initialAccount, edition, initialSimulations = [] }: { initialAccount: Account; edition: EditionStatus; initialSimulations?: SimulationSummary[] }) {
  const [account,setAccount]=useState(initialAccount); const [firstName,setFirstName]=useState(''); const [lastName,setLastName]=useState('');
  const [avatarId,setAvatarId]=useState<ChristmasAvatarId | null>(account.profile ? avatarKey(account.profile.avatarId) : null);
  const [editingAvatar,setEditingAvatar]=useState(false);
  const [available,setAvailable]=useState<ChristmasAvatarId[] | null>(null);
  const [loadingAvatars,setLoadingAvatars]=useState(true); const [avatarError,setAvatarError]=useState('');
  const availabilityRequest=useRef<AbortController | null>(null);
  const [saving,setBusy]=useState(false); const [error,setError]=useState(''); const [saved,setSaved]=useState(''); const router=useRouter();
  const hydrated=useHydrated(); const busy=saving || !hydrated;
  const selectorVisible=!account.profile || editingAvatar;
  const loadAvatars=useCallback(async () => {
    availabilityRequest.current?.abort();
    const controller=new AbortController(); availabilityRequest.current=controller;
    setLoadingAvatars(true);setAvatarError('');setAvailable(null);
    try {const ids=await requestJson('/api/profile/avatars',parseAvailableAvatars,{signal:controller.signal});if(!controller.signal.aborted)setAvailable(ids);}
    catch(e){if(!controller.signal.aborted)setAvatarError(e instanceof Error?e.message:'Caricamento avatar non riuscito.');}
    finally{if(!controller.signal.aborted)setLoadingAvatars(false);}
  },[]);
  useEffect(()=>{
    if(!selectorVisible)return;
    const startup=setTimeout(()=>{void loadAvatars();},0);
    return ()=>{clearTimeout(startup);availabilityRequest.current?.abort();};
  },[selectorVisible,loadAvatars]);
  const noAvatars=available !== null && available.length===0;
  const canSave=!busy && !loadingAvatars && available !== null && !noAvatars && (avatarId === null ? !account.profile : available.includes(avatarId));
  async function save(e:React.FormEvent) {
    e.preventDefault(); if(!canSave) return;setBusy(true);setError('');setSaved('');
    try {const updated=await requestJson('/api/profile',parseAccount,{method:account.profile?'PATCH':'POST',body:JSON.stringify(account.profile?{avatarId}:{firstName,lastName,avatarId})});setAccount(updated);setAvatarId(updated.profile?avatarKey(updated.profile.avatarId):null);setEditingAvatar(false);setSaved('Profilo salvato.');notifyAuthChanged();router.refresh();}
    catch(e){setError(e instanceof Error?e.message:'Salvataggio non riuscito.');await loadAvatars();}finally{setBusy(false);}
  }
  async function join(){if(busy)return;setBusy(true);setError('');setSaved('');try{setAccount(await requestJson('/api/enrollment',parseAccount,{method:'POST',body:'{}'}));setSaved('Iscrizione al 2026 confermata.');router.refresh();}catch(e){setError(e instanceof Error?e.message:'Iscrizione non riuscita.');}finally{setBusy(false);}}
  async function exit(){setBusy(true);try{await logout();router.replace('/login');router.refresh();}catch{setError('Logout non riuscito. Riprova.');setBusy(false);}}
  const selector=<Stack spacing={2}>
    {loadingAvatars && <Typography role="status">Caricamento…</Typography>}
    {avatarError && <Alert severity="error" action={<Button disabled={busy} color="inherit" onClick={()=>void loadAvatars()}>Riprova</Button>}>{avatarError}</Alert>}
    {available && <AvatarPicker value={avatarId} available={available} onChange={setAvatarId} disabled={busy || loadingAvatars} automatic={!account.profile}/>}
    {noAvatars && <Alert severity="warning">Tutti gli avatar sono occupati.</Alert>}
    {error && <Alert severity="error">{error}</Alert>}
    {available && <Button disabled={busy || loadingAvatars} onClick={()=>void loadAvatars()}>Aggiorna</Button>}
  </Stack>;
  return <Stack spacing={3}>
    {account.profile ? <Stack spacing={2}>
      <Stack direction="row" spacing={2} alignItems="center"><AvatarImage avatarId={account.profile.avatarId} size={88} alt="Avatar attuale"/><Stack spacing={.5} sx={{minWidth:0}}><Typography component="h2" variant="h5" sx={{fontWeight:600,overflowWrap:'anywhere'}}>{account.profile.firstName} {account.profile.lastName}</Typography><Typography variant="body2" color="text.secondary" sx={{overflowWrap:'anywhere'}}>{account.email}</Typography></Stack></Stack>
      <Button variant="outlined" color="secondary" disabled={busy} onClick={()=>{setAvatarId(avatarKey(account.profile!.avatarId));setAvailable(null);setLoadingAvatars(true);setError('');setSaved('');setEditingAvatar(true);}}>Cambia avatar</Button>
    </Stack> : <Stack component="form" spacing={2} onSubmit={save}>
      <Typography component="h2" variant="h6">Completa il profilo</Typography><TextField required label="Nome" autoComplete="given-name" value={firstName} onChange={e=>setFirstName(e.target.value)} disabled={busy} slotProps={{htmlInput:{maxLength:80}}}/><TextField required label="Cognome" autoComplete="family-name" value={lastName} onChange={e=>setLastName(e.target.value)} disabled={busy} slotProps={{htmlInput:{maxLength:80}}}/>
      {selector}<Button variant="outlined" color="secondary" type="submit" disabled={!canSave}>{saving?'Salvataggio…':'Salva profilo'}</Button>
    </Stack>}
    <Dialog open={editingAvatar} onClose={()=>{if(!saving)setEditingAvatar(false);}} fullWidth maxWidth="sm" aria-labelledby="avatar-dialog-title">
      <Stack component="form" onSubmit={save} sx={{minHeight:0}}><DialogTitle id="avatar-dialog-title">Cambia avatar</DialogTitle><DialogContent>{selector}</DialogContent><DialogActions><Button disabled={saving} onClick={()=>setEditingAvatar(false)}>Annulla</Button><Button type="submit" variant="contained" sx={fantaPrimaryButtonSx} disabled={!canSave}>{saving?'Salvataggio…':'Salva avatar'}</Button></DialogActions></Stack>
    </Dialog>
    {saved && <Alert severity="success" role="status">{saved}</Alert>}{error && account.profile && !editingAvatar && <Alert severity="error">{error}</Alert>}
    <Divider/>
    <Stack spacing={2}><Typography component="h2" variant="h6">Edizione 2026</Typography>{account.participating?<><Chip label="Iscrizione confermata" color="secondary" sx={{alignSelf:'flex-start'}}/><Typography role="status">Sei iscritto all’edizione 2026.</Typography></>:<><Typography>{edition.registrationsOpen?'Iscrizioni aperte':'Iscrizioni chiuse'}</Typography>{edition.registrationsOpen && <Button variant="contained" onClick={()=>void join()} disabled={busy || !account.profile}>Iscriviti al 2026</Button>}</>}</Stack>
    {account.participating && <RecipientReveal/>}
    {initialSimulations.map(sim => <Stack key={sim.id} id={`simulazione-${sim.id}`} component="section" spacing={2} sx={{ scrollMarginTop: '6rem' }}>
      <Divider/><Typography component="h2" variant="h6">{sim.name}</Typography>
      {account.isAdmin && <Button component={Link} href={`/admin/simulazioni/${sim.id}`} variant="outlined">Gestisci simulazione</Button>}
      <RecipientReveal endpoint={`/api/profile/simulations/${sim.id}/secret-santa`}/>
    </Stack>)}
    {account.isAdmin && <Button component={Link} href="/admin" color="secondary">Amministrazione 2026</Button>}<Button disabled={busy} color="inherit" onClick={()=>void exit()}>Esci</Button>
  </Stack>;
}
