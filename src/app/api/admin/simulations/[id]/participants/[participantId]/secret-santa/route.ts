import { api, json, readBody, onlyFields } from '@/lib/api';
import { requireAdmin } from '@/lib/auth';
import { simulationId } from '@/lib/simulations';
import { secretRpc, noQuery } from '@/lib/secret-santa';
import { parsePersonalSecret } from '@/lib/secret-santa-contracts';
type Context = { params: Promise<{ id: string; participantId: string }> };
async function personal(req: Request, context: Context, reveal: boolean) {
  await requireAdmin(); noQuery(req); const { id, participantId } = await context.params;
  if (reveal) onlyFields(await readBody(req), []);
  return json(parsePersonalSecret(await secretRpc('simulation_secret', { p_game_id: simulationId(id), p_participant_id: simulationId(participantId), p_reveal: reveal })));
}
export const GET = api((req: Request, context: Context) => personal(req, context, false));
export const POST = api((req: Request, context: Context) => personal(req, context, true));
