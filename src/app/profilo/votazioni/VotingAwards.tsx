import Link from 'next/link';
import {AlbumIcon,AlbumPortrait,type AlbumPerson} from '@/components/team-album/TeamFormation';
import type {VotingAward as Award} from '@/lib/official-voting-contracts';
import album from '@/components/team-album/TeamAlbum.module.css';
import styles from './VotingAwards.module.css';

export function VotingAward({award,index,person,active=false}:{award:Award;index:number;person?:AlbumPerson;active?:boolean}) {
  return <span className={`${album.person} ${styles.award} ${person?album.selected:''}`} data-index={index} data-active={active||undefined} data-selected={!!person||undefined}>
    <span className={`${album.portrait} ${styles.portrait}`}>
      {person?<AlbumPortrait person={person}/>:<AlbumIcon name="plus" className={styles.empty}/>}
      <span className={album['person-marker']} aria-hidden="true">{person?<AlbumIcon name="check"/>:index+1}</span>
    </span>
    <span className={styles.label}>{award.label}</span>
    {person&&<span className={styles.name}>{person.firstName} {person.lastName}</span>}
  </span>;
}

export function ProfileVotingCard({id,awards}:{id?:string;awards:Award[]}) {
  return <Link href={id?`/profilo/votazioni?prova=${id}`:'/profilo/votazioni'} prefetch={false} aria-labelledby="profile-voting-title" className={`${album.album} ${styles.entry}`}>
    <div className={styles.entryHeading}>
      <h2 id="profile-voting-title">Votazioni</h2>
      <span className={styles.arrow} aria-hidden="true"><AlbumIcon name="back"/></span>
    </div>
    <ul className={styles.entryAwards}>{awards.map((award,index)=><li key={award.code}><VotingAward award={award} index={index}/></li>)}</ul>
  </Link>;
}
