'use client';
import { useState } from 'react';
import { Alert, Button, Stack, TextField, Typography } from '@mui/material';
import { requestJson } from '@/lib/clientApi';
import { parseVotingAdmin, type VotingAdmin } from '@/lib/official-voting-contracts';
import { eventDate, localDate } from '@/components/secret-santa/SecretSantaAdmin';

export default function OfficialVotingAdmin({initial}:{initial:VotingAdmin}) {
  const [v,setV]=useState(initial),[deadline,setDeadline]=useState(initial.closesAt?localDate(initial.closesAt):'');
  const [awards,setAwards]=useState(initial.awards.map(a=>({...a,points:String(a.points)})));
  const [busy,setBusy]=useState(false),[error,setError]=useState(''),[saved,setSaved]=useState('');
  const valid=deadline && Number.isFinite(Date.parse(deadline)) && awards.every(a=>a.label.trim() && /^-?\d+$/.test(a.points) && Math.abs(Number(a.points))<=100000);
  async function submit(open:boolean) {
    if(busy||!valid)return;setBusy(true);setError('');setSaved('');
    try {
      const current=await requestJson('/api/admin/fanta-official/voting',parseVotingAdmin,{method:'PUT',body:JSON.stringify({revision:v.revision,closesAt:new Date(deadline).toISOString(),awards:awards.map(a=>({...a,points:Number(a.points)})),open})});
      if(!current)throw new Error('Configurazione non disponibile.');setV(current);setDeadline(current.closesAt?localDate(current.closesAt):'');setAwards(current.awards.map(a=>({...a,points:String(a.points)})));setSaved(open?'Votazioni aperte.':'Configurazione salvata.');
    } catch(e){setError(e instanceof Error?e.message:'Salvataggio non riuscito.');} finally {setBusy(false);}
  }
  return <Stack component="section" spacing={1.5}>
    <Typography component="h3" variant="h6">Votazioni</Typography>
    <TextField type="datetime-local" label="Scadenza votazioni (ora del dispositivo)" value={deadline} onChange={e=>setDeadline(e.target.value)} disabled={busy} slotProps={{inputLabel:{shrink:true}}}/>
    {awards.map((a,i)=><Stack key={a.code} direction={{xs:'column',sm:'row'}} gap={1}>
      <TextField label={`Premio ${i+1}`} value={a.label} onChange={e=>setAwards(old=>old.map((x,j)=>i===j?{...x,label:e.target.value}:x))} fullWidth disabled={busy} slotProps={{htmlInput:{maxLength:160}}}/>
      <TextField label="Punti" type="number" value={a.points} onChange={e=>setAwards(old=>old.map((x,j)=>i===j?{...x,points:e.target.value}:x))} disabled={busy} slotProps={{htmlInput:{step:1}}}/>
    </Stack>)}
    <Stack direction="row" flexWrap="wrap" gap={1}>
      <Button variant="outlined" disabled={busy||!valid} onClick={()=>void submit(false)}>Salva votazioni</Button>
      {!v.openedAt&&<Button variant="contained" disabled={busy||!valid} onClick={()=>void submit(true)}>Apri votazioni</Button>}
    </Stack>
    {v.openedAt&&v.closesAt&&<Typography variant="body2">Scadenza: <time dateTime={v.closesAt}>{eventDate(v.closesAt)}</time></Typography>}
    {saved&&<Alert severity="success" role="status">{saved}</Alert>}{error&&<Alert severity="error">{error}</Alert>}
  </Stack>;
}
