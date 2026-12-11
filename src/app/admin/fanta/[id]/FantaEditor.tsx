'use client';
import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Alert, Box, Button, Checkbox, Chip, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, MenuItem, Stack, Tab, Tabs, TextField, Typography } from '@mui/material';
import AvatarImage from '@/components/AvatarImage';
import { requestJson } from '@/lib/clientApi';
import { FANTA_PHASES, FANTA_REOPEN_PHASES, parseFanta, points, type Fanta, type FantaAction, type FantaCategory, type FantaAward } from '@/lib/fanta-contracts';
import { useHydrated } from '@/lib/useHydrated';
import { giftPoints } from '@/lib/fanta-scoring';

type Mutate = (action: FantaAction, payload?: Record<string,unknown>) => Promise<boolean>;
const tabs = ['Squadre','Regali fatti','Categorie','Votazioni','Classifica','Calendario'];
const previousPhases={setup:'Preparazione',teams:'Squadre aperte',votes:'Votazioni aperte',closed:'Votazioni chiuse',published:'Classifica pubblicata',waiting_votes:'Attesa votazioni'};
const fullName = (p: {firstName:string;lastName:string}) => `${p.firstName} ${p.lastName}`;
function localDate(iso: string) { const d = new Date(iso); return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16); }
const integerInput = { min:-100000,max:100000,step:1 };
export default function FantaEditor({ initial, votingPreview=false }: { initial: Fanta; votingPreview?:boolean }) {
  const [sim,setSim] = useState(initial); const [tab,setTab] = useState(0); const [person,setPerson] = useState(initial.participants[0]?.id ?? '');
  const [saving,setSaving] = useState(false); const [error,setError] = useState(''); const [status,setStatus] = useState(''); const [stale,setStale] = useState(false);
  const [remove,setRemove] = useState(false); const [confirmation,setConfirmation] = useState('');
  const inFlight = useRef(false); const hydrated = useHydrated(); const router = useRouter();
  const busy = saving || !hydrated; const disabled = busy || stale || sim.phase==='published'; const path = `/api/admin/fanta/${sim.id}`;
  const mutate: Mutate = async (action,payload={}) => {
    if (inFlight.current || busy || stale || sim.phase==='published'&&action!=='phase') return false;
    inFlight.current=true; setSaving(true); setError(''); setStatus('');
    try { setSim(await requestJson(path,parseFanta,{method:'PATCH',body:JSON.stringify({revision:sim.revision,action,payload})})); setStatus('Salvato.'); if(votingPreview)router.refresh(); return true; }
    catch(e) { setError(e instanceof Error?e.message:'Salvataggio non riuscito.'); setStale(true); return false; }
    finally { inFlight.current=false;setSaving(false); }
  };
  async function reload() {
    if (inFlight.current) return;inFlight.current=true;setSaving(true);setError('');setStatus('');
    try { setSim(await requestJson(path,parseFanta));setStale(false);setStatus('Stato aggiornato.'); }
    catch(e) {setError(e instanceof Error?e.message:'Caricamento non riuscito.');setStale(true);}
    finally{inFlight.current=false;setSaving(false);}
  }
  async function deleteTrial() {
    if (inFlight.current || busy || confirmation!==sim.name) return;inFlight.current=true;setSaving(true);setError('');
    try { await requestJson(path,()=>undefined,{method:'DELETE',body:JSON.stringify({revision:sim.revision,confirmation})});router.replace('/admin/fanta');router.refresh(); }
    catch(e){setError(e instanceof Error?e.message:'Eliminazione non riuscita.');setStale(true);setRemove(false);setSaving(false);inFlight.current=false;}
  }
  const names = new Map(sim.participants.map(p=>[p.id,fullName(p)]));
  const confirmed=sim.ballots.some(b=>b.voterId===person);
  const ballot=sim.awards.map(a=>({code:a.code,targetId:sim.votes.find(v=>v.voterId===person&&v.code===a.code)?.targetId}));
  return <Stack spacing={3}>
    <Link href="/admin/fanta">Simulazioni Fanta</Link>
    <Stack direction="row" gap={1} flexWrap="wrap" alignItems="center">
      <Chip label={(votingPreview?FANTA_PHASES:previousPhases)[sim.phase]}/><Chip label={`${sim.participants.length} iscritti`}/>
      <Typography>{new Date(sim.now).toLocaleString('it-IT')}</Typography>
      <Button disabled={busy} onClick={()=>void reload()}>Aggiorna</Button>
    </Stack>
    {votingPreview&&<TextField select label="Fase" value={sim.phase} disabled={busy||stale} onChange={e=>void mutate('phase',{phase:e.target.value})} sx={{width:{xs:'100%',sm:280}}}>
      {FANTA_REOPEN_PHASES.map(phase=><MenuItem key={phase} value={phase}>{FANTA_PHASES[phase]}</MenuItem>)}
      {sim.phase==='published'&&<MenuItem value="published" disabled>{FANTA_PHASES.published}</MenuItem>}
    </TextField>}
    {error && <Alert severity="error" action={<Button color="inherit" disabled={busy} onClick={()=>void reload()}>Aggiorna</Button>}>{error}</Alert>}
    <Typography role="status" aria-live="polite">{saving?'Salvataggio…':status}</Typography>
    <Tabs value={tab} onChange={(_,v:number)=>setTab(v)} variant="scrollable" scrollButtons="auto" aria-label="Simulazione Fanta">
      {tabs.map((label,i)=><Tab key={label} label={label} id={`fanta-tab-${i}`} aria-controls={`fanta-panel-${i}`}/>)}</Tabs>
    <Box role="tabpanel" id={`fanta-panel-${tab}`} aria-labelledby={`fanta-tab-${tab}`}>
      {(tab===0 || tab===1&&!votingPreview || tab===3) && <TextField select fullWidth label={tab===0?'Squadra di':tab===1?'Regalo fatto da':'Vota come'} value={person} disabled={busy} onChange={e=>setPerson(e.target.value)} sx={{mb:3}}>
        {sim.participants.map(p=><MenuItem key={p.id} value={p.id}>{fullName(p)}</MenuItem>)}
      </TextField>}
      {tab===0 && <TeamEditor sim={sim} person={person} disabled={disabled || sim.phase!=='teams'} mutate={mutate}/>}
      {tab===1 && <GiftEditor key={`${person}:${sim.revision}`} sim={sim} person={person} disabled={disabled} mutate={mutate} onPerson={setPerson} scoringPreview={votingPreview}/>}
      {tab===2 && <Stack spacing={2}>
        {sim.categories.map(c=><PointsEditor key={`${c.id}:${sim.revision}`} item={c} disabled={disabled} save={p=>mutate('category',{id:c.id,...p})} remove={()=>mutate('delete_category',{id:c.id})}/>)}
        <PointsEditor key={`new:${sim.revision}`} disabled={disabled} save={p=>mutate('category',{id:null,...p})}/>
      </Stack>}
      {tab===3 && <Stack spacing={3}>
        {sim.awards.map(award=><Stack key={`${award.code}:${sim.revision}`} spacing={2}>
          <PointsEditor item={award} disabled={disabled} save={p=>mutate('award',{code:award.code,...p})}/>
          <TextField select label={award.label} value={sim.votes.find(v=>v.voterId===person && v.code===award.code)?.targetId ?? ''} disabled={disabled || confirmed || sim.phase!=='votes'} onChange={e=>void mutate('vote',{voterId:person,code:award.code,targetId:e.target.value})}>
            <MenuItem value="" disabled>Seleziona</MenuItem>{sim.participants.filter(p=>p.id!==person).map(p=><MenuItem key={p.id} value={p.id}>{fullName(p)}</MenuItem>)}
          </TextField>
        </Stack>)}
        {votingPreview&&(confirmed?<Typography role="status">Voti confermati</Typography>:<Button variant="contained" disabled={disabled||sim.phase!=='votes'||ballot.some(v=>!v.targetId)} onClick={()=>void mutate('ballot',{voterId:person,votes:ballot})}>Conferma voti</Button>)}
        {votingPreview&&sim.phase==='votes'&&<Button component={Link} href={`/profilo/votazioni?prova=${sim.id}`} variant="outlined">Apri anteprima votazione</Button>}
      </Stack>}
      {tab===4 && <Stack spacing={3}>
        {sim.scores.teams.length===0 && <Typography>Nessuna squadra</Typography>}
        {sim.scores.teams.map(team=><Box key={team.ownerId} sx={{borderBottom:1,borderColor:'divider',pb:2}}>
          <Stack direction="row" gap={2} justifyContent="space-between"><Typography fontWeight={700}>{names.get(team.ownerId)}</Typography><Typography fontWeight={700}>{points(team.points)}</Typography></Stack>
          {team.members.map(m=><Stack key={m.id} direction="row" gap={1} justifyContent="space-between"><Typography>{names.get(m.id)}{m.captain?' · Capitano ×1,5':''}</Typography><Typography>{points(m.points)}</Typography></Stack>)}
        </Box>)}
        {sim.awards.map(a=><Box key={a.code}><Typography fontWeight={700}>{a.label}</Typography>{sim.scores.winners.filter(w=>w.code===a.code).map(w=><Typography key={w.participantId}>{names.get(w.participantId)} · {w.votes} voti · {points(w.points)} punti</Typography>)}</Box>)}
        <Button variant="contained" disabled={disabled || sim.phase!=='closed'} onClick={()=>void mutate('publish')}>Pubblica classifica simulata</Button>
      </Stack>}
      {tab===5 && <Calendar key={sim.revision} sim={sim} disabled={disabled} mutate={mutate}/>}
    </Box>
    <Stack direction="row" gap={1.5} flexWrap="wrap">
      <Button variant="outlined" disabled={disabled || sim.phase!=='teams' || sim.teams.length>0} onClick={()=>void mutate('generate_teams')}>Genera squadre</Button>
      <Button variant="outlined" disabled={disabled || sim.gifts.length>0 || !sim.categories.length} onClick={()=>void mutate('generate_gifts')}>Genera regali</Button>
      <Button variant="outlined" disabled={disabled || sim.phase!=='votes' || sim.votes.length>0} onClick={()=>void mutate('generate_votes')}>Genera voti</Button>
      {!votingPreview&&<>
        <Button disabled={disabled || Date.parse(sim.now)>=Date.parse(sim.teamClosesAt)} onClick={()=>void mutate('clock',{now:sim.teamClosesAt})}>Chiudi squadre</Button>
        <Button disabled={disabled || Date.parse(sim.now)>=Date.parse(sim.votingClosesAt)} onClick={()=>void mutate('clock',{now:sim.votingClosesAt})}>Chiudi votazioni</Button>
      </>}
    </Stack>
    <Button color="error" disabled={busy || stale} onClick={()=>{setConfirmation('');setRemove(true);}}>Elimina simulazione</Button>
    <Dialog open={remove} onClose={()=>{if(!busy)setRemove(false);}} aria-labelledby="delete-fanta-title">
      <DialogTitle id="delete-fanta-title">Elimina {sim.name}</DialogTitle>
      <DialogContent><TextField autoFocus fullWidth label="Conferma nome simulazione" value={confirmation} onChange={e=>setConfirmation(e.target.value)} disabled={busy} sx={{mt:1}}/></DialogContent>
      <DialogActions><Button disabled={busy} onClick={()=>setRemove(false)}>Annulla</Button><Button color="error" disabled={busy || confirmation!==sim.name} onClick={()=>void deleteTrial()}>Conferma eliminazione</Button></DialogActions>
    </Dialog>
  </Stack>;
}
function TeamEditor({sim,person,disabled,mutate}:{sim:Fanta;person:string;disabled:boolean;mutate:Mutate}) {
  const team=sim.teams.find(t=>t.ownerId===person);const members=team?.members ?? [];const captain=team?.captainId ?? null;
  const save=(next:string[],c:string|null)=>mutate('team',{ownerId:person,members:next,captainId:c});
  const people=[...sim.participants].filter(p=>p.id!==person).sort((a,b)=>a.lastName.localeCompare(b.lastName,'it')||a.firstName.localeCompare(b.firstName,'it'));
  return <Stack spacing={2}>
    <Typography>{members.length}/7 in squadra</Typography>
    <Box sx={{display:'grid',gridTemplateColumns:{xs:'1fr',sm:'1fr 1fr'},gap:1}}>
      {people.map(p=><FormControlLabel key={p.id} sx={{m:0,minHeight:44,minWidth:0}} label={<Stack direction="row" spacing={1} alignItems="center" sx={{minWidth:0}}><AvatarImage avatarId={p.avatarId} size={32} alt=""/><Typography sx={{overflowWrap:'anywhere'}}>{fullName(p)}</Typography></Stack>} control={<Checkbox checked={members.includes(p.id)} disabled={disabled||(!members.includes(p.id)&&members.length>=7)} onChange={(_,checked)=>void save(checked?[...members,p.id]:members.filter(id=>id!==p.id),captain===p.id?null:captain)}/>}/>)}
    </Box>
    <TextField select label="Capitano" value={captain??''} disabled={disabled||!members.length} onChange={e=>void save(members,e.target.value)}>
      <MenuItem value="" disabled>Seleziona</MenuItem>{people.filter(p=>members.includes(p.id)).map(p=><MenuItem key={p.id} value={p.id}>{fullName(p)}</MenuItem>)}
    </TextField>
    <Button variant="contained" disabled={disabled} onClick={()=>void save(members,captain)}>Salva squadra</Button>
  </Stack>;
}
function GiftEditor({sim,person,disabled,mutate,onPerson,scoringPreview}:{sim:Fanta;person:string;disabled:boolean;mutate:Mutate;onPerson:(id:string)=>void;scoringPreview:boolean}) {
  const gift=sim.gifts.find(g=>g.giverId===person);const [selected,setSelected]=useState(gift?.categoryIds ?? []);const [bonus,setBonus]=useState(String(gift?.bonus ?? 0));
  const total=giftPoints(sim.categories.filter(c=>selected.includes(c.id)),Number(bonus));
  const effective=sim.categories.filter(c=>selected.includes(c.id)).sort((a,b)=>b.points-a.points||a.label.localeCompare(b.label))[0];
  return <Stack component="form" spacing={2} onSubmit={e=>{e.preventDefault();void mutate('gift',{giverId:person,categoryIds:selected,bonus:Number(bonus)});}}>
    {scoringPreview&&<Stack direction="row" gap={2} alignItems="center">
      <TextField select fullWidth label="Regalo fatto da" value={person} disabled={disabled} onChange={e=>onPerson(e.target.value)}>
        {sim.participants.map(p=><MenuItem key={p.id} value={p.id}>{fullName(p)}</MenuItem>)}
      </TextField>
      <Typography component="output" aria-label="Punteggio regalo" aria-live="polite" sx={{flexShrink:0,fontSize:{xs:24,sm:32},fontWeight:900,color:total<0?'error.dark':'success.dark',fontVariantNumeric:'tabular-nums'}}>{selected.length&&Number.isFinite(total)?points(total):'—'} <Box component="span" sx={{fontSize:14}}>punti</Box></Typography>
    </Stack>}
    <Box sx={{display:'grid',gridTemplateColumns:{xs:'1fr',sm:'1fr 1fr'},gap:1}}>{sim.categories.map(c=><FormControlLabel key={c.id} label={`${c.label} · ${points(c.points)}`} control={<Checkbox disabled={disabled} checked={selected.includes(c.id)} onChange={(_,checked)=>setSelected(checked?[...selected,c.id]:selected.filter(id=>id!==c.id))}/>}/>)}</Box>
    {!scoringPreview&&effective&&<Chip sx={{alignSelf:'flex-start',maxWidth:'100%',height:'auto','& .MuiChip-label':{whiteSpace:'normal',py:1}}} label={`${effective.label} · ${points(effective.points)}`}/>}
    <TextField label="Bonus / malus" type="number" value={bonus} required disabled={disabled} slotProps={{htmlInput:integerInput}} onChange={e=>setBonus(e.target.value)}/>
    <Button type="submit" variant="contained" disabled={disabled || !selected.length}>Salva regalo fatto</Button>
  </Stack>;
}
function PointsEditor({item,disabled,save,remove}:{item?:FantaCategory|FantaAward;disabled:boolean;save:(p:{label:string;points:number})=>Promise<boolean>;remove?:()=>Promise<boolean>}) {
  const [label,setLabel]=useState(item?.label ?? '');const [value,setValue]=useState(String(item?.points ?? 0));
  return <Stack component="form" aria-label={item?.label ?? 'Nuova categoria'} spacing={1.5} onSubmit={e=>{e.preventDefault();void save({label:label.trim(),points:Number(value)});}} sx={{borderBottom:1,borderColor:'divider',pb:2}}>
    <Stack direction={{xs:'column',sm:'row'}} gap={1.5}>
      <TextField fullWidth required label={item?'Nome':'Nuova categoria'} value={label} disabled={disabled} onChange={e=>setLabel(e.target.value)} slotProps={{htmlInput:{maxLength:100}}}/>
      <TextField required label="Punti" type="number" value={value} disabled={disabled} slotProps={{htmlInput:integerInput}} onChange={e=>setValue(e.target.value)} sx={{minWidth:100}}/>
    </Stack><Stack direction="row" gap={1}><Button type="submit" disabled={disabled || !label.trim()}>{item?'Salva':'Aggiungi categoria'}</Button>{remove && <Button color="error" disabled={disabled} onClick={()=>void remove()}>Elimina categoria</Button>}</Stack>
  </Stack>;
}
function Calendar({sim,disabled,mutate}:{sim:Fanta;disabled:boolean;mutate:Mutate}) {
  const [now,setNow]=useState(localDate(sim.now));const [opens,setOpens]=useState(localDate(sim.teamOpensAt));const [closes,setCloses]=useState(localDate(sim.teamClosesAt));const [end,setEnd]=useState(localDate(sim.votingClosesAt));
  const fields={type:'datetime-local',required:true,disabled,slotProps:{inputLabel:{shrink:true}}} as const;
  return <Stack spacing={3}>
    <Stack component="form" spacing={2} onSubmit={e=>{e.preventDefault();void mutate('clock',{now:new Date(now).toISOString()});}}><TextField {...fields} label="Tempo simulato" value={now} onChange={e=>setNow(e.target.value)}/><Button type="submit" disabled={disabled}>Avanza tempo</Button></Stack>
    <Stack component="form" spacing={2} onSubmit={e=>{e.preventDefault();void mutate('schedule',{teamOpensAt:new Date(opens).toISOString(),teamClosesAt:new Date(closes).toISOString(),votingClosesAt:new Date(end).toISOString()});}}>
      <TextField {...fields} disabled={disabled || !!sim.teams.length || !!sim.votes.length} label="Apertura squadre" value={opens} onChange={e=>setOpens(e.target.value)}/>
      <TextField {...fields} disabled={disabled || !!sim.teams.length || !!sim.votes.length} label="Chiusura squadre" value={closes} onChange={e=>setCloses(e.target.value)}/>
      <TextField {...fields} disabled={disabled || !!sim.teams.length || !!sim.votes.length} label="Chiusura votazioni" value={end} onChange={e=>setEnd(e.target.value)}/>
      <Button type="submit" disabled={disabled || !!sim.teams.length || !!sim.votes.length}>Salva calendario</Button>
    </Stack>
  </Stack>;
}
