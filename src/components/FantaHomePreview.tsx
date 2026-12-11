import Link from 'next/link';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import {FANTA_PHASES,type Fanta} from '@/lib/fanta-contracts';

export default function FantaHomePreview({sim,ownerId}:{sim:Fanta;ownerId:string}) {
  const team=sim.teams.find(team=>team.ownerId===ownerId);
  const complete=team?.members.length===7&&team.captainId!==null;
  const voting=sim.phase==='votes'&&!sim.ballots.some(ballot=>ballot.voterId===ownerId);
  return <Stack component="section" spacing={2} aria-label={sim.name} sx={{textAlign:'center'}}>
    <Typography component="h2" variant="h5" sx={{overflowWrap:'anywhere'}}>{sim.name}</Typography>
    <Typography role="status">{FANTA_PHASES[sim.phase]}</Typography>
    {sim.phase==='teams'&&<Button component={Link} href="/profilo/squadra" variant="contained">{complete?'Modifica squadra':'Crea squadra'}</Button>}
    {voting&&<Button component={Link} href={`/profilo/votazioni?prova=${sim.id}`} variant="contained">Votazioni da fare</Button>}
    {sim.phase==='published'?<Button component={Link} href="/profilo" variant="contained">Scopri punteggio</Button>:<>
      <Button component={Link} href="/profilo/regole" variant="outlined">Regole</Button>
      <Button component={Link} href="/profilo" variant="contained">Vai al profilo</Button>
    </>}
  </Stack>;
}
