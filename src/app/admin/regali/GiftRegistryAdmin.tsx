'use client';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Avatar, Box, Button, Checkbox, Chip, Divider, FormControl, FormControlLabel, FormLabel, LinearProgress, MenuItem, Radio, RadioGroup, Stack, TextField, Typography } from '@mui/material';
import AvatarImage from '@/components/AvatarImage';
import { requestJson } from '@/lib/clientApi';
import { parseGiftRegistry, type GiftRegistry } from '@/lib/gift-registry-contracts';
import { fantaPrimaryButtonSx } from '@/theme/fantaPalette';

type Filter = 'all' | 'pending' | 'registered';
const EMPTY = { delivery: '' as ''|'delivered'|'not_delivered', categoryKey: '', notes: '', malusKeys: [] as string[], manualSpecialKeys: [] as string[], confirmMissing: false };
const ids = (a: string[], key: string) => a.includes(key) ? a.filter(x => x !== key) : [...a, key];

export default function GiftRegistryAdmin({ initial,canEdit=true }: { initial: GiftRegistry;canEdit?:boolean }) {
  const [registry, setRegistry] = useState(initial), [selected, setSelected] = useState<string|null>(null);
  const [filter, setFilter] = useState<Filter>('all'), [search, setSearch] = useState(''), [busy, setBusy] = useState(false);
  const [error, setError] = useState(''), [conflict, setConflict] = useState(false), [saved, setSaved] = useState(''), [form, setForm] = useState(EMPTY);
  const records = useMemo(() => new Map(registry.gifts.map(g => [g.recipientId,g])), [registry.gifts]);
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
        recipientId: selected, delivery: form.delivery, categoryKey: form.delivery === 'delivered' ? form.categoryKey : null,
        notes: form.notes, malusKeys: form.delivery === 'delivered' ? form.malusKeys : [], manualSpecialKeys: form.delivery === 'delivered' ? form.manualSpecialKeys : [], revision: base?.revision ?? null,
      }) });
      setRegistry(next); setSelected(null); setSaved('Registrazione salvata.');
    } catch (reason) { const message=reason instanceof Error?reason.message:'Salvataggio non riuscito.';setError(message);setConflict(message.startsWith('Lo stato è cambiato.')); }
    finally { setBusy(false); }
  }
  async function reloadConflict() {
    if(!selected||busy||!window.confirm('Caricare l’ultima registrazione salvata e sostituire le modifiche locali?'))return;
    setBusy(true);setError('');
    try { const latest=await requestJson('/api/admin/gift-registry',parseGiftRegistry);setRegistry(latest);const current=latest.gifts.find(g=>g.recipientId===selected);setForm(current?{delivery:current.delivery,categoryKey:current.categoryKey??'',notes:current.notes,malusKeys:current.malusKeys,manualSpecialKeys:current.manualSpecialKeys,confirmMissing:current.delivery==='not_delivered'}:EMPTY);setConflict(false); }
    catch(reason){setError(reason instanceof Error?reason.message:'Aggiornamento non riuscito.');}
    finally{setBusy(false);}
  }

  if (!person) return <Stack spacing={2}>
    <Stack direction={{xs:'column',sm:'row'}} gap={1} alignItems={{sm:'center'}}>
      <Box sx={{flex:1,minWidth:0}}><Typography component="h2" sx={{fontSize:'1rem',fontWeight:700}}>Destinatari</Typography><Typography color="text.secondary" sx={{fontSize:'.875rem',overflowWrap:'anywhere'}}>{registry.participants.length} totali · {registered} registrati · {remaining} rimanenti</Typography></Box>
      <TextField size="small" label="Cerca nome o cognome" value={search} onChange={e=>setSearch(e.target.value)} inputProps={{'aria-label':'Cerca per nome e cognome'}} sx={{width:{xs:'100%',sm:260}}}/>
    </Stack>
    <LinearProgress variant="determinate" value={registry.participants.length ? registered/registry.participants.length*100 : 0} aria-label="Avanzamento registrazioni"/>
    <Stack direction="row" flexWrap="wrap" gap={1} role="group" aria-label="Filtri partecipanti">
      {([['all','Tutti'],['pending','Da registrare'],['registered','Registrati']] as const).map(([key,label])=><Chip key={key} label={label} clickable color={filter===key?'primary':'default'} onClick={()=>setFilter(key)} aria-pressed={filter===key}/>) }
    </Stack>
    {saved && <Alert severity="success" role="status">{saved}</Alert>}{error && <Alert severity="error">{error}</Alert>}
    {visible.length === 0 ? <Typography color="text.secondary" sx={{py:3,textAlign:'center'}}>{registry.participants.length ? 'Nessun partecipante trovato.' : 'Nessun partecipante disponibile.'}</Typography> :
      <Stack component="ul" spacing={0} sx={{m:0,p:0,listStyle:'none'}}>{visible.map(p=>{
        const record=records.get(p.id), status=record?.delivery==='delivered'?'Consegnato':record?.delivery==='not_delivered'?'Mancata consegna confermata':'Non registrato';
        return <li key={p.id}><Button onClick={()=>open(p.id)} disabled={!canEdit} fullWidth sx={{justifyContent:'flex-start',textAlign:'left',py:1.25,px:1,color:'text.primary',borderBottom:'1px solid',borderColor:'divider',borderRadius:0}}>
          <Avatar sx={{width:42,height:42,mr:1.5,bgcolor:'transparent'}}><AvatarImage avatarId={p.avatarId} size={40}/></Avatar>
          <Box sx={{flex:1,minWidth:0}}><Typography fontWeight={600} noWrap>{p.firstName} {p.lastName}</Typography><Typography variant="body2" color={record?.delivery==='not_delivered'?'error.main':record?'success.main':'text.secondary'}>{status}</Typography></Box>
          {record && canEdit && <Chip size="small" label="Modifica" variant="outlined"/>}
        </Button></li>;
      })}</Stack>}
  </Stack>;

  return <Box sx={{pb:10}}>
    <Stack direction="row" alignItems="center" gap={1} mb={3}>
      <Button onClick={back} aria-label="Torna all'elenco" sx={{minWidth:44,px:1}}>←</Button>
      <Avatar sx={{width:48,height:48,flexShrink:0,bgcolor:'transparent'}}><AvatarImage avatarId={person.avatarId} size={46}/></Avatar>
      <Box sx={{flex:1,minWidth:0}}><Typography component="h2" sx={{fontSize:'1.125rem',lineHeight:1.3,fontWeight:700,overflowWrap:'anywhere'}}>{person.firstName} {person.lastName}</Typography>
        <Typography sx={{fontSize:'.875rem',lineHeight:1.4,color:base?.delivery==='not_delivered'?'error.main':base?'success.main':'text.secondary',overflowWrap:'anywhere'}}>{base?.delivery==='delivered'?'Consegnato':base?.delivery==='not_delivered'?'Mancata consegna confermata':'Non registrato'}</Typography>
      </Box>
    </Stack>
    {error && <Alert severity="error" sx={{mb:2}}>{error}{conflict&&<Button size="small" onClick={()=>void reloadConflict()} disabled={busy} sx={{ml:1}}>Carica ultima versione</Button>}</Alert>}
    <Stack spacing={3} sx={{minWidth:0}}>
      <FormControl sx={{minWidth:0}}>
        <FormLabel sx={{fontSize:'1rem',fontWeight:700,color:'text.primary'}}>Ha ricevuto il regalo?</FormLabel>
        <RadioGroup value={form.delivery} onChange={e=>{const d=e.target.value as typeof form.delivery; setForm(f=>({...f,delivery:d,categoryKey:d==='not_delivered'?'':f.categoryKey,malusKeys:d==='not_delivered'?[]:f.malusKeys,manualSpecialKeys:d==='not_delivered'?[]:f.manualSpecialKeys,confirmMissing:false}));}} sx={{gap:1,mt:1}}>
          {([['delivered','Regalo ricevuto'],['not_delivered','Regalo non presente']] as const).map(([value,label])=><FormControlLabel key={value} value={value} control={<Radio/>} label={label} sx={{m:0,minHeight:48,border:'1px solid',borderColor:form.delivery===value?'#15803d':'#d1d5db',borderRadius:2,bgcolor:form.delivery===value?'#f0fdf4':'#fff','& .MuiFormControlLabel-label':{fontWeight:600},'& .Mui-checked':{color:'#166534'}}}/>)}
        </RadioGroup>
        {form.delivery==='not_delivered' && <FormControlLabel control={<Checkbox checked={form.confirmMissing} onChange={e=>setField('confirmMissing',e.target.checked)}/>} label="Confermo la mancata consegna"/>}
      </FormControl>
      {form.delivery==='delivered' && <>
        <TextField select fullWidth label="Categoria regalo" value={form.categoryKey} onChange={e=>setField('categoryKey',e.target.value)} required
          sx={{minWidth:0,'& .MuiOutlinedInput-root':{bgcolor:'#fffbeb',borderRadius:2},'& .MuiOutlinedInput-notchedOutline':{borderColor:'#b45309'},'& .MuiSelect-select.MuiSelect-select':{whiteSpace:'normal',overflowWrap:'anywhere',lineHeight:1.4,pr:'36px'}}}
          slotProps={{inputLabel:{shrink:true},select:{displayEmpty:true,renderValue:(value:unknown)=>{const category=categories.find(r=>r.key===value);return category?<Box sx={{minWidth:0}}><Typography component="span" sx={{display:'block',fontSize:'1rem',fontWeight:700,lineHeight:1.4,color:'#14532d'}}>{category.description}</Typography><Typography component="span" sx={{display:'block',fontSize:'.875rem',lineHeight:1.4,color:'#7c2d12'}}>{category.label}</Typography></Box>:<Box component="span" sx={{color:'#713f12'}}>Seleziona una categoria</Box>;},MenuProps:{slotProps:{paper:{sx:{maxWidth:'calc(100vw - 32px)',width:{xs:'calc(100vw - 32px)',sm:480},maxHeight:'min(65vh, 560px)'},},list:{sx:{p:0}}}}}}}>
          {categories.map(r=><MenuItem key={r.key} value={r.key} sx={{whiteSpace:'normal',overflowWrap:'anywhere',alignItems:'flex-start',py:1.5,borderBottom:'1px solid #e5e7eb','&.Mui-selected':{bgcolor:'#dcfce7'},'&.Mui-selected:hover':{bgcolor:'#bbf7d0'}}}><Box sx={{minWidth:0}}><Typography sx={{fontSize:'1rem',fontWeight:700,lineHeight:1.4,color:'#14532d'}}>{r.description}</Typography><Typography sx={{fontSize:'.875rem',lineHeight:1.4,color:'#7c2d12',mt:.25}}>{r.label}</Typography></Box></MenuItem>)}
        </TextField>
        <TextField label="Regalo ricevuto" multiline minRows={2} maxRows={4} value={form.notes} onChange={e=>setField('notes',e.target.value.slice(0,1000))} placeholder="Facoltativo" inputProps={{maxLength:1000}}/>
        <Box sx={{minWidth:0}}><Typography component="h3" sx={{fontSize:'1rem',fontWeight:700,mb:.5}}>Malus</Typography><Stack divider={<Divider flexItem/>}>{maluses.map(r=><FormControlLabel key={r.key} sx={{m:0,minWidth:0,minHeight:52,alignItems:'flex-start',py:.5,'& .MuiFormControlLabel-label':{minWidth:0,overflowWrap:'anywhere'}}} control={<Checkbox checked={form.malusKeys.includes(r.key)} onChange={()=>setField('malusKeys',ids(form.malusKeys,r.key))}/>} label={<Box sx={{py:.5}}><Typography sx={{fontSize:'1rem',lineHeight:1.4}}>{r.label}</Typography><Typography variant="body2" color="text.secondary" sx={{lineHeight:1.4}}>{r.description}</Typography></Box>}/>)}</Stack></Box>
        <Box sx={{minWidth:0}}><Typography component="h3" sx={{fontSize:'1rem',fontWeight:700,mb:.5}}>Speciali manuali</Typography><Stack divider={<Divider flexItem/>}>{manual.map(r=><FormControlLabel key={r.key} sx={{m:0,minWidth:0,minHeight:52,alignItems:'flex-start',py:.5,'& .MuiFormControlLabel-label':{minWidth:0,overflowWrap:'anywhere'}}} control={<Checkbox checked={form.manualSpecialKeys.includes(r.key)} onChange={()=>setField('manualSpecialKeys',ids(form.manualSpecialKeys,r.key))}/>} label={<Box sx={{py:.5}}><Typography sx={{fontSize:'1rem',lineHeight:1.4}}>{r.label}</Typography><Typography variant="body2" color="text.secondary" sx={{lineHeight:1.4}}>{r.description}</Typography></Box>}/>)}</Stack></Box>
      </>}
    </Stack>
    <Box sx={{position:'fixed',bottom:0,left:0,right:0,zIndex:10,bgcolor:'background.paper',borderTop:'1px solid',borderColor:'divider',p:1.5,pb:'max(12px, env(safe-area-inset-bottom))'}}>
      <Button fullWidth variant="contained" sx={{...fantaPrimaryButtonSx,minHeight:48,maxWidth:640,display:'flex',mx:'auto'}} disabled={busy || conflict || !form.delivery || (form.delivery==='delivered'&&!form.categoryKey) || (form.delivery==='not_delivered'&&!form.confirmMissing)} onClick={()=>void save()}>{busy?'Salvataggio…':'Salva registrazione'}</Button>
    </Box>
  </Box>;
}
