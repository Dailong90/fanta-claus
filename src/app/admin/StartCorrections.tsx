'use client';
import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {Alert,Button,Dialog,DialogActions,DialogTitle,Stack} from '@mui/material';
import {requestJson} from '@/lib/clientApi';

export default function StartCorrections(){
  const [open,setOpen]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const router=useRouter();
  async function start(){setBusy(true);setError('');try{
    await requestJson('/api/admin/fanta-official/corrections',value=>{
      if(typeof value!=='object'||value===null||!('corrections' in value)||value.corrections!==true)throw new Error('Operazione non riuscita.');
      return value;
    },{method:'POST',body:'{}'});setOpen(false);router.refresh();
  }catch(e){setError(e instanceof Error?e.message:'Operazione non riuscita.');}finally{setBusy(false);}}
  return <Stack alignItems="flex-start"><Button variant="outlined" onClick={()=>setOpen(true)}>Avvia correzioni</Button>
    <Dialog open={open} onClose={()=>!busy&&setOpen(false)} aria-labelledby="corrections-title">
      <DialogTitle id="corrections-title">Nascondere la classifica e avviare le correzioni?</DialogTitle>
      {error&&<Alert severity="error">{error}</Alert>}
      <DialogActions><Button disabled={busy} onClick={()=>setOpen(false)}>Annulla</Button><Button disabled={busy} variant="contained" onClick={()=>void start()}>{busy?'Attendere…':'Avvia correzioni'}</Button></DialogActions>
    </Dialog>
  </Stack>;
}
