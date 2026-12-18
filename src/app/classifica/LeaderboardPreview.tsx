'use client';
import Image from 'next/image';
import Link from 'next/link';
import {useState,type CSSProperties,type ReactNode} from 'react';
import {avatarImage} from '@/lib/avatars';
import styles from './Leaderboard.module.css';

export type LeaderboardPerson={id:string;firstName:string;lastName:string;avatarId:string;points:number;isMe?:boolean};
const format=new Intl.NumberFormat('it-IT',{maximumFractionDigits:1});

function Star({className}:{className?:string}) {
  return <svg className={className} viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1c0 7-4 11-11 11 7 0 11 4 11 11 0-7 4-11 11-11C16 12 12 8 12 1Z" fill="currentColor"/></svg>;
}
function Portrait({person,priority=false}:{person:LeaderboardPerson;priority?:boolean}) {
  const src=avatarImage(person.avatarId);
  return src?<Image src={src} alt="" width={240} height={260} unoptimized priority={priority}/>:null;
}
export default function LeaderboardPreview({people,partials,secretSantas,teamDetails,preview=false}:{people:LeaderboardPerson[];partials?:ReactNode;secretSantas?:ReactNode;teamDetails?:Record<string,ReactNode>;preview?:boolean}) {
  const [section,setSection]=useState<'fanta'|'partials'|'secret'>('fanta');
  const podium=people.slice(0,3);
  const rowContents=(person:LeaderboardPerson)=><>
    <span className={styles.rank}>{people.findIndex(p=>p.points===person.points)+1}<span className={styles.srOnly}>° posto</span></span>
    <span className={styles.rowAvatar}><Portrait person={person}/></span>
    <span className={styles.rowName}><strong>{person.firstName} {person.lastName}</strong>{person.isMe&&<span className={styles.you}>Tu</span>}</span>
    <span className={styles.rowPoints}>{format.format(person.points)}<span>punti</span></span>
  </>;
  return <main className={styles.page} id="contenuto">
    <section className={styles.ceremony} aria-labelledby="leaderboard-title">
      <nav className={styles.topbar} aria-label="Navigazione classifica">
        <Link href="/profilo" className={styles.back}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5m6-6-6 6 6 6"/></svg>Profilo</Link>
        {preview&&<span className={styles.preview}>Anteprima</span>}
      </nav>
      <div className={styles.lights} aria-hidden="true">{Array.from({length:13},(_,i)=><i key={i}/>)}</div>
      <header className={styles.heading}><h1 id="leaderboard-title">Classifica<span>{section==='fanta'?'Fanta Claus':section==='partials'?'Punteggi parziali':'Secret Santa'}</span></h1></header>
      {section==='fanta'&&<div className={styles.scene}>
        <div className={styles.arch} aria-hidden="true"/>
        <Star className={`${styles.star} ${styles.starOne}`}/><Star className={`${styles.star} ${styles.starTwo}`}/><Star className={`${styles.star} ${styles.starThree}`}/>
        <div className={styles.confetti} aria-hidden="true">{Array.from({length:24},(_,i)=><i key={i} style={{'--i':i,'--left':`${(i*37+9)%100}%`,'--drift':`${(i%2?1:-1)*(20+i*3)}px`,'--fall-delay':`${(i%6)*90}ms`} as CSSProperties}/>)}</div>
        <ol className={styles.podium} aria-label="Podio">
          {podium.map((person,index)=>{const place=people.findIndex(p=>p.points===person.points)+1;return <li key={person.id} className={`${styles.podiumEntry} ${styles[`place${index+1}`]}`} aria-label={`${place}° posto, ${person.firstName} ${person.lastName}, ${format.format(person.points)} punti${person.isMe?', tu':''}`}>
            <div className={styles.portrait}>
              {person.points===people[0].points&&<svg className={styles.crown} viewBox="0 0 80 54" aria-hidden="true"><path d="m7 13 18 13L40 3l15 23 18-13-7 35H14Z" fill="#facc15" stroke="#fff0ad" strokeWidth="3" strokeLinejoin="round"/><path d="M17 40h46" stroke="#b87912" strokeWidth="3"/><circle cx="40" cy="32" r="4" fill="#b91c1c"/></svg>}
              <Portrait person={person} priority/>
            </div>
            <div className={styles.podiumName}><strong>{person.firstName}</strong><span>{person.lastName}</span></div>
            <div className={styles.gift} aria-hidden="true">
              <span className={styles.lid}/>
              <div className={styles.giftFront}><span className={styles.placeNumber}>{place}</span><strong className={styles.podiumPoints}>{format.format(person.points)}<span>punti</span></strong></div>
            </div>
          </li>})}
        </ol>
        <div className={styles.stageFloor} aria-hidden="true"/>
      </div>}
      <nav className={styles.sectionNav} aria-label="Sezioni della classifica">
        {([['fanta','Fanta Claus'],['partials','Punteggi parziali'],['secret','Secret Santa']] as const).map(([id,label])=><button key={id} type="button" className={`${styles.sectionButton} ${section===id?styles.sectionActive:''}`} aria-current={section===id?'page':undefined} onClick={()=>setSection(id)}>{label}</button>)}
      </nav>
    </section>
    <section className={styles.standings} aria-labelledby={section==='fanta'?'standings-title':section==='partials'?'participants-heading':'santas-heading'}>
      <div className={styles.standingsInner}>
        {section==='fanta'?<><h2 id="standings-title">La classifica</h2>
        <ol className={styles.ranking}>
          {(preview&&!teamDetails?people.slice(3):people).map(person=>preview&&!teamDetails
            ? <li key={person.id} className={`${styles.row} ${person.isMe?styles.myRow:''}`} aria-current={person.isMe?'true':undefined}>{rowContents(person)}</li>
            : <li key={person.id}><details><summary className={`${styles.row} ${person.isMe?styles.myRow:''}`} aria-current={person.isMe?'true':undefined}>{rowContents(person)}</summary>{teamDetails?.[person.id]}</details></li>)}
        </ol>
        </>:section==='partials'?partials:secretSantas}
        <Link href="/profilo" className={styles.profileButton}>Torna al profilo</Link>
      </div>
    </section>
  </main>;
}
