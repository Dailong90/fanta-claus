import { redirect } from 'next/navigation';
import Link from 'next/link';
import { currentAccount } from '@/lib/auth';
import { canPreviewFanta, myFantaPreview } from '@/lib/fanta-preview';
import { ApiError } from '@/lib/api';
import EditionFrame from '@/components/EditionFrame';
import FantaSquadView from './FantaSquadView';

export default async function SquadPreviewPage() {
  const account = await currentAccount();
  if (!account) redirect('/login');
  if (!canPreviewFanta(account)) redirect('/profilo');
  let preview;
  try {
    preview = await myFantaPreview(account);
  } catch (error) {
    if (!(error instanceof ApiError) || ![403, 404].includes(error.status)) throw error;
    return <EditionFrame title="Simulazione non disponibile"><Link href="/profilo">Profilo</Link></EditionFrame>;
  }
  return <FantaSquadView initial={preview.sim} ownerId={preview.ownerId}/>;
}
