'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {Alert,Button,Stack,TextField,Typography} from '@mui/material';
import {requestJson} from '@/lib/clientApi';
import {parseGiftDelivery,type GiftDeliveryStatus} from '@/lib/gift-delivery-contracts';
import {fantaPrimaryButtonSx} from '@/theme/fantaPalette';
function localDate(value:string|null) {if(!value)return '';const date=new Date(value);return new Date(date.getTime()-date.getTimezoneOffset()*60000).toISOString().slice(0,16);}
export default function GiftDeliveryDeadlineForm({gameId,endpoint,disabled=false}:{gameId:string;endpoint:string;disabled?:boolean}) {
  const [status,setStatus]=useState<GiftDeliveryStatus|null>(null),[date,setDate]=useState(''),[busy,setBusy]=useState(false),[stale,setStale]=useState(false);
  const [message,setMessage]=useState(''),[error,setError]=useState('');
  const running=useRef(false),mounted=useRef(true);
  const load=useCallback(async(signal?:AbortSignal)=>{
    if(running.current)return;running.current=true;setBusy(true);
    try {const next=await requestJson(endpoint,parseGiftDelivery,{signal});if(next.gameId!==gameId)throw new Error('Scadenza regalo non disponibile.');if(!signal?.aborted&&mounted.current){setStatus(next);setDate(localDate(next.deadline));setStale(false);setError('');setMessage('');}}
    catch(e){if(!signal?.aborted&&mounted.current){setError(e instanceof Error?e.message:'Caricamento non riuscito.');setStale(true);}}
    finally{running.current=false;if(!signal?.aborted&&mounted.current)setBusy(false);}
  },[endpoint,gameId]);
  useEffect(()=>{mounted.current=true;const ctrl=new AbortController(),timer=setTimeout(()=>void load(ctrl.signal),0);return()=>{mounted.current=false;clearTimeout(timer);ctrl.abort();};},[load]);
  async function save(event:React.FormEvent) {
    event.preventDefault();if(!status||disabled||running.current||stale)return;
    running.current=true;setBusy(true);setError('');setMessage('');
    try {const next=await requestJson(endpoint,parseGiftDelivery,{method:'POST',body:JSON.stringify({revision:status.revision,requestId:crypto.randomUUID(),deadline:date?new Date(date).toISOString():null})});if(next.gameId!==gameId)throw new Error('Scadenza regalo non disponibile.');if(mounted.current){setStatus(next);setDate(localDate(next.deadline));setMessage('Scadenza salvata.');}}
    catch(e){if(mounted.current){setError(e instanceof Error?e.message:'Salvataggio non riuscito.');setStale(true);}}
    finally{running.current=false;if(mounted.current)setBusy(false);}
  }
  return <Stack component="form" spacing={1.5} onSubmit={event=>void save(event)} data-delivery-preview-editor={gameId} aria-busy={busy}>
    <Typography component="h3" variant="h6" sx={{fontWeight:800}}>Consegna regalo</Typography>
    <TextField type="datetime-local" label="Termine consegna regalo (ora del dispositivo)" value={date} onChange={event=>{setDate(event.target.value);setMessage('');}} disabled={disabled||busy||stale||!status} slotProps={{inputLabel:{shrink:true}}}/>
    <Button type="submit" variant="contained" sx={{...fantaPrimaryButtonSx,alignSelf:{xs:'stretch',sm:'flex-start'},minHeight:44}} disabled={disabled||busy||stale||!status}>{busy?status?'Salvataggio…':'Caricamento…':'Salva scadenza'}</Button>
    {message&&<Alert severity="success" role="status">{message}</Alert>}{error&&<Alert severity="error" action={<Button color="inherit" disabled={disabled||busy} onClick={()=>void load()}>Aggiorna</Button>}>{error}</Alert>}
  </Stack>;
}
