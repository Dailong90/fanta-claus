'use client';
import {useEffect,useId,useState} from 'react';
import GiftAnimation from './GiftAnimation';
import styles from './GiftDeliveryCountdown.module.css';

const dateFormat=new Intl.DateTimeFormat('it-IT',{dateStyle:'long',timeStyle:'short',timeZone:'Europe/Rome'});
export default function GiftDeliveryCountdown({deadline,clock}:{deadline:string|null;clock?:{now:string;frozen:boolean}}) {
  const titleId=useId(),[now,setNow]=useState<number|null>(null);
  const clockNow=clock?.now,clockFrozen=clock?.frozen;
  const timestamp=deadline?Date.parse(deadline):NaN,configured=Number.isFinite(timestamp);
  useEffect(()=>{
    if(!configured)return;
    const started=performance.now();
    const update=()=>setNow(clockNow?Date.parse(clockNow)+(clockFrozen?0:performance.now()-started):Date.now());const startup=setTimeout(update,0),timer=setInterval(update,1000);
    return()=>{clearTimeout(startup);clearInterval(timer);};
  },[configured,deadline,clockNow,clockFrozen]);
  const current=now??(clock?Date.parse(clock.now):null);
  const seconds=configured&&current!==null?Math.max(0,Math.ceil((timestamp-current)/1000)):null;
  const units=seconds===null?[null,null,null]:[Math.floor(seconds/86400),Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60];
  return <section className={styles.countdown} aria-labelledby={titleId} data-gift-delivery-countdown="">
    <div className={styles.heading}>
      <div><h2 id={titleId}>Regalo sotto l’albero entro</h2>{configured?<time dateTime={deadline!}>{dateFormat.format(timestamp)}</time>:<span className={styles.date} aria-label="Scadenza non impostata">—</span>}</div>
      <div className={styles.giftAnimation}><GiftAnimation/></div>
    </div>
    <dl className={styles.digits} role="timer" aria-live="off" aria-label="Tempo alla consegna del regalo">
      {['giorni','ore','minuti'].map((label,index)=><div key={label}><dt aria-label={label}>{['g','h','m'][index]}</dt><dd>{units[index]===null?'—':String(units[index]).padStart(2,'0')}</dd></div>)}
    </dl>
  </section>;
}
