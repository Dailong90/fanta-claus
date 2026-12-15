'use client';
import { useMemo, useState } from 'react';
import { Alert, Box, Button, Checkbox, FormControlLabel, Stack, Tab, Tabs, TextField, Typography } from '@mui/material';
import { requestJson } from '@/lib/clientApi';
import { parseRulesRegistry, type OfficialRule, type RulesRegistry } from '@/lib/gift-registry-contracts';

const kinds = ['category','malus','special'] as const;
const labels = ['Categorie regalo','Malus','Speciali'];
const keyFrom = (label: string, rules: OfficialRule[]) => {
  const base = label.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,32) || 'nuova-voce';
  let key=base, n=2; while(rules.some(r=>r.key===key)) key=`${base}-${n++}`; return key;
};

export default function RulesAdmin({ initial }: { initial: RulesRegistry }) {
  const [server, setServer] = useState(initial), [draft, setDraft] = useState(initial.rules);
  const [tab, setTab] = useState(0), [busy, setBusy] = useState(false), [error, setError] = useState(''), [saved, setSaved] = useState('');
  const dirty = JSON.stringify(draft)!==JSON.stringify(server.rules);
  const active = useMemo(()=>draft.filter(r=>r.kind===kinds[tab]).sort((a,b)=>a.order-b.order),[draft,tab]);
  const locked = server.exchangeStarted;
  const immutable = locked || server.published;
  const valid = draft.every(r=>r.label.trim().length>0 && r.label.length<=100 && r.description.trim().length>0 && r.description.length<=400
    && (r.points===null || (Number.isFinite(r.points)&&Math.abs(r.points)<=999999)) && (r.kind==='special'||r.points!==null)
    && (r.threshold===null || (Number.isInteger(r.threshold)&&r.threshold>0&&r.threshold<=100)) && Number.isInteger(r.order)&&r.order>=0&&r.order<=999)
    && new Set(draft.map(r=>r.key)).size===draft.length;
  function change(key: string, update: Partial<OfficialRule>) { setDraft(current=>current.map(r=>r.key===key?{...r,...update}:r)); setSaved(''); }
  function add() {
    const kind=kinds[tab]; if(kind==='special'||immutable) return;
    const label=kind==='category'?'Nuova categoria':'Nuovo malus';
    const same=draft.filter(r=>r.kind===kind);
    setDraft(current=>[...current,{key:keyFrom(label,current),kind,label,description:'',points:null,threshold:null,active:false,order:Math.max(-1,...same.map(r=>r.order))+1}]);
    setSaved('');
  }
  async function save() {
    if(busy||!dirty||!valid)return;
    setBusy(true);setError('');setSaved('');
    try { const next=await requestJson('/api/admin/gift-rules',parseRulesRegistry,{method:'PUT',body:JSON.stringify({revision:server.revision,rules:draft})}); setServer(next);setDraft(next.rules);setSaved('Regolamento salvato.'); }
    catch(reason){setError(reason instanceof Error?reason.message:'Salvataggio non riuscito.');}
    finally{setBusy(false);}
  }
  function cancel(){ if(dirty&&!window.confirm('Annullare tutte le modifiche?'))return;setDraft(server.rules);setError('');setSaved(''); }
  return <Stack spacing={2}>
    <Tabs value={tab} onChange={(_,value)=>setTab(value)} variant="fullWidth" aria-label="Sezioni del regolamento">
      {labels.map((label,i)=><Tab key={label} label={label} id={`rules-tab-${i}`} aria-controls={`rules-panel-${i}`}/>) }
    </Tabs>
    <Stack id={`rules-panel-${tab}`} role="tabpanel" aria-labelledby={`rules-tab-${tab}`} spacing={1.5}>
      {active.map(rule=><Box key={rule.key} sx={{p:1.5,border:'1px solid',borderColor:'divider',borderRadius:2}}>
        <Stack direction={{xs:'column',sm:'row'}} gap={1} alignItems={{sm:'flex-start'}}>
          <TextField label="Nome" value={rule.label} onChange={e=>change(rule.key,{label:e.target.value})} disabled={immutable} size="small" fullWidth/>
          <TextField label="Ordine" type="number" value={rule.order} onChange={e=>change(rule.key,{order:Number(e.target.value)})} disabled={immutable} size="small" sx={{width:{xs:'100%',sm:110}}}/>
          <FormControlLabel sx={{whiteSpace:'nowrap',ml:{sm:0}}} control={<Checkbox checked={rule.active} onChange={e=>change(rule.key,{active:e.target.checked})} disabled={immutable}/>} label="Attivo"/>
        </Stack>
        <TextField label="Descrizione" value={rule.description} onChange={e=>change(rule.key,{description:e.target.value})} disabled={immutable} size="small" fullWidth multiline minRows={2} sx={{mt:1.25}}/>
        <Stack direction={{xs:'column',sm:'row'}} gap={1} mt={1.25}>
          <TextField label={rule.kind==='special'?'Valore numerico':'Punti'} type="number" value={rule.points ?? ''} onChange={e=>change(rule.key,{points:e.target.value===''?null:Number(e.target.value)})} inputProps={{step:'0.1'}} disabled={server.published} size="small" sx={{width:{xs:'100%',sm:180}}}/>
          {rule.key==='clones' && <TextField label="Soglia" type="number" value={rule.threshold ?? ''} onChange={e=>change(rule.key,{threshold:e.target.value===''?null:Number(e.target.value)})} inputProps={{step:1,min:1,max:100}} disabled={server.published} size="small" sx={{width:{xs:'100%',sm:180}}}/>}
        </Stack>
      </Box>)}
      {active.length===0&&<Typography color="text.secondary">Nessuna voce.</Typography>}
      {tab<2&&<Button variant="outlined" onClick={add} disabled={immutable} sx={{alignSelf:'flex-start'}}>Aggiungi voce</Button>}
    </Stack>
    {locked&&<Typography variant="body2" color="text.secondary">Le modifiche ai nomi, alle descrizioni, allo stato e all’ordine sono bloccate dopo la prima registrazione.</Typography>}
    {server.published&&<Alert severity="info">Il regolamento è pubblicato e non può essere modificato.</Alert>}
    {error&&<Alert severity="error">{error}</Alert>}{saved&&<Alert severity="success" role="status">{saved}</Alert>}
    <Stack direction="row" justifyContent="flex-end" gap={1}>
      <Button onClick={cancel} disabled={!dirty||busy}>Annulla modifiche</Button>
      <Button variant="contained" onClick={()=>void save()} disabled={!dirty||!valid||busy||server.published}>{busy?'Salvataggio…':'Salva regolamento'}</Button>
    </Stack>
  </Stack>;
}
