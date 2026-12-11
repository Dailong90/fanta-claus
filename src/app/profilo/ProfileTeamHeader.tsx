'use client';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import Link from 'next/link';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import {FANTA_PHASES} from '@/lib/fanta-contracts';
import MainNavbar,{type NavbarIdentity} from '@/components/MainNavbar/MainNavbar';
import TeamFormation,{type FormationData} from '@/components/team-album/TeamFormation';
import {fantaPrimaryButtonSx,fantaRulesButtonSx} from '@/theme/fantaPalette';
import styles from '@/components/team-album/TeamAlbum.module.css';

export type ProfileScorePreview={members:{id:string;points:number}[];total:number};
export type ProfileTeamPreview={formation:FormationData;locked:boolean;phase?:keyof typeof FANTA_PHASES;result?:ProfileScorePreview};
const scoreFormat=new Intl.NumberFormat('it-IT',{maximumFractionDigits:1});
export default function ProfileTeamHeader({formation,locked,phase,result,identity,children}:ProfileTeamPreview&{identity?:NavbarIdentity;children:ReactNode}) {
  const [revealed,setRevealed]=useState(false);
  const totalRef=useRef<HTMLOutputElement>(null);
  useEffect(()=>{if(revealed)totalRef.current?.focus({preventScroll:true});},[revealed]);
  const complete=formation.members.length===7&&formation.captainId!==null&&formation.members.includes(formation.captainId);
  const commandSx={minWidth:0,minHeight:52,fontWeight:800,flex:1,px:{xs:1,sm:3}};
  const resultButtonSx={...fantaRulesButtonSx,...commandSx,flex:'initial',px:4,borderRadius:999,textTransform:'none'};
  return <div className={styles['profile-page']}>
    <div className={`${styles.album} ${styles['profile-header']}`} data-profile-team-header="">
      <MainNavbar variant="team" identity={identity}/>
      <TeamFormation {...formation} profile finished={locked||!!result} scores={revealed?result?.members:undefined}>
        {phase&&<Typography role="status" sx={{textAlign:'center',color:'var(--paper)',fontWeight:700}}>{FANTA_PHASES[phase]}</Typography>}
        {result?<div className={styles['profile-results']}>
          {revealed?<>
            <output ref={totalRef} tabIndex={-1} aria-label="Punteggio totale" className={styles['score-total']}>
              <strong>{scoreFormat.format(result.total)} punti</strong>
            </output>
            <Button component={Link} href="/classifica" variant="contained" sx={resultButtonSx}>Vai alla classifica</Button>
          </>:<Button variant="contained" onClick={()=>setRevealed(true)} sx={resultButtonSx}>Scopri punteggio</Button>}
        </div>:<div className={styles['profile-command']}>
          <Button component={Link} href="/profilo/regole" prefetch={false} variant="contained" sx={{...fantaRulesButtonSx,...commandSx}}>Regole</Button>
          <Button component={Link} href="/profilo/squadra" variant="contained" disabled={locked} sx={{...fantaPrimaryButtonSx,...commandSx}}>{complete?'Modifica squadra':'Crea squadra'}</Button>
        </div>}
      </TeamFormation>
    </div>
    {children}
  </div>;
}
