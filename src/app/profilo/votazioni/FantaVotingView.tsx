'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import ArrowBackRounded from '@mui/icons-material/ArrowBackRounded';
import CheckRounded from '@mui/icons-material/CheckRounded';
import AvatarImage from '@/components/AvatarImage';
import AlbumMemberCard from '@/components/team-album/AlbumMemberCard';
import album from '@/components/team-album/TeamAlbum.module.css';
import { requestJson } from '@/lib/clientApi';
import { parseFanta, type AwardCode, type Fanta } from '@/lib/fanta-contracts';
import { useHydrated } from '@/lib/useHydrated';
import styles from './Voting.module.css';

const name=(p:{firstName:string;lastName:string})=>`${p.firstName} ${p.lastName}`;
const date=new Intl.DateTimeFormat('it-IT',{dateStyle:'long',timeStyle:'short',timeZone:'Europe/Rome'});
export default function FantaVotingView({initial,voterId}:{initial:Fanta;voterId:string}) {
  const [sim,setSim]=useState(initial);
  const [choices,setChoices]=useState<Partial<Record<AwardCode,string>>>(()=>Object.fromEntries(initial.votes.filter(v=>v.voterId===voterId).map(v=>[v.code,v.targetId])));
  const [step,setStep]=useState(0),[saving,setSaving]=useState(false),[stale,setStale]=useState(false),[error,setError]=useState('');
  const inFlight=useRef(false),heading=useRef<HTMLHeadingElement>(null),interacted=useRef(false),hydrated=useHydrated();
  const confirmed=sim.ballots.some(b=>b.voterId===voterId),closed=sim.phase!=='votes';
  const people=[...sim.participants].filter(p=>p.id!==voterId).sort((a,b)=>a.lastName.localeCompare(b.lastName,'it')||a.firstName.localeCompare(b.firstName,'it'));
  const complete=sim.awards.every(a=>people.some(p=>p.id===choices[a.code]));
  const review=step===3,award=sim.awards[Math.min(step,2)],disabled=!hydrated||saving||stale||closed||confirmed;
  const path=`/api/admin/fanta/${sim.id}`;
  useEffect(()=>{if(interacted.current)heading.current?.focus();},[step,confirmed,closed]);
  function navigate(next:number) { interacted.current=true;setStep(next); }
  async function submit() {
    if(inFlight.current||disabled||!complete)return;
    inFlight.current=true;setSaving(true);setError('');
    try {
      const saved=await requestJson(path,parseFanta,{method:'PATCH',body:JSON.stringify({revision:sim.revision,action:'ballot',payload:{voterId,votes:sim.awards.map(a=>({code:a.code,targetId:choices[a.code]}))}})});
      interacted.current=true;setSim(saved);
    } catch(e) {setError(e instanceof Error?e.message:'Conferma non riuscita.');setStale(true);}
    finally {inFlight.current=false;setSaving(false);}
  }
  async function reload() {
    if(inFlight.current)return;inFlight.current=true;setSaving(true);
    try {
      const saved=await requestJson(path,parseFanta);setSim(saved);setStale(false);setError('');
      if(saved.ballots.some(b=>b.voterId===voterId))setChoices(Object.fromEntries(saved.votes.filter(v=>v.voterId===voterId).map(v=>[v.code,v.targetId])));
    } catch(e) {setError(e instanceof Error?e.message:'Aggiornamento non riuscito.');}
    finally {inFlight.current=false;setSaving(false);}
  }
  const summary=<div className={styles.summary}>{sim.awards.map((a,i)=>{
    const person=sim.participants.find(p=>p.id===choices[a.code]);
    return <div key={a.code} className={styles.summaryRow}>
      {person&&<AvatarImage avatarId={person.avatarId} size={64}/>}
      <div><h3>{a.label}</h3><p>{person?name(person):'—'}</p></div>
      {!confirmed&&!closed&&<button type="button" className={styles.edit} disabled={disabled} onClick={()=>navigate(i)} aria-label={`Modifica voto: ${a.label}`}>Modifica</button>}
    </div>;
  })}</div>;
  return <main className={`${album.album} ${styles.page}`} aria-busy={saving}>
    <header className={styles.hero}><div className={styles.inner}>
      <Link href="/profilo" className={styles.back}><ArrowBackRounded fontSize="small"/>Profilo</Link>
      <h1>Votazioni</h1>
      {!confirmed&&!closed&&<p className={styles.deadline}>Fino al <time dateTime={sim.votingClosesAt}>{date.format(new Date(sim.votingClosesAt))}</time></p>}
      {!confirmed&&!closed&&<nav className={styles.awards} aria-label="Premi da votare">{sim.awards.map((a,i)=>{
        const selected=sim.participants.find(p=>p.id===choices[a.code]);
        return <button key={a.code} type="button" aria-current={!review&&step===i?'step':undefined} disabled={saving} onClick={()=>navigate(i)}>
          <span className={styles.token}>{selected?<AvatarImage avatarId={selected.avatarId} size={42}/>:<span aria-hidden="true">{i+1}</span>}</span>
          <span>{a.label}{selected&&<span className={styles.choiceName}>{name(selected)}</span>}</span>{selected&&<CheckRounded className={styles.done} fontSize="small"/>}
        </button>;
      })}</nav>}
    </div></header>
    <section className={`${album.collection} ${styles.sheet}`} aria-labelledby="vote-heading">
      <h2 id="vote-heading" ref={heading} tabIndex={-1}>{confirmed?'Voti confermati':closed?'Votazioni chiuse':review?'I tuoi voti':award.label}</h2>
      {error&&<div role="alert" className={styles.error}><span>{error}</span><button type="button" onClick={()=>void reload()} disabled={saving}>Aggiorna</button></div>}
      {confirmed?<><div className={styles.receipt} aria-hidden="true"><CheckRounded/></div>{summary}</>:closed?null:review?<>
        {summary}
        <div className={styles.confirm}><button type="button" className={styles.primary} disabled={disabled||!complete} onClick={()=>void submit()}>{saving?'Conferma…':'Conferma voti definitivi'}</button></div>
      </>:<>
        <div role="radiogroup" aria-labelledby="vote-heading" className={album.roster}>{people.map(person=>{
          const checked=choices[award.code]===person.id;
          return <AlbumMemberCard key={person.id} person={person} selected={checked} stateLabel={checked?'Selezionato':'Scegli'} radioProps={{name:`voto-${award.code}`,value:person.id,disabled,onChange:()=>setChoices(current=>({...current,[award.code]:person.id}))}}/>;
        })}</div>
        <div className={styles.next}><button type="button" className={styles.primary} disabled={disabled||!choices[award.code]} onClick={()=>navigate(step<2?step+1:3)}>{step<2?'Avanti':'Rivedi i voti'}</button></div>
      </>}
      <div role="status" aria-live="polite" className={styles.srOnly}>{saving?'Conferma in corso…':confirmed?'Voti confermati.':''}</div>
    </section>
  </main>;
}
