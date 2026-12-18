import { redirect } from 'next/navigation';
import { Alert, Box, Button, Divider, Stack, Typography } from '@mui/material';
import EditionFrame from '@/components/EditionFrame';
import { ApiError } from '@/lib/api';
import { currentAccount } from '@/lib/auth';
import { officialFantaRpc } from '@/lib/fanta-official';
import { canViewSecretSantaPairs, parseSecretSantaPairs, type SecretSantaPair } from '@/lib/secret-santa-admin-reveal';

export const dynamic = 'force-dynamic';

export default async function SecretSantaAdminPage() {
  const account = await currentAccount();
  if (!account) redirect('/login');
  if (!canViewSecretSantaPairs(account)) redirect('/profilo');

  let pairs: SecretSantaPair[] | null = null;
  try {
    pairs = parseSecretSantaPairs(await officialFantaRpc('fanta_official_secret_santa_admin_reveal'));
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 409) throw error;
  }

  return <EditionFrame title="Secret Santa" wide>
    <Button href="/admin" variant="text" sx={{mb:2}}>Amministrazione</Button>
    {pairs === null ? <Alert severity="info">Registrazioni non ancora complete.</Alert> :
      <Stack component="ul" divider={<Divider flexItem/>} sx={{m:0,p:0,listStyle:'none'}}>
        {pairs.map((pair, index) => <Box component="li" key={index} sx={{py:1.5}}>
          <Stack direction={{xs:'column', sm:'row'}} gap={{xs:1,sm:4}}>
            <Box sx={{flex:1,minWidth:0}}><Typography variant="body2" color="text.secondary">Donatore</Typography><Typography sx={{overflowWrap:'anywhere'}}>{pair.giver.firstName} {pair.giver.lastName}</Typography></Box>
            <Box sx={{flex:1,minWidth:0}}><Typography variant="body2" color="text.secondary">Destinatario</Typography><Typography sx={{overflowWrap:'anywhere'}}>{pair.recipient.firstName} {pair.recipient.lastName}</Typography></Box>
          </Stack>
        </Box>)}
      </Stack>}
  </EditionFrame>;
}
