import { redirect } from 'next/navigation';
import { Button, Stack } from '@mui/material';
import EditionFrame from '@/components/EditionFrame';
import { currentAccount } from '@/lib/auth';
import { officialFantaRpc } from '@/lib/fanta-official';
import { parseGiftRegistry } from '@/lib/gift-registry-contracts';
import GiftRegistryAdmin from './GiftRegistryAdmin';
import {publicationStatus} from '@/lib/official-publication';
import {canViewSecretSantaPairs} from '@/lib/secret-santa-admin-reveal';

export default async function GiftRegistryPage() {
  const account = await currentAccount();
  if (!account) redirect('/login');
  if (!account.isAdmin) redirect('/profilo');
  const initial = parseGiftRegistry(await officialFantaRpc('fanta_official_registry_admin'));
  const {corrections}=await publicationStatus();
  return <EditionFrame title="Registrazione regali" wide>
    <Stack direction="row" flexWrap="wrap" gap={0.5} justifyContent="space-between" mb={2}>
      <Button href="/admin" variant="text">Amministrazione</Button>
      <Button href="/admin/regolamento" variant="text">Regolamento e punteggi</Button>
    </Stack>
    <GiftRegistryAdmin initial={initial} canEdit={!corrections||canViewSecretSantaPairs(account)}/>
  </EditionFrame>;
}
