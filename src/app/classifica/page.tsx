import EditionFrame from "@/components/EditionFrame";
import MainNavbar from '@/components/MainNavbar/MainNavbar';
import {currentAccount} from '@/lib/auth';
import {canPreviewFanta,myFantaPreview,demoFantaTeam} from '@/lib/fanta-preview';
import {ApiError} from '@/lib/api';
import LeaderboardPreview from './LeaderboardPreview';
import {leaderboardExample} from './preview-data';

export default async function ClassificaPage() {
  const account=await currentAccount();
  if(!account||!canPreviewFanta(account)||!account.profile)return <><MainNavbar/><EditionFrame title="Classifica 2026"><p>La classifica sarà disponibile nelle prossime fasi dell’edizione 2026.</p></EditionFrame></>;
  let total=39.5;
  try{total=demoFantaTeam(await myFantaPreview(account)).result.total;}
  catch(error){if(!(error instanceof ApiError)||![403,404].includes(error.status))throw error;}
  return <LeaderboardPreview people={leaderboardExample({...account.profile,points:total})}/>;
}
