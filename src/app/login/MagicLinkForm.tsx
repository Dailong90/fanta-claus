"use client";
import { useState } from "react";
import Link from 'next/link';
import { Alert, Button, FormControlLabel, Radio, RadioGroup, Stack, TextField, Typography } from "@mui/material";
import { requestJson } from "@/lib/clientApi";
import { isObject } from "@/lib/contracts";
import { useHydrated } from '@/lib/useHydrated';
export default function MagicLinkForm({ registrationsOpen, invalidLink, register = false }: { registrationsOpen:boolean;invalidLink:boolean;register?:boolean }) {
  const [email,setEmail]=useState('');const [intent,setIntent]=useState(register && registrationsOpen?'register':'login');
  const [saving,setBusy]=useState(false);const [message,setMessage]=useState('');const [error,setError]=useState(invalidLink?'Link scaduto o non valido. Richiedine uno nuovo.':'');
  const hydrated=useHydrated();const busy=saving || !hydrated;
  async function submit(e:React.FormEvent){e.preventDefault();if(busy)return;setBusy(true);setMessage('');setError('');
    try{const msg=await requestJson('/api/auth/magic-link',v=>{if(!isObject(v)||v.ok!==true||typeof v.message!=='string')throw new Error('Risposta non valida.');return v.message;},{method:'POST',body:JSON.stringify({email,intent})});setMessage(msg);}catch(e){setError(e instanceof Error?e.message:'Invio non riuscito.');}finally{setBusy(false);}}
  return <Stack component="form" onSubmit={submit} spacing={2.5}>
    <RadioGroup aria-label="Tipo di accesso" value={intent} onChange={e=>{setIntent(e.target.value);setMessage('');}} sx={{gap:.5}}>
      <FormControlLabel value="login" control={<Radio disabled={busy}/>} label="Ho già un account"/><FormControlLabel value="register" control={<Radio disabled={busy || !registrationsOpen}/>} label="Crea un nuovo account"/>
    </RadioGroup>
    {!registrationsOpen && <Typography variant="body2" color="text.secondary">Nuove iscrizioni chiuse</Typography>}
    <TextField type="email" label="Email" autoComplete="email" autoCapitalize="none" required value={email} onChange={e=>setEmail(e.target.value)} disabled={busy} slotProps={{htmlInput:{maxLength:254}}}/>
    <Button type="submit" variant="contained" size="large" disabled={busy}>{!hydrated?'Caricamento…':saving?'Invio in corso…':'Invia link di accesso'}</Button>
    <Button component={Link} href="/login" color="inherit">Accedi con password</Button>
    {message && <Alert severity="success" role="status">{message}</Alert>}{error && <Alert severity="error">{error}</Alert>}
  </Stack>;
}
