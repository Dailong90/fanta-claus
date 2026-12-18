import {redirect} from 'next/navigation';
import {Alert,Box,Button,Chip,Divider,Stack,Typography} from '@mui/material';
import EditionFrame from '@/components/EditionFrame';
import AvatarImage from '@/components/AvatarImage';
import {ApiError} from '@/lib/api';
import {currentAccount} from '@/lib/auth';
import {officialFantaRpc} from '@/lib/fanta-official';
import {canViewSecretSantaPairs} from '@/lib/secret-santa-admin-reveal';
import {parseResultsPreview,type ResultsPreview} from '@/lib/official-results-preview';
import {resultsPublished} from '@/lib/official-publication';
import PublishResults from './PublishResults';

export const dynamic='force-dynamic';
const format=new Intl.NumberFormat('it-IT',{maximumFractionDigits:1});
const signed=(n:number)=>`${n>0?'+':''}${format.format(n)}`;
const names=(a:{firstName:string;lastName:string},b:{firstName:string;lastName:string})=>a.lastName.localeCompare(b.lastName,'it')||a.firstName.localeCompare(b.firstName,'it');
const ranking=<T extends {points:number;firstName:string;lastName:string}>(values:T[])=>[...values].sort((a,b)=>b.points-a.points||names(a,b));

export default async function ResultsPreviewPage(){
  const account=await currentAccount();if(!account)redirect('/login');if(!canViewSecretSantaPairs(account))redirect('/profilo');
  let preview:ResultsPreview|null=null;
  try{preview=parseResultsPreview(await officialFantaRpc('fanta_official_results_preview'));}
  catch(e){if(!(e instanceof ApiError)||e.status!==409)throw e;}
  const teams=preview?ranking(preview.teams):[],participants=preview?ranking(preview.participants):[];
  const published=await resultsPublished();
  return <EditionFrame title="Anteprima risultati" wide>
    <Button href="/admin" variant="text" sx={{mb:2}}>Amministrazione</Button>
    {!preview?<Alert severity="info">Calcolo non disponibile o da aggiornare.</Alert>:<Stack spacing={4}>
      <PublishResults published={published}/>
      <Box component="section" aria-labelledby="teams-heading">
        <Typography id="teams-heading" component="h2" variant="h5" fontWeight={700} mb={1}>Classifica squadre</Typography>
        <Stack component="ol" spacing={1} sx={{m:0,p:0,listStyle:'none'}}>{teams.map(team=>{
          const place=teams.findIndex(t=>t.points===team.points)+1;
          return <Box component="li" key={team.ownerId}><Box component="details" sx={{border:'1px solid',borderColor:'divider',borderRadius:2,p:1.5}}>
            <Stack component="summary" direction="row" alignItems="center" gap={1.5} sx={{cursor:'pointer',minHeight:44}}>
              <Typography fontWeight={700} aria-label={`${place}º posto`}>{place}°</Typography><AvatarImage avatarId={team.avatarId} size={40}/>
              <Typography sx={{flex:1,minWidth:0,overflowWrap:'anywhere'}} fontWeight={700}>{team.firstName} {team.lastName}</Typography>
              <Typography fontWeight={700}>{format.format(team.points)} punti</Typography>
            </Stack>
            <Stack component="ul" divider={<Divider flexItem/>} spacing={0} sx={{listStyle:'none',m:0,mt:1,p:0}}>{team.members.map(member=><Box component="li" key={member.id} sx={{py:1}}>
              <Stack direction="row" gap={1} alignItems="center"><Typography sx={{flex:1}} fontWeight={600}>{member.firstName} {member.lastName}</Typography>{member.captain&&<Chip size="small" label="Capitano"/>}<Typography fontWeight={700}>{format.format(member.contribution)} punti</Typography></Stack>
              <Typography variant="body2" color="text.secondary">Punti individuali: {format.format(member.individualPoints)}</Typography>
              {member.clonePoints!==0&&<Typography variant="body2" color="text.secondary">{preview.cloneLabel}: {signed(member.clonePoints)}</Typography>}
              {member.captain&&<Typography variant="body2" color="text.secondary">Moltiplicatore capitano: ×1,5</Typography>}
              {member.patatrac!==0&&<Typography variant="body2" color="text.secondary">{preview.patatracLabel}: {signed(member.patatrac)}</Typography>}
            </Box>)}</Stack>
            {team.bonuses.map((bonus,i)=><Typography key={`${bonus.label}-${i}`} sx={{mt:1}}>{bonus.label}: {signed(bonus.points)}</Typography>)}
          </Box></Box>;
        })}</Stack>
      </Box>
      <Box component="section" aria-labelledby="people-heading">
        <Typography id="people-heading" component="h2" variant="h5" fontWeight={700} mb={1}>Partecipanti</Typography>
        <Stack component="ul" spacing={1} sx={{m:0,p:0,listStyle:'none'}}>{participants.map(person=><Box component="li" key={person.id}><Box component="details" sx={{border:'1px solid',borderColor:'divider',borderRadius:2,p:1.5}}>
          <Stack component="summary" direction="row" alignItems="center" gap={1.5} sx={{cursor:'pointer',minHeight:44}}>
            <AvatarImage avatarId={person.avatarId} size={40}/><Typography sx={{flex:1,minWidth:0,overflowWrap:'anywhere'}} fontWeight={700}>{person.firstName} {person.lastName}</Typography>
            {person.mvp&&<Chip label="MVP" size="small" color="primary"/>}<Typography fontWeight={700}>{format.format(person.points)} punti</Typography>
          </Stack>
          <Stack component="ul" spacing={0.5} sx={{listStyle:'none',m:0,mt:1,p:0}}>{person.details.map((detail,i)=><Stack component="li" direction="row" justifyContent="space-between" gap={1} key={`${detail.label}-${i}`}><Typography>{detail.label}</Typography><Typography>{signed(detail.points)}</Typography></Stack>)}</Stack>
        </Box></Box>)}</Stack>
      </Box>
    </Stack>}
  </EditionFrame>;
}
