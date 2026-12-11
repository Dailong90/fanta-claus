import { redirect } from 'next/navigation';
import EditionFrame from '@/components/EditionFrame';
import { currentAccount } from '@/lib/auth';
import { ApiError } from '@/lib/api';
import { isUuid } from '@/lib/simulation-contracts';
import { secretRpc } from '@/lib/secret-santa';
import { parseSharedGame } from '@/lib/invitation-contracts';
import GameHome from './GameHome';
import { availableFantaPreview } from '@/lib/fanta-preview';
import FantaHomePreview from '@/components/FantaHomePreview';

export default async function SharedGamePage({ params }: { params: Promise<{ id: string }> }) {
  const account = await currentAccount(); if (!account) redirect('/login');
  const { id } = await params;
  let game;
  try {
    if (!isUuid(id)) throw new ApiError(404, 'Partita non disponibile.');
    game = parseSharedGame(await secretRpc('my_shared_game', { p_game_id: id }));
  } catch (error) {
    if (!(error instanceof ApiError) || ![403,404].includes(error.status)) throw error;
    return <EditionFrame title="Partita non disponibile">{null}</EditionFrame>;
  }
  const preview=await availableFantaPreview(account);
  return <EditionFrame title="Fanta Claus 2026" home><GameHome key={id} initial={game} fanta={preview?<FantaHomePreview {...preview}/>:undefined}/></EditionFrame>;
}
