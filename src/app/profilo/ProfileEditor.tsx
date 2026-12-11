"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Alert, Box, Button, ButtonBase, Dialog, DialogActions, DialogContent, DialogTitle, Divider, Stack, TextField, Typography } from "@mui/material";
import EditRoundedIcon from '@mui/icons-material/EditRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import { parseAccount, type Account, type EditionStatus } from "@/lib/identity-contracts";
import { avatarKey, parseAvailableAvatars, type ChristmasAvatarId } from '@/lib/avatars';
import { logout, notifyAuthChanged, requestJson } from "@/lib/clientApi";
import { useHydrated } from '@/lib/useHydrated';
import AvatarPicker from '@/components/AvatarPicker';
import AvatarImage from '@/components/AvatarImage';
import { fantaPalette, fantaPrimaryButtonSx } from '@/theme/fantaPalette';
import RecipientReveal from '@/components/secret-santa/RecipientReveal';
import type { SimulationSummary } from '@/lib/simulation-contracts';
import EditionFrame from '@/components/EditionFrame';
import ProfileTeamHeader,{type ProfileTeamPreview} from './ProfileTeamHeader';
import GiftDeliveryPreview from '@/components/secret-santa/GiftDeliveryPreview';
import type {GiftDeliveryStatus} from '@/lib/gift-delivery-contracts';
import type {FantaAward} from '@/lib/fanta-contracts';
export default function ProfileEditor({ initialAccount, edition, initialSimulations = [], trialMode = false,teamPreview,deliveryPreview,votingPreview }: { initialAccount: Account; edition: EditionStatus; initialSimulations?: SimulationSummary[]; trialMode?: boolean;teamPreview?:ProfileTeamPreview;deliveryPreview?:{official:GiftDeliveryStatus|null;simulations:GiftDeliveryStatus[]};votingPreview?:{id:string;awards:FantaAward[]} }) {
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
  function editAvatar(){if(!account.profile||busy)return;setAvatarId(avatarKey(account.profile.avatarId));setAvailable(null);setLoadingAvatars(true);setError('');setSaved('');setEditingAvatar(true);}
  const selector=<Stack spacing={2}>
    {loadingAvatars && <Typography role="status">Caricamento…</Typography>}
    {avatarError && <Alert severity="error" action={<Button disabled={busy} color="inherit" onClick={()=>void loadAvatars()}>Riprova</Button>}>{avatarError}</Alert>}
    {available && <AvatarPicker value={avatarId} available={available} onChange={setAvatarId} disabled={busy || loadingAvatars} automatic={!account.profile}/>}
    {noAvatars && <Alert severity="warning">Tutti gli avatar sono occupati.</Alert>}
    {error && <Alert severity="error">{error}</Alert>}
    {available && <Button disabled={busy || loadingAvatars} onClick={()=>void loadAvatars()}>Aggiorna</Button>}
  </Stack>;
  const content=<Stack spacing={3}>
    {account.profile ? !teamPreview&&<Stack spacing={2}>
      <Stack direction="row" spacing={2} alignItems="center">
        <ButtonBase aria-label="Cambia avatar" aria-haspopup="dialog" disabled={busy} onClick={editAvatar} sx={{position:'relative',width:88,height:88,flexShrink:0,borderRadius:'50%','&.Mui-focusVisible':{outline:`3px solid ${fantaPalette.timerGreenTitle}`,outlineOffset:4},'&:hover .avatar-edit':{backgroundColor:fantaPalette.timerGreenTitle,color:'#fff'}}}>
          <AvatarImage avatarId={account.profile.avatarId} size={88} alt="Avatar attuale"/>
          <Box component="span" className="avatar-edit" sx={{position:'absolute',right:0,bottom:0,width:32,height:32,display:'grid',placeItems:'center',borderRadius:'50%',backgroundColor:fantaPalette.inputBg,color:fantaPalette.timerGreenTitle,border:`1px solid ${fantaPalette.timerGreenTitle}`,boxShadow:'0 2px 6px rgba(0,0,0,.12)'}}><EditRoundedIcon sx={{fontSize:20}}/></Box>
        </ButtonBase>
        <Typography component="h2" variant="h5" sx={{fontWeight:600,minWidth:0,overflowWrap:'anywhere'}}>{account.profile.firstName} {account.profile.lastName}</Typography>
      </Stack>
    </Stack> : <Stack component="form" spacing={2} onSubmit={save}>
      <Typography component="h2" variant="h6">Completa il profilo</Typography><TextField required label="Nome" autoComplete="given-name" value={firstName} onChange={e=>setFirstName(e.target.value)} disabled={busy} slotProps={{htmlInput:{maxLength:80}}}/><TextField required label="Cognome" autoComplete="family-name" value={lastName} onChange={e=>setLastName(e.target.value)} disabled={busy} slotProps={{htmlInput:{maxLength:80}}}/>
      {selector}<Button variant="outlined" color="secondary" type="submit" disabled={!canSave}>{saving?'Salvataggio…':'Salva profilo'}</Button>
    </Stack>}
    <Dialog open={editingAvatar} onClose={()=>{if(!saving)setEditingAvatar(false);}} fullWidth maxWidth="sm" aria-labelledby="avatar-dialog-title">
      <Stack component="form" onSubmit={save} sx={{minHeight:0}}><DialogTitle id="avatar-dialog-title">Cambia avatar</DialogTitle><DialogContent>{selector}</DialogContent><DialogActions><Button disabled={saving} onClick={()=>setEditingAvatar(false)}>Annulla</Button><Button type="submit" variant="contained" sx={fantaPrimaryButtonSx} disabled={!canSave}>{saving?'Salvataggio…':'Salva avatar'}</Button></DialogActions></Stack>
    </Dialog>
    {saved && <Alert severity="success" role="status">{saved}</Alert>}{error && account.profile && !editingAvatar && <Alert severity="error">{error}</Alert>}
    {account.isAdmin&&votingPreview&&<ButtonBase component={Link} href={`/profilo/votazioni?prova=${votingPreview.id}`} prefetch={false} aria-labelledby="profile-voting-title" sx={{display:'block',width:'100%',textAlign:'left',p:{xs:2,sm:3},borderRadius:3,border:`1px solid ${fantaPalette.timerGreenTitle}`,color:fantaPalette.textPrimary,'&:hover':{backgroundColor:'rgba(22,101,52,.05)'},'&.Mui-focusVisible':{outline:`3px solid ${fantaPalette.timerGreenTitle}`,outlineOffset:4}}}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={2}>
        <Typography id="profile-voting-title" component="h2" variant="h5" sx={{fontWeight:800,color:fantaPalette.timerGreenTitle}}>Votazioni da fare</Typography>
        <ArrowForwardRoundedIcon sx={{color:fantaPalette.timerGreenTitle,flexShrink:0}}/>
      </Stack>
      <Box component="ul" sx={{m:0,mt:1,pl:2.5,lineHeight:1.75,overflowWrap:'anywhere'}}>
        {votingPreview.awards.map(award=><li key={award.code}>{award.label}</li>)}
      </Box>
    </ButtonBase>}
    {!teamPreview&&<Divider/>}
    {!trialMode && !account.participating && edition.registrationsOpen && <Button variant="contained" onClick={()=>void join()} disabled={busy || !account.profile}>Iscriviti al 2026</Button>}
    {account.isAdmin && <Button component={Link} href="/admin" color="secondary">Amministrazione 2026</Button>}
    {account.participating && <Stack id="secret-santa" component="section" spacing={2} sx={{ scrollMarginTop: '6rem' }}>{account.isAdmin&&deliveryPreview?.official&&<GiftDeliveryPreview initial={deliveryPreview.official} endpoint="/api/admin/secret-santa/delivery"/>}<RecipientReveal embedded initiallyClosed/></Stack>}
    {initialSimulations.map(sim => <Stack key={sim.id} id={`simulazione-${sim.id}`} component="section" spacing={2} sx={{ scrollMarginTop: '6rem' }}>
      {account.isAdmin && <Button component={Link} href={`/admin/simulazioni/${sim.id}`} variant="outlined">Gestisci simulazione</Button>}
      {sim.shared && <Button component={Link} href={`/partite/${sim.id}`} variant="outlined">Apri partita</Button>}
      {account.isAdmin&&deliveryPreview?.simulations.filter(delivery=>delivery.gameId===sim.id).map(delivery=><GiftDeliveryPreview key={delivery.gameId} initial={delivery} endpoint={`/api/admin/simulations/${sim.id}/secret-santa/delivery`}/>)}
      <RecipientReveal embedded initiallyClosed endpoint={`/api/profile/simulations/${sim.id}/secret-santa`}/>
    </Stack>)}
    <Button component={Link} href="/auth/password" variant="outlined">Imposta o cambia password</Button><Button disabled={busy} color="inherit" onClick={()=>void exit()}>Esci</Button>
  </Stack>;
  return teamPreview ? <ProfileTeamHeader {...teamPreview} identity={account.profile?{...account.profile,onEditAvatar:editAvatar,disabled:busy}:undefined}><EditionFrame title="Il tuo profilo" hideHeader>{content}</EditionFrame></ProfileTeamHeader> : content;
}
