import { redirect } from 'next/navigation';
import { currentAccount } from '@/lib/auth';
import { ApiError } from '@/lib/api';
import { canPreviewFanta, myFantaPreview } from '@/lib/fanta-preview';
import { isUuid } from '@/lib/simulation-contracts';
import FantaVotingView from './FantaVotingView';
import { availableOfficialFanta, officialFantaRpc } from '@/lib/fanta-official';
import { parseOfficialVoting } from '@/lib/official-voting-contracts';

export default async function VotingPreviewPage({searchParams}:{searchParams:Promise<{prova?:string|string[]}>}) {
  const account=await currentAccount();
  if (!account) redirect('/login');
  const {prova}=await searchParams;
  if (prova===undefined) {
    const official=await availableOfficialFanta(account);
    if (official) {
      const voting=parseOfficialVoting(await officialFantaRpc('fanta_official_voting_me'));
      if(!voting || (!voting.open&&!voting.confirmed))redirect('/profilo');
      return <FantaVotingView key={official.id} initial={voting} voterId={official.ownerId} participants={official.participants} official/>;
    }
  }
  if (!canPreviewFanta(account)) redirect('/profilo');
  if (prova!==undefined&&!isUuid(prova)) redirect('/profilo');
  let preview;
  try { preview=await myFantaPreview(account,prova as string|undefined); }
  catch(error) { if (!(error instanceof ApiError)||![403,404].includes(error.status)) throw error; redirect('/profilo'); }
  if (preview.sim.phase!=='votes') redirect('/profilo');
  return <FantaVotingView key={preview.sim.id} initial={preview.sim} voterId={preview.ownerId}/>;
}
