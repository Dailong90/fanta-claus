import {redirect} from 'next/navigation';
import {Box,Chip,Divider,Stack,Typography} from '@mui/material';
import EditionFrame from '@/components/EditionFrame';
import MainNavbar from '@/components/MainNavbar/MainNavbar';
import {currentAccount} from '@/lib/auth';
import {officialFantaRpc} from '@/lib/fanta-official';
import {parsePublishedResults,resultsPublished} from '@/lib/official-publication';
import LeaderboardPreview from './LeaderboardPreview';
import {canPreviewFanta,myFantaPreview,demoFantaTeam} from '@/lib/fanta-preview';
import {resultsExample} from './preview-data';
import {ApiError} from '@/lib/api';
import Image from 'next/image';
import {avatarImage} from '@/lib/avatars';
import styles from './Leaderboard.module.css';

export const dynamic='force-dynamic';
const format=new Intl.NumberFormat('it-IT',{maximumFractionDigits:1});
const nameOrder=(a:{firstName:string;lastName:string},b:{firstName:string;lastName:string})=>a.lastName.localeCompare(b.lastName,'it')||a.firstName.localeCompare(b.firstName,'it');

export default async function ClassificaPage(){
  const account=await currentAccount();if(!account)redirect('/login');
  const published=await resultsPublished();
  let data:ReturnType<typeof parsePublishedResults>;
  if(!published){
    if(canPreviewFanta(account)&&account.profile){
      let total=39.5;
      try{total=demoFantaTeam(await myFantaPreview(account)).result.total;}
      catch(error){if(!(error instanceof ApiError)||![403,404].includes(error.status))throw error;}
      data=resultsExample({...account.profile,points:total});
    }else{
      return <><MainNavbar/><EditionFrame title="Classifica 2026"><Typography>Classifica non ancora pubblicata.</Typography></EditionFrame></>;
    }
  }else data=parsePublishedResults(await officialFantaRpc('fanta_official_published_results'));
  const {results,secretSantas}=data;
  const teams=[...results.teams].sort((a,b)=>b.points-a.points||nameOrder(a,b));
  const people=teams.map(t=>({id:t.ownerId,firstName:t.firstName,lastName:t.lastName,avatarId:t.avatarId,points:t.points,isMe:t.ownerId===(published?account.userId:'me')}));
  const participants=[...results.participants].sort((a,b)=>b.points-a.points||nameOrder(a,b));
  const portrait=(person:{firstName:string;lastName:string;avatarId?:string})=>{
    const src=person.avatarId&&avatarImage(person.avatarId);
    return <span className={styles.rowAvatar} aria-hidden="true">{src?<Image src={src} alt="" width={52} height={56} unoptimized/>:<span className={styles.initials}>{person.firstName[0]}{person.lastName[0]}</span>}</span>;
  };
  const pairPortrait=(person:{firstName:string;lastName:string})=>{
    const matches=participants.filter(p=>p.firstName===person.firstName&&p.lastName===person.lastName);
    return portrait({...person,avatarId:matches.length===1?matches[0].avatarId:undefined});
  };
  const signed=(n:number)=>`${n>0?'+':''}${format.format(n)}`;
  const teamDetails=Object.fromEntries(teams.map(team=>[team.ownerId,<Box key={team.ownerId} sx={{p:2}}>
    <Stack divider={<Divider flexItem/>}>{team.members.map(member=><Box key={member.id} sx={{py:1}}>
      <Stack direction="row" spacing={1} alignItems="center"><Typography sx={{flex:1}}>{member.firstName} {member.lastName}</Typography>{member.captain&&<Chip size="small" label="Capitano"/>}<Typography fontWeight={700}>{format.format(member.contribution)} punti</Typography></Stack>
      <Typography variant="body2">Punti individuali: {format.format(member.individualPoints)}</Typography>
      {member.clonePoints!==0&&<Typography variant="body2">{results.cloneLabel}: {signed(member.clonePoints)}</Typography>}
      {member.captain&&<Typography variant="body2">Moltiplicatore capitano: ×1,5</Typography>}
      {member.patatrac!==0&&<Typography variant="body2">{results.patatracLabel}: {signed(member.patatrac)}</Typography>}
    </Box>)}</Stack>{team.bonuses.map((bonus,i)=><Typography key={i} sx={{mt:1}}>{bonus.label}: {signed(bonus.points)}</Typography>)}
  </Box>]));
  const partials=<div className={styles.resultsSections}>
    <section aria-labelledby="mvp-heading"><h2 id="mvp-heading">MVP</h2><div className={styles.mvpList}>{participants.filter(person=>person.mvp).map(person=><div key={person.id} className={styles.mvpCard}>
      <span className={styles.mvpAvatar}>{portrait(person)}</span><span className={styles.mvpName}><strong>{person.firstName} {person.lastName}</strong><span>MVP</span></span><span className={styles.mvpPoints}>{format.format(person.points)}<small>punti</small></span>
    </div>)}</div></section>
    <section aria-labelledby="participants-heading"><h2 id="participants-heading">Partecipanti</h2><ol className={styles.ranking}>{participants.map(person=><li key={person.id}><details>
      <summary className={styles.row}><span className={styles.rank}>{participants.findIndex(p=>p.points===person.points)+1}<span className={styles.srOnly}>? posto</span></span>{portrait(person)}<span className={styles.rowName}><strong>{person.firstName} {person.lastName}</strong>{person.mvp&&<span className={styles.you}>MVP</span>}</span><span className={styles.rowPoints}>{format.format(person.points)}<span>punti</span></span></summary>
      <div className={styles.personDetails}>{person.details.map((detail,i)=><div key={i}><span>{detail.label}</span><strong>{signed(detail.points)}</strong></div>)}</div>
    </details></li>)}</ol></section>
  </div>;
  const pairs=<section aria-labelledby="santas-heading"><h2 id="santas-heading">Secret Santa</h2><ul className={styles.pairs}>{secretSantas.map((pair,i)=><li className={styles.pair} key={i}>
    <div className={styles.pairPerson}>{pairPortrait(pair.giver)}<strong>{pair.giver.firstName} {pair.giver.lastName}</strong></div>
    <span className={styles.pairArrow} aria-label="ha fatto il regalo a"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-6-6 6 6-6 6"/></svg></span>
    <div className={`${styles.pairPerson} ${styles.pairRecipient}`}>{pairPortrait(pair.recipient)}<strong>{pair.recipient.firstName} {pair.recipient.lastName}</strong></div>
  </li>)}</ul></section>;
  return <LeaderboardPreview preview={!published} people={people} teamDetails={teamDetails} partials={partials} secretSantas={pairs}/>;
}
