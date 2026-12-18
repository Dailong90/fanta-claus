'use client';
import {useState} from 'react';
import {Alert,Button,Stack,Typography} from '@mui/material';
import {requestJson} from '@/lib/clientApi';
import {parseOfficialScoreStatus,type OfficialScoreStatus} from '@/lib/official-scoring-contracts';
export default function OfficialScoreAdmin({initial,canPreview}:{initial:OfficialScoreStatus;canPreview:boolean}){
  const [status,setStatus]=useState(initial),[busy,setBusy]=useState(false),[error,setError]=useState('');
  async function calculate(){if(busy)return;setBusy(true);setError('');try{setStatus(await requestJson('/api/admin/fanta-official/score',parseOfficialScoreStatus,{method:'POST',body:'{}'}));}catch(e){setError(e instanceof Error?e.message:'Calcolo non riuscito.');}finally{setBusy(false);}}
  return <Stack component="section" spacing={1}>
    <Typography component="h3" variant="h6">Punteggi</Typography>
    {status.calculated&&<Typography role="status">{status.current?'Calcolo completato':'Da ricalcolare'}</Typography>}
    {error&&<Alert severity="error">{error}</Alert>}
    <Button variant="outlined" disabled={busy} onClick={()=>void calculate()} sx={{alignSelf:'flex-start'}}>{busy?'Calcolo…':status.calculated?'Ricalcola punteggi':'Calcola punteggi'}</Button>
    {canPreview&&<Button href="/admin/fanta/anteprima" variant="outlined" sx={{alignSelf:'flex-start'}}>Anteprima risultati</Button>}
  </Stack>;
}
