import { redirect } from 'next/navigation';
import Link from 'next/link';
import { Button, Stack } from '@mui/material';
import EditionFrame from '@/components/EditionFrame';
import { currentAccount } from '@/lib/auth';
import { officialFantaRpc } from '@/lib/fanta-official';
import { parseGiftRegistry } from '@/lib/gift-registry-contracts';
import GiftRegistryAdmin from './GiftRegistryAdmin';

export default async function GiftRegistryPage() {
  const account = await currentAccount();
  if (!account) redirect('/login');
  if (!account.isAdmin) redirect('/profilo');
  const initial = parseGiftRegistry(await officialFantaRpc('fanta_official_registry_admin'));
  return <EditionFrame title="Registrazione regali" wide>
    <Stack direction="row" justifyContent="space-between" mb={2}>
      <Button component={Link} href="/admin" variant="text">Amministrazione</Button>
      <Button component={Link} href="/admin/regolamento" variant="text">Regolamento e punteggi</Button>
    </Stack>
    <GiftRegistryAdmin initial={initial}/>
  </EditionFrame>;
}
