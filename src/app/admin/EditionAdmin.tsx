"use client";
import { useCallback, useEffect, useState } from "react";
import { Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Stack, TextField, Typography } from "@mui/material";
import { requestJson } from "@/lib/clientApi";
import { parseEdition,parseAdminEdition,parseParticipants,type AdminEdition,type Participant } from "@/lib/identity-contracts";
import AvatarImage from '@/components/AvatarImage';
import SecretSantaAdmin,{localDate,eventDate} from '@/components/secret-santa/SecretSantaAdmin';
import type {SecretStatus} from '@/lib/secret-santa-contracts';
import { fantaPrimaryButtonSx } from '@/theme/fantaPalette';
export default function EditionAdmin({initialEdition,initialParticipants,initialSecret,deliveryPreview=false}:{initialEdition:AdminEdition;initialParticipants:Participant[];initialSecret?:SecretStatus;deliveryPreview?:boolean}){
  const [edition,setEdition]=useState(initialEdition);const [confirmation,setConfirmation]=useState('');const [deadline,setDeadline]=useState(localDate(initialEdition.closesAt));const [close,setClose]=useState(false);
  const [participants,setParticipants]=useState(initialParticipants);
  const [busy,setBusy]=useState(false);const [message,setMessage]=useState('');const [error,setError]=useState('');
  const refresh=useCallback(async()=>{try{const [current,list]=await Promise.all([requestJson('/api/admin/edition',parseAdminEdition),requestJson('/api/admin/participants',parseParticipants)]);setEdition(current);setParticipants(list);}catch(e){setError(e instanceof Error?e.message:'Aggiornamento non riuscito.');}},[]);
  useEffect(()=>{const t=setInterval(()=>{void refresh();},15000);return()=>clearInterval(t);},[refresh]);
  async function mutate(method:'POST'|'PATCH',body:unknown){if(busy)return;setBusy(true);setMessage('');setError('');
    try{if(method==='POST'){const status=await requestJson('/api/admin/edition',parseEdition,{method,body:JSON.stringify(body)});setEdition(c=>({...c,...status}));}else setEdition(await requestJson('/api/admin/edition',parseAdminEdition,{method,body:JSON.stringify(body)}));setMessage('Configurazione salvata.');setClose(false);}
    catch(e){setError(e instanceof Error?e.message:'Salvataggio non riuscito.');}finally{setBusy(false);}}
  return <Stack spacing={4}>
    <Chip label={edition.active?'Edizione attiva':'Edizione inattiva'} color={edition.active?'secondary':'default'} sx={{alignSelf:'flex-start'}}/>
    {!edition.active && !edition.localRehearsal && <Stack component="form" spacing={2} onSubmit={e=>{e.preventDefault();void mutate('POST',{confirmation});}}><TextField label="Scrivi ATTIVA 2026 per confermare" value={confirmation} onChange={e=>setConfirmation(e.target.value)} disabled={busy}/><Button type="submit" disabled={busy || confirmation!=='ATTIVA 2026'}>Attiva manualmente l’edizione 2026</Button></Stack>}
    <Stack component="section" spacing={2} sx={{p:{xs:2,sm:3},border:'1px solid',borderColor:'divider',borderRadius:4}}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" gap={1} flexWrap="wrap"><Typography component="h2" variant="h5" sx={{fontWeight:700}}>Iscrizioni</Typography><Chip label={edition.registrationsOpen?'Aperte':'Chiuse'}/></Stack>
      {edition.closesAt && <Typography variant="body2">Chiusura: <time dateTime={edition.closesAt}>{eventDate(edition.closesAt)}</time></Typography>}
      {edition.locked?<Typography>Iscrizioni bloccate dopo il sorteggio.</Typography>:<Stack component="form" spacing={1.5} onSubmit={e=>{e.preventDefault();if(deadline && Number.isFinite(Date.parse(deadline)))void mutate('PATCH',{open:true,closesAt:new Date(deadline).toISOString()});}}>
        <TextField required type="datetime-local" label="Chiusura iscrizioni (ora del dispositivo)" value={deadline} onChange={e=>setDeadline(e.target.value)} disabled={busy || (!edition.active && !edition.localRehearsal)} slotProps={{inputLabel:{shrink:true}}}/>
        <Stack direction={{xs:'column',sm:'row'}} gap={1}><Button variant="outlined" type="submit" disabled={busy || (!edition.active && !edition.localRehearsal) || !deadline}>Apri / aggiorna le iscrizioni</Button><Button color="error" onClick={()=>setClose(true)} disabled={busy || !edition.registrationsOpen}>Chiudi le iscrizioni</Button></Stack>
      </Stack>}
    </Stack>
    {message && <Alert severity="success" role="status">{message}</Alert>}{error && <Alert severity="error">{error}</Alert>}
    {initialSecret && <SecretSantaAdmin initial={initialSecret} deliveryPreview={deliveryPreview} onChange={()=>void refresh()} refreshKey={String(edition.registrationsOpen)+edition.closesAt+edition.locked}/>}
    <Stack component="section" spacing={2}><Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap"><Typography component="h2" variant="h5" sx={{fontWeight:700}}>Partecipanti · {participants.length}</Typography><Button disabled={busy} color="secondary" onClick={()=>void refresh()}>Aggiorna elenco</Button></Stack>{participants.length===0 && <Typography color="text.secondary">Nessun iscritto</Typography>}{participants.map(p=><NameCorrection key={p.userId} participant={p}/>)}</Stack>
    <Dialog open={close} onClose={()=>{if(!busy)setClose(false);}} aria-labelledby="close-registration-title"><DialogTitle id="close-registration-title">Chiudi le iscrizioni</DialogTitle><DialogContent><Typography>Confermi la chiusura delle iscrizioni?</Typography>{error && <Alert severity="error">{error}</Alert>}</DialogContent><DialogActions><Button autoFocus disabled={busy} onClick={()=>setClose(false)}>Indietro</Button><Button variant="contained" sx={fantaPrimaryButtonSx} disabled={busy} onClick={()=>void mutate('PATCH',{open:false,closesAt:edition.closesAt})}>Conferma chiusura</Button></DialogActions></Dialog>
  </Stack>;
}
function NameCorrection({participant}:{participant:Participant}){
  const [name,setName]=useState(participant);const [firstName,setFirstName]=useState(name.firstName);const [lastName,setLastName]=useState(name.lastName);const [open,setOpen]=useState(false);const [busy,setBusy]=useState(false);const [error,setError]=useState('');
  async function submit(e:React.FormEvent){e.preventDefault();setBusy(true);setError('');try{await requestJson('/api/admin/participants',()=>undefined,{method:'PATCH',body:JSON.stringify({userId:participant.userId,firstName,lastName})});setName(c=>({...c,firstName,lastName}));setOpen(false);}catch(e){setError(e instanceof Error?e.message:'Correzione non riuscita.');}finally{setBusy(false);}}
  return <><Stack direction="row" spacing={2} alignItems="center" sx={{py:1.5,borderBottom:'1px solid',borderColor:'divider'}}><Box aria-hidden="true" sx={{flexShrink:0,width:48,height:48,bgcolor:'background.default',borderRadius:'50%',display:'grid',placeItems:'center'}}><AvatarImage avatarId={name.avatarId} size={48}/></Box><Typography sx={{flex:1,minWidth:0,overflowWrap:'anywhere'}}>{name.firstName} {name.lastName}</Typography><Button size="small" color="secondary" aria-label={'Modifica '+name.firstName+' '+name.lastName} onClick={()=>setOpen(true)}>Modifica</Button></Stack>
    <Dialog open={open} onClose={()=>{if(!busy)setOpen(false);}} aria-labelledby={'edit-'+participant.userId} fullWidth maxWidth="xs"><Stack component="form" onSubmit={submit}><DialogTitle id={'edit-'+participant.userId}>Correggi nome e cognome</DialogTitle><DialogContent><Stack spacing={2} sx={{pt:1}}><TextField autoFocus required label="Nome" value={firstName} onChange={e=>setFirstName(e.target.value)} disabled={busy} slotProps={{htmlInput:{maxLength:80}}}/><TextField required label="Cognome" value={lastName} onChange={e=>setLastName(e.target.value)} disabled={busy} slotProps={{htmlInput:{maxLength:80}}}/>{error && <Alert severity="error">{error}</Alert>}</Stack></DialogContent><DialogActions><Button disabled={busy} onClick={()=>setOpen(false)}>Annulla</Button><Button type="submit" variant="contained" sx={fantaPrimaryButtonSx} disabled={busy}>Salva</Button></DialogActions></Stack></Dialog>
  </>;
}
