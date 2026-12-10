import { redirect } from 'next/navigation';
import { currentAccount } from '@/lib/auth';
import { ApiError } from '@/lib/api';
import { canPreviewFanta, myFantaPreview } from '@/lib/fanta-preview';
import { isUuid } from '@/lib/simulation-contracts';
import FantaVotingView from './FantaVotingView';

export default async function VotingPreviewPage({searchParams}:{searchParams:Promise<{prova?:string|string[]}>}) {
  const account=await currentAccount();
  if (!account) redirect('/login');
  if (!canPreviewFanta(account)) redirect('/profilo');
  const {prova}=await searchParams;
  if (prova!==undefined&&!isUuid(prova)) redirect('/profilo');
  let preview;
  try { preview=await myFantaPreview(account,prova as string|undefined); }
  catch(error) { if (!(error instanceof ApiError)||![403,404].includes(error.status)) throw error; redirect('/profilo'); }
  if (preview.sim.phase!=='votes') redirect('/profilo');
  return <FantaVotingView key={preview.sim.id} initial={preview.sim} voterId={preview.ownerId}/>;
}
