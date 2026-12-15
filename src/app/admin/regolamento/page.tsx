import { redirect } from 'next/navigation';
import Link from 'next/link';
import { Button, Stack } from '@mui/material';
import EditionFrame from '@/components/EditionFrame';
import { currentAccount } from '@/lib/auth';
import { officialFantaRpc } from '@/lib/fanta-official';
import { parseRulesRegistry } from '@/lib/gift-registry-contracts';
import RulesAdmin from './RulesAdmin';

export default async function RulesAdminPage() {
  const account = await currentAccount();
  if (!account) redirect('/login');
  if (!account.isAdmin) redirect('/profilo');
  const initial = parseRulesRegistry(await officialFantaRpc('fanta_official_registry_admin'));
  return <EditionFrame title="Regolamento e punteggi" wide>
    <Stack direction="row" justifyContent="space-between" mb={2}>
      <Button component={Link} href="/admin" variant="text">Amministrazione</Button>
      <Button component={Link} href="/admin/regali" variant="text">Registrazione regali</Button>
    </Stack>
    <RulesAdmin initial={initial}/>
  </EditionFrame>;
}
