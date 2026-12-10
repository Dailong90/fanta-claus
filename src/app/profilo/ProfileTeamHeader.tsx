'use client';
import type {ReactNode} from 'react';
import Link from 'next/link';
import Button from '@mui/material/Button';
import MainNavbar,{type NavbarIdentity} from '@/components/MainNavbar/MainNavbar';
import TeamFormation,{type FormationData} from '@/components/team-album/TeamFormation';
import {fantaPrimaryButtonSx,fantaRulesButtonSx} from '@/theme/fantaPalette';
import styles from '@/components/team-album/TeamAlbum.module.css';

export type ProfileTeamPreview={formation:FormationData;locked:boolean};
export default function ProfileTeamHeader({formation,locked,identity,children}:ProfileTeamPreview&{identity?:NavbarIdentity;children:ReactNode}) {
  const complete=formation.members.length===7&&formation.captainId!==null&&formation.members.includes(formation.captainId);
  const commandSx={minWidth:0,minHeight:52,fontWeight:800,flex:1,px:{xs:1,sm:3}};
  return <div className={styles['profile-page']}>
    <div className={`${styles.album} ${styles['profile-header']}`} data-profile-team-header="">
      <MainNavbar variant="team" identity={identity}/>
      <TeamFormation {...formation} profile>
        <div className={styles['profile-command']}>
          <Button component={Link} href="/profilo/regole" prefetch={false} variant="contained" sx={{...fantaRulesButtonSx,...commandSx}}>Regole</Button>
          <Button component={Link} href="/profilo/squadra" variant="contained" disabled={locked} sx={{...fantaPrimaryButtonSx,...commandSx}}>{complete?'Modifica squadra':'Crea squadra'}</Button>
        </div>
      </TeamFormation>
    </div>
    {children}
  </div>;
}
