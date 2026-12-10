'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Alert, Button, Box } from '@mui/material';
import TeamAlbum from '@/components/team-album/TeamAlbum';
import { requestJson } from '@/lib/clientApi';
import { useHydrated } from '@/lib/useHydrated';
import { parseFanta, type Fanta } from '@/lib/fanta-contracts';

type Selection={members:string[];captainId:string|null};
type PendingSelection={selection:Selection;resolve:(persisted:boolean)=>void};
function selectionOf(sim:Fanta,ownerId:string):Selection {
  const team=sim.teams.find(t=>t.ownerId===ownerId);
  return {members:team?.members??[],captainId:team?.captainId??null};
}
function sameSelection(a:Selection,b:Selection) {
  return a.captainId===b.captainId&&a.members.length===b.members.length&&a.members.every(id=>b.members.includes(id));
}
export default function FantaSquadView({ initial, ownerId }: { initial: Fanta; ownerId: string }) {
  const router=useRouter();
  const [sim,setSim]=useState(initial),[draft,setDraft]=useState(()=>selectionOf(initial,ownerId));
  const [sending,setSending]=useState<Selection|null>(null);
  const [saving,setSaving]=useState(false),[stale,setStale]=useState(false),[error,setError]=useState('');
  const confirmed=useRef(initial),queue=useRef<PendingSelection[]>([]);
  const inFlight=useRef(false),uncertain=useRef(false),mounted=useRef(true),hydrated=useHydrated();
  const path='/api/admin/fanta/'+sim.id;
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;};},[]);

  async function drain() {
    if(inFlight.current)return;
    inFlight.current=true;setSaving(true);
    try {
      while(queue.current.length){
        // Keep one request in flight and combine subsequent touches into the latest selection.
        const batch=queue.current.splice(0),target=batch[batch.length-1].selection;
        if(mounted.current)setSending(target);
        try {
          const saved=await requestJson(path,parseFanta,{method:'PATCH',body:JSON.stringify({revision:confirmed.current.revision,action:'team',payload:{ownerId,...target}})});
          confirmed.current=saved;const accepted=selectionOf(saved,ownerId);
          if(mounted.current){setSim(saved);if(!queue.current.length)setDraft(accepted);}
          for(const item of batch)item.resolve(sameSelection(item.selection,accepted));
        } catch(e) {
          uncertain.current=true;
          if(mounted.current){setDraft(selectionOf(confirmed.current,ownerId));setError(e instanceof Error?e.message:'Salvataggio non riuscito.');setStale(true);}
          for(const item of [...batch,...queue.current.splice(0)])item.resolve(false);
          break;
        }
      }
    } finally {inFlight.current=false;if(mounted.current){setSending(null);setSaving(false);}}
  }
  function save(members:string[],captainId:string|null):Promise<boolean> {
    if(!hydrated||uncertain.current||confirmed.current.phase!=='teams')return Promise.resolve(false);
    const selection={members:[...members],captainId};setDraft(selection);setError('');
    return new Promise(resolve=>{queue.current.push({selection,resolve});void drain();});
  }
  async function reload() {
    if(inFlight.current)return;
    inFlight.current=true;setSaving(true);
    try {const saved=await requestJson(path,parseFanta);confirmed.current=saved;uncertain.current=false;setSim(saved);setDraft(selectionOf(saved,ownerId));setStale(false);setError('');}
    catch(e){setError(e instanceof Error?e.message:'Caricamento non riuscito.');setStale(true);uncertain.current=true;}
    finally{inFlight.current=false;setSaving(false);}
  }
  const persisted=selectionOf(sim,ownerId);
  const differs=(value:Selection,id:string)=>value.members.includes(id)!==persisted.members.includes(id)||(value.captainId!==persisted.captainId&&(id===value.captainId||id===persisted.captainId));
  const pendingIds=saving?sim.participants.filter(p=>differs(draft,p.id)||(sending&&differs(sending,p.id))).map(p=>p.id):[];
  return <main id="contenuto" aria-busy={saving}>
    <TeamAlbum participants={sim.participants.filter(p=>p.id!==ownerId)} members={draft.members} captainId={draft.captainId} pendingIds={pendingIds} saving={saving} disabled={!hydrated||stale} locked={sim.phase!=='teams'} now={sim.now} closesAt={sim.teamClosesAt} onChange={save} onConfirmed={()=>{router.replace('/profilo');router.refresh();}} backHref="/profilo"/>
    {saving&&<Box role="status" sx={{position:'absolute',width:1,height:1,overflow:'hidden',clipPath:'inset(50%)'}}>Salvataggio…</Box>}
    {error&&<Alert severity="error" sx={{position:'fixed',bottom:'calc(96px + env(safe-area-inset-bottom))',left:16,right:16,zIndex:1300,maxWidth:600,mx:'auto'}} action={<Button color="inherit" disabled={saving} onClick={()=>void reload()}>Aggiorna</Button>}>{error}</Alert>}
  </main>;
}
