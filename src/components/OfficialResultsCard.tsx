import Link from 'next/link';
import {Box,Button,Stack,Typography} from '@mui/material';

export default function OfficialResultsCard(){
  return <Box component="section" aria-labelledby="official-results-card" sx={{p:{xs:2,sm:3},border:1,borderColor:'divider',borderRadius:3}}>
    <Stack direction={{xs:'column',sm:'row'}} alignItems={{xs:'flex-start',sm:'center'}} spacing={2}>
      <Typography id="official-results-card" component="h2" variant="h6" sx={{flex:1,fontWeight:700}}>Classifica Fanta Claus</Typography>
      <Button component={Link} href="/classifica" variant="contained">Vai alla classifica</Button>
    </Stack>
  </Box>;
}
