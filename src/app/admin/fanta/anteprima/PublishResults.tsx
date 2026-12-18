'use client';
import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {Alert,Button,Dialog,DialogActions,DialogTitle,Stack} from '@mui/material';
import {requestJson} from '@/lib/clientApi';

export default function PublishResults({published}:{published:boolean}){
  const [open,setOpen]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const router=useRouter();
  async function publish(){
    setBusy(true);setError('');
    try{
      await requestJson('/api/admin/fanta-official/publication',value=>{
        if(typeof value!=='object'||value===null||!('published' in value)||value.published!==true)throw new Error('Pubblicazione non riuscita.');
        return value;
      },{method:'POST',body:'{}'});
      setOpen(false);router.refresh();
    }catch(e){setError(e instanceof Error?e.message:'Pubblicazione non riuscita.');}finally{setBusy(false);}
  }
  if(published)return <Alert severity="success">Risultati pubblicati</Alert>;
  return <Stack spacing={1} alignItems="flex-start">
    <Button variant="contained" onClick={()=>setOpen(true)}>Pubblica risultati</Button>
    <Dialog open={open} onClose={()=>!busy&&setOpen(false)} aria-labelledby="publish-title">
      <DialogTitle id="publish-title">Pubblicare risultati e Secret Santa?</DialogTitle>
      {error&&<Alert severity="error">{error}</Alert>}
      <DialogActions><Button disabled={busy} onClick={()=>setOpen(false)}>Annulla</Button><Button disabled={busy} variant="contained" onClick={()=>void publish()}>{busy?'Pubblicazione…':'Pubblica'}</Button></DialogActions>
    </Dialog>
  </Stack>;
}
