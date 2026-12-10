'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {Alert,Button,Stack} from '@mui/material';
import {requestJson} from '@/lib/clientApi';
import {parseGiftDelivery,type GiftDeliveryStatus} from '@/lib/gift-delivery-contracts';
import GiftDeliveryCountdown from './GiftDeliveryCountdown';
export default function GiftDeliveryPreview({initial,endpoint}:{initial:GiftDeliveryStatus;endpoint:string}) {
  const [status,setStatus]=useState(initial),[error,setError]=useState('');
  const readGeneration=useRef(0),mounted=useRef(true);
  const refresh=useCallback(async(signal?:AbortSignal)=>{
    const request=++readGeneration.current;
    try{const next=await requestJson(endpoint,parseGiftDelivery,{signal});if(next.gameId!==initial.gameId)throw new Error('Scadenza regalo non disponibile.');if(!signal?.aborted&&mounted.current&&request===readGeneration.current){setStatus(previous=>next.revision>=previous.revision?next:previous);setError('');}}
    catch(e){if(!signal?.aborted&&mounted.current&&request===readGeneration.current)setError(e instanceof Error?e.message:'Aggiornamento non riuscito.');}
  },[endpoint,initial.gameId]);
  useEffect(()=>{readGeneration.current++;mounted.current=true;const ctrl=new AbortController(),startup=setTimeout(()=>void refresh(ctrl.signal),0),interval=setInterval(()=>{if(document.visibilityState==='visible')void refresh(ctrl.signal);},30000);const focus=()=>void refresh(ctrl.signal);window.addEventListener('focus',focus);return()=>{mounted.current=false;ctrl.abort();clearTimeout(startup);clearInterval(interval);window.removeEventListener('focus',focus);};},[refresh]);
  return <Stack spacing={1} data-delivery-game={status.gameId}><GiftDeliveryCountdown key={status.now} deadline={status.deadline} clock={{now:status.now,frozen:status.frozen}}/>{error&&<Alert severity="error" action={<Button color="inherit" onClick={()=>void refresh()}>Aggiorna</Button>}>{error}</Alert>}</Stack>;
}
