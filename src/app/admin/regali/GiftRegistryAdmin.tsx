'use client';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Avatar, Box, Button, Checkbox, Chip, Divider, FormControl, FormControlLabel, FormLabel, LinearProgress, MenuItem, Radio, RadioGroup, Stack, TextField, Typography } from '@mui/material';
import AvatarImage from '@/components/AvatarImage';
import { requestJson } from '@/lib/clientApi';
import { parseGiftRegistry, type GiftRegistry } from '@/lib/gift-registry-contracts';

type Filter = 'all' | 'pending' | 'registered';
const EMPTY = { delivery: '' as ''|'delivered'|'not_delivered', categoryKey: '', notes: '', malusKeys: [] as string[], manualSpecialKeys: [] as string[], confirmMissing: false };
const ids = (a: string[], key: string) => a.includes(key) ? a.filter(x => x !== key) : [...a, key];

export default function GiftRegistryAdmin({ initial }: { initial: GiftRegistry }) {
  const [registry, setRegistry] = useState(initial), [selected, setSelected] = useState<string|null>(null);
  const [filter, setFilter] = useState<Filter>('all'), [search, setSearch] = useState(''), [busy, setBusy] = useState(false);
  const [error, setError] = useState(''), [conflict, setConflict] = useState(false), [saved, setSaved] = useState(''), [form, setForm] = useState(EMPTY);
  const records = useMemo(() => new Map(registry.gifts.map(g => [g.giverId,g])), [registry.gifts]);
  const person = registry.participants.find(p => p.id === selected);
  const base = selected ? records.get(selected) : undefined;
  const isDirty = selected !== null && JSON.stringify(form) !== JSON.stringify(base ? { delivery: base.delivery, categoryKey: base.categoryKey ?? '', notes: base.notes, malusKeys: base.malusKeys, manualSpecialKeys: base.manualSpecialKeys, confirmMissing: base.delivery === 'not_delivered' } : EMPTY);
  const registered = registry.gifts.length, remaining = Math.max(0, registry.participants.length - registered);
  const visible = registry.participants.filter(p => {
    const has = records.has(p.id), match = `${p.firstName} ${p.lastName}`.toLocaleLowerCase('it').includes(search.trim().toLocaleLowerCase('it'));
    return match && (filter === 'all' || (filter === 'pending' ? !has : has));
  });
  const categories = registry.rules.filter(r => r.kind === 'category' && r.active).sort((a,b) => a.order-b.order);
  const maluses = registry.rules.filter(r => r.kind === 'malus' && r.active).sort((a,b) => a.order-b.order);
  const specials = registry.rules.filter(r => r.kind === 'special' && r.active).sort((a,b) => a.order-b.order);
  const manual = specials.filter(r => r.key === 'greeting-card' || r.key === 'broken-gift');
  const automatic = specials.filter(r => !['greeting-card','broken-gift'].includes(r.key));
  const setField = <K extends keyof typeof EMPTY>(key: K, value: typeof EMPTY[K]) => setForm(current => ({...current,[key]:value}));

  useEffect(() => {
    const handler = (event: BeforeUnloadEvent) => { if (isDirty) { event.preventDefault(); event.returnValue = ''; } };
    window.addEventListener('beforeunload', handler); return () => window.removeEventListener('beforeunload', handler);
  }, [isDirty]);

  function open(id: string) {
    if (isDirty && !window.confirm('Uscire senza salvare le modifiche?')) return;
    const record = records.get(id);
    setForm(record ? { delivery: record.delivery, categoryKey: record.categoryKey ?? '', notes: record.notes, malusKeys: record.malusKeys, manualSpecialKeys: record.manualSpecialKeys, confirmMissing: record.delivery === 'not_delivered' } : EMPTY);
    setError(''); setConflict(false); setSaved(''); setSelected(id);
  }
  function back() {
    if (isDirty && !window.confirm('Uscire senza salvare le modifiche?')) return;
    setSelected(null); setError(''); setConflict(false); setSaved('');
  }
  async function save() {
    if (!selected || !form.delivery || (form.delivery === 'delivered' && !form.categoryKey) || (form.delivery === 'not_delivered' && !form.confirmMissing) || busy) return;
    setBusy(true); setError(''); setConflict(false); setSaved('');
    try {
      const next = await requestJson('/api/admin/gift-registry', parseGiftRegistry, { method: 'PUT', body: JSON.stringify({
        giverId: selected, delivery: form.delivery, categoryKey: form.delivery === 'delivered' ? form.categoryKey : null,
        notes: form.notes, malusKeys: form.delivery === 'delivered' ? form.malusKeys : [], manualSpecialKeys: form.delivery === 'delivered' ? form.manualSpecialKeys : [], revision: base?.revision ?? null,
      }) });
      setRegistry(next); setSelected(null); setSaved('Registrazione salvata.');
    } catch (reason) { const message=reason instanceof Error?reason.message:'Salvataggio non riuscito.';setError(message);setConflict(message.startsWith('Lo stato è cambiato.')); }
    finally { setBusy(false); }
  }
  async function reloadConflict() {
    if(!selected||busy||!window.confirm('Caricare l’ultima registrazione salvata e sostituire le modifiche locali?'))return;
    setBusy(true);setError('');
    try { const latest=await requestJson('/api/admin/gift-registry',parseGiftRegistry);setRegistry(latest);const current=latest.gifts.find(g=>g.giverId===selected);setForm(current?{delivery:current.delivery,categoryKey:current.categoryKey??'',notes:current.notes,malusKeys:current.malusKeys,manualSpecialKeys:current.manualSpecialKeys,confirmMissing:current.delivery==='not_delivered'}:EMPTY);setConflict(false); }
    catch(reason){setError(reason instanceof Error?reason.message:'Aggiornamento non riuscito.');}
    finally{setBusy(false);}
  }

  if (!person) return <Stack spacing={2}>
    <Stack direction={{xs:'column',sm:'row'}} gap={1} alignItems={{sm:'center'}}>
      <Box sx={{flex:1}}><Typography variant="body2" color="text.secondary">Partecipanti</Typography><Typography variant="h6">{registry.participants.length} totali · {registered} registrati · {remaining} rimanenti</Typography></Box>
      <TextField size="small" label="Cerca nome o cognome" value={search} onChange={e=>setSearch(e.target.value)} inputProps={{'aria-label':'Cerca per nome e cognome'}} sx={{width:{xs:'100%',sm:260}}}/>
    </Stack>
    <LinearProgress variant="determinate" value={registry.participants.length ? registered/registry.participants.length*100 : 0} aria-label="Avanzamento registrazioni"/>
    <Stack direction="row" gap={1} role="group" aria-label="Filtri partecipanti">
      {([['all','Tutti'],['pending','Da registrare'],['registered','Registrati']] as const).map(([key,label])=><Chip key={key} label={label} clickable color={filter===key?'primary':'default'} onClick={()=>setFilter(key)} aria-pressed={filter===key}/>) }
    </Stack>
    {saved && <Alert severity="success" role="status">{saved}</Alert>}{error && <Alert severity="error">{error}</Alert>}
    {visible.length === 0 ? <Typography color="text.secondary" sx={{py:3,textAlign:'center'}}>{registry.participants.length ? 'Nessun partecipante trovato.' : 'Nessun partecipante disponibile.'}</Typography> :
      <Stack component="ul" spacing={0} sx={{m:0,p:0,listStyle:'none'}}>{visible.map(p=>{
        const record=records.get(p.id), status=record?.delivery==='delivered'?'Consegnato':record?.delivery==='not_delivered'?'Mancata consegna confermata':'Non registrato';
        return <li key={p.id}><Button onClick={()=>open(p.id)} fullWidth sx={{justifyContent:'flex-start',textAlign:'left',py:1.25,px:1,color:'text.primary',borderBottom:'1px solid',borderColor:'divider',borderRadius:0}}>
          <Avatar sx={{width:42,height:42,mr:1.5,bgcolor:'transparent'}}><AvatarImage avatarId={p.avatarId} size={40}/></Avatar>
          <Box sx={{flex:1,minWidth:0}}><Typography fontWeight={600} noWrap>{p.firstName} {p.lastName}</Typography><Typography variant="body2" color={record?.delivery==='not_delivered'?'error.main':record?'success.main':'text.secondary'}>{status}</Typography></Box>
          {record && <Chip size="small" label="Modifica" variant="outlined"/>}
        </Button></li>;
      })}</Stack>}
  </Stack>;

  return <Box sx={{pb:10}}>
    <Stack direction="row" alignItems="center" gap={1.5} mb={2}>
      <Button onClick={back} aria-label="Torna all'elenco" sx={{minWidth:44}}>←</Button>
      <Avatar sx={{width:52,height:52,bgcolor:'transparent'}}><AvatarImage avatarId={person.avatarId} size={50}/></Avatar>
      <Box sx={{flex:1,minWidth:0}}><Typography component="h2" variant="h6" fontWeight={700}>{person.firstName} {person.lastName}</Typography>
        <Chip size="small" label={form.delivery==='delivered'?'Consegnato':form.delivery==='not_delivered'?'Mancata consegna confermata':base?'Da aggiornare':'Non registrato'} color={form.delivery==='not_delivered'?'error':form.delivery==='delivered'?'success':'default'}/>
      </Box>
    </Stack>
    {error && <Alert severity="error" sx={{mb:2}}>{error}{conflict&&<Button size="small" onClick={()=>void reloadConflict()} disabled={busy} sx={{ml:1}}>Carica ultima versione</Button>}</Alert>}
    <Stack spacing={2}>
      <FormControl>
        <FormLabel sx={{fontWeight:700,color:'text.primary'}}>Stato della consegna</FormLabel>
        <RadioGroup value={form.delivery} onChange={e=>{const d=e.target.value as typeof form.delivery; setForm(f=>({...f,delivery:d,categoryKey:d==='not_delivered'?'':'',malusKeys:d==='not_delivered'?[]:f.malusKeys,manualSpecialKeys:d==='not_delivered'?[]:f.manualSpecialKeys,confirmMissing:false}));}}>
          <FormControlLabel value="delivered" control={<Radio/>} label="Consegnato"/>
          <FormControlLabel value="not_delivered" control={<Radio/>} label="Non consegnato"/>
        </RadioGroup>
        {form.delivery==='not_delivered' && <FormControlLabel control={<Checkbox checked={form.confirmMissing} onChange={e=>setField('confirmMissing',e.target.checked)}/>} label="Confermo la mancata consegna"/>}
      </FormControl>
      {form.delivery==='delivered' && <>
        <TextField select label="Categoria regalo" value={form.categoryKey} onChange={e=>setField('categoryKey',e.target.value)} required>
          <MenuItem value=""><em>Seleziona una categoria</em></MenuItem>{categories.map(r=><MenuItem key={r.key} value={r.key}>{r.description} · {r.label}</MenuItem>)}
        </TextField>
        <TextField label="Note" multiline minRows={2} maxRows={4} value={form.notes} onChange={e=>setField('notes',e.target.value.slice(0,1000))} placeholder="Facoltative" inputProps={{maxLength:1000}}/>
        <Box><Typography fontWeight={700} mb={0.5}>Malus</Typography><Stack divider={<Divider flexItem/>}>{maluses.map(r=><FormControlLabel key={r.key} sx={{m:0,minHeight:52,alignItems:'flex-start',py:.5}} control={<Checkbox checked={form.malusKeys.includes(r.key)} onChange={()=>setField('malusKeys',ids(form.malusKeys,r.key))}/>} label={<Box><Typography>{r.label}</Typography><Typography variant="body2" color="text.secondary">{r.description}</Typography></Box>}/>)}</Stack></Box>
        <Box><Typography fontWeight={700} mb={0.5}>Speciali manuali</Typography><Stack divider={<Divider flexItem/>}>{manual.map(r=><FormControlLabel key={r.key} sx={{m:0,minHeight:52,alignItems:'flex-start',py:.5}} control={<Checkbox checked={form.manualSpecialKeys.includes(r.key)} onChange={()=>setField('manualSpecialKeys',ids(form.manualSpecialKeys,r.key))}/>} label={<Box><Typography>{r.label}</Typography><Typography variant="body2" color="text.secondary">{r.description}</Typography></Box>}/>)}</Stack></Box>
      </>}
      <Box><Typography fontWeight={700} mb={.5}>Speciali automatici</Typography><Stack spacing={1}>{automatic.map(r=><Box key={r.key}><Typography>{r.label}</Typography><Typography variant="body2" color="text.secondary">{r.description}</Typography></Box>)}</Stack></Box>
    </Stack>
    <Box sx={{position:'fixed',bottom:0,left:0,right:0,zIndex:10,bgcolor:'background.paper',borderTop:'1px solid',borderColor:'divider',p:1.5,pb:'max(12px, env(safe-area-inset-bottom))'}}>
      <Button fullWidth variant="contained" disabled={busy || conflict || !form.delivery || (form.delivery==='delivered'&&!form.categoryKey) || (form.delivery==='not_delivered'&&!form.confirmMissing)} onClick={()=>void save()}>{busy?'Salvataggio…':'Salva registrazione'}</Button>
    </Box>
  </Box>;
}
