import Image from 'next/image';
import Link from 'next/link';
import type { CSSProperties, ReactNode, Ref } from 'react';
import { avatarImage } from '@/lib/avatars';
import styles from './TeamAlbum.module.css';

export type AlbumPerson = { id: string; firstName: string; lastName: string; avatarId: string };
export type FormationData = { participants: AlbumPerson[]; members: string[]; captainId: string | null; now: string; closesAt: string };
const paths = {
  plus: 'M12 5v14M5 12h14', check: 'm5 12 4 4L19 6', back: 'M19 12H5m6-6-6 6 6 6',
  spark: 'M12 2c0 6-4 10-10 10 6 0 10 4 10 10 0-6 4-10 10-10-6 0-10-4-10-10Z',
  snow: 'M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 3 3-3M9 20l3-3 3 3M4 10l4-1-1-4M20 14l-4 1 1 4M7 19l1-4-4-1M17 5l-1 4 4 1',
};
export function AlbumIcon({ name, className = '' }: { name: keyof typeof paths; className?: string }) {
  return <svg className={`${styles.icon} ${className}`} viewBox="0 0 24 24" aria-hidden="true"><path d={paths[name]}/></svg>;
}
export function AlbumPortrait({ person }: { person: AlbumPerson }) {
  const src = avatarImage(person.avatarId);
  return src ? <Image src={src} alt="" width={128} height={128} unoptimized draggable={false}/> : null;
}
const denseLayout = [{x:50,y:28,s:1.05,t:-2},{x:18,y:30,s:.82,t:-8},{x:82,y:30,s:.82,t:8},{x:12,y:78,s:.78,t:-7},{x:37,y:78,s:.78,t:3},{x:63,y:78,s:.78,t:-3},{x:88,y:78,s:.78,t:7}];
const looseLayout = [{x:50,y:42,s:1.12,t:-2},{x:25,y:57,s:.98,t:-9},{x:76,y:57,s:.98,t:8},{x:9,y:70,s:.72,t:-14},{x:92,y:70,s:.72,t:12},{x:37,y:77,s:.76,t:-5},{x:66,y:77,s:.76,t:6}];
const scoreFormat=new Intl.NumberFormat('it-IT',{signDisplay:'exceptZero',maximumFractionDigits:1});

export default function TeamFormation({participants,members,captainId,now,closesAt,stageRef,backHref,backDisabled=false,pendingIds=[],profile=false,finished=false,scores,children}:FormationData&{stageRef?:Ref<HTMLElement>;backHref?:string;backDisabled?:boolean;pendingIds?:readonly string[];profile?:boolean;finished?:boolean;scores?:readonly {id:string;points:number}[];children?:ReactNode}) {
  const byId=new Map(participants.map(person=>[person.id,person]));
  const scoreById=new Map(scores?.map(score=>[score.id,score.points]));
  const complete=members.length===7&&captainId!==null&&members.includes(captainId);
  const dense=profile||members.length>=4||(!captainId&&members.length>=3),layout=dense?denseLayout:looseLayout;
  const ordered:(string|null)[]=profile&&!complete&&!finished?Array(7).fill(null):captainId?[captainId,...members.filter(id=>id!==captainId)]:members.length<7?[null,...members]:members;
  const minutes=Math.floor(Math.max(0,Date.parse(closesAt)-Date.parse(now))/60000);
  return <section ref={stageRef} className={`${styles.stage} ${profile?styles['profile-stage']:''}`} aria-label="Formazione della squadra" data-profile-formation={profile||undefined}>
    <header className={styles.brandbar}>{backHref&&<Link href={backHref} className={styles['album-back']} aria-label="Torna al profilo" aria-disabled={backDisabled||undefined} tabIndex={backDisabled?-1:undefined} onClick={event=>{if(backDisabled)event.preventDefault();}}><AlbumIcon name="back"/></Link>}<h2 className={styles['team-title']} hidden={!complete&&!finished}>La tua squadra</h2>{!finished&&<div className={styles.deadline}><span className={styles['deadline-label']}>Modificabile fino a</span><span className={styles['deadline-digits']}>{Math.floor(minutes/1440)}<small>g</small> {Math.floor(minutes/60)%24}<small>h</small> {minutes%60}<small>m</small></span></div>}</header>
    <div className={`${styles.formation} ${dense?styles['formation-dense']:''}`} aria-hidden={scores?undefined:true}>
      <AlbumIcon name="snow" className={styles['flake-one']}/><AlbumIcon name="snow" className={styles['flake-two']}/><AlbumIcon name="spark" className={styles['spark-one']}/><AlbumIcon name="spark" className={styles['spark-two']}/>
      <div className={styles['formation-orbit']}/><div className={`${styles['formation-orbit']} ${styles['orbit-front']}`}/>
      <div className={styles.cast}>{Array.from({length:7},(_,index)=>{
        const id=ordered[index]??null,person=id?byId.get(id):undefined,captain=id!==null&&id===captainId,pos=layout[index];
        const score=id?scoreById.get(id):undefined;
        const style={'--x':`${pos.x}%`,'--y':`${pos.y}%`,'--scale':pos.s,'--tilt':`${pos.t}deg`,'--score-order':index,zIndex:captain?8:index<3?5:3} as CSSProperties;
        return <div key={id??`empty-${index}`} role={score!==undefined?'img':undefined} aria-label={score!==undefined&&person?`${person.firstName} ${person.lastName}${captain?', capitano':''}: ${scoreFormat.format(score)} punti`:undefined} aria-hidden={scores&&score===undefined?true:undefined} data-cast-id={id??undefined} data-empty={!person} data-pending={id!==null&&pendingIds.includes(id)||undefined} className={`${styles['cast-person']} ${!person?styles.empty:''} ${captain?styles.captain:''} ${!person&&index===0?styles['captain-empty']:''}`} style={style}>
          <span className={styles['cast-portrait']}>{person?<AlbumPortrait person={person}/>:index===0?<span className={styles['empty-c']}>C</span>:<AlbumIcon name="plus"/>}</span>
          {person?<span className={styles['cast-name']}>{person.firstName}</span>:index===0?<span className={styles['empty-c-name']}>Capitano</span>:null}
          {captain&&<span className={styles['cast-captain-seal']}>C</span>}
          {score!==undefined&&<span className={`${styles['cast-score']} ${score<0?styles['score-negative']:''}`} data-member-score={score}>{scoreFormat.format(score)}</span>}
        </div>;
      })}</div>
    </div>
    {children}
  </section>;
}
