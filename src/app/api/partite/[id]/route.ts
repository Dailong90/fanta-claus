import { api, json } from '@/lib/api';
import { requireAccount } from '@/lib/auth';
import { simulationId } from '@/lib/simulations';
import { secretRpc } from '@/lib/secret-santa';
import { parseSharedGame } from '@/lib/invitation-contracts';
export const GET = api(async (_req: Request, { params }: { params: Promise<{ id: string }> }) => {
  await requireAccount();
  return json(parseSharedGame(await secretRpc('my_shared_game', { p_game_id: simulationId((await params).id) })));
});
