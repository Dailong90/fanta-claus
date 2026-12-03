import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import EditionFrame from '@/components/EditionFrame';
import LinkButton from '@/components/LinkButton';
import { currentEdition } from '@/lib/edition';
import { currentAccount } from '@/lib/auth';
export const dynamic = 'force-dynamic';
export default async function HomePage() {
  const [edition, account] = await Promise.all([currentEdition(), currentAccount()]);
  return <EditionFrame title="Fanta Claus 2026" home><Stack spacing={3} alignItems="center">
    <Chip label={account?.participating ? 'Iscrizione confermata' : edition.registrationsOpen ? 'Iscrizioni aperte' : 'Iscrizioni chiuse'} color={account?.participating ? 'secondary' : 'default'} />
    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} justifyContent="center" sx={{ width: '100%' }}><LinkButton href={account ? '/profilo' : '/login'} variant="contained" size="large">{account ? 'Vai al profilo' : 'Accedi con la tua email'}</LinkButton>{!account && edition.registrationsOpen && <LinkButton href="/login?mode=register" variant="outlined">Crea un account</LinkButton>}{account?.isAdmin && <LinkButton href="/admin" variant="outlined">Amministrazione 2026</LinkButton>}</Stack>
  </Stack></EditionFrame>;
}
