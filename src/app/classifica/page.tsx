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
  return <LeaderboardPreview preview={!published} people={people} teamDetails={teamDetails}>
    <Stack spacing={4} sx={{mt:5}}>
      <Box component="section" aria-labelledby="mvp-heading">
        <Typography id="mvp-heading" component="h2" variant="h5" fontWeight={800} mb={2}>MVP</Typography>
        <Stack divider={<Divider flexItem/>}>{participants.filter(person=>person.mvp).map(person=><Stack key={person.id} direction="row" alignItems="center" spacing={1} sx={{py:1.5}}><Typography sx={{flex:1}} fontWeight={700}>{person.firstName} {person.lastName}</Typography><Typography fontWeight={700}>{format.format(person.points)} punti</Typography></Stack>)}</Stack>
      </Box>
      <Box component="section" aria-labelledby="participants-heading">
        <Typography id="participants-heading" component="h2" variant="h5" fontWeight={800} mb={2}>Partecipanti</Typography>
        <Stack divider={<Divider flexItem/>}>{participants.map(person=><Box component="details" key={person.id}>
          <Stack component="summary" direction="row" alignItems="center" spacing={1} sx={{py:1.5,cursor:'pointer',minHeight:44}}><Typography sx={{flex:1}}>{person.firstName} {person.lastName}</Typography>{person.mvp&&<Chip label="MVP" color="primary" size="small"/>}<Typography fontWeight={700}>{format.format(person.points)} punti</Typography></Stack>
          <Stack sx={{px:2,pb:1}}>{person.details.map((detail,i)=><Stack key={i} direction="row" justifyContent="space-between" gap={2}><Typography>{detail.label}</Typography><Typography>{signed(detail.points)}</Typography></Stack>)}</Stack>
        </Box>)}</Stack>
      </Box>
      <Box component="section" aria-labelledby="santas-heading">
        <Typography id="santas-heading" component="h2" variant="h5" fontWeight={800} mb={2}>Secret Santa</Typography>
        <Stack divider={<Divider flexItem/>}>{secretSantas.map((pair,i)=><Stack key={i} direction="row" justifyContent="space-between" gap={2} sx={{py:1.5}}><Typography>{pair.giver.firstName} {pair.giver.lastName}</Typography><Typography aria-label="ha fatto il regalo a">→</Typography><Typography>{pair.recipient.firstName} {pair.recipient.lastName}</Typography></Stack>)}</Stack>
      </Box>
    </Stack>
  </LeaderboardPreview>;
}
