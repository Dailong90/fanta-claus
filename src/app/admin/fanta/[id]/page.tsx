import { redirect } from 'next/navigation';
import Link from 'next/link';
import { currentAccount } from '@/lib/auth';
import { fantaRpc } from '@/lib/fanta';
import { parseFanta } from '@/lib/fanta-contracts';
import { isUuid } from '@/lib/simulation-contracts';
import { ApiError } from '@/lib/api';
import EditionFrame from '@/components/EditionFrame';
import FantaEditor from './FantaEditor';
import { canPreviewFanta } from '@/lib/fanta-preview';
export default async function FantaDetailPage({params}: {params:Promise<{id:string}>}) {
  const account = await currentAccount(); if (!account) redirect('/login'); if (!account.isAdmin) redirect('/profilo');
  const {id} = await params; let initial;
  try { if (!isUuid(id)) throw new ApiError(404,'Simulazione non disponibile.'); initial = parseFanta(await fantaRpc('fanta_detail',{p_game_id:id})); }
  catch (e) { if (!(e instanceof ApiError) || ![403,404].includes(e.status)) throw e; return <EditionFrame title="Simulazione non disponibile"><Link href="/admin/fanta">Simulazioni Fanta</Link></EditionFrame>; }
  return <EditionFrame title={initial.name} wide><FantaEditor initial={initial} votingPreview={canPreviewFanta(account)}/></EditionFrame>;
}
