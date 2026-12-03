import { api, ApiError, json, readBody, onlyFields } from '@/lib/api';
import { requireAdmin } from '@/lib/auth';
import { isAvatar } from '@/lib/identity-contracts';
import { parseSimulation } from '@/lib/simulation-contracts';
import { simulationId, simulationText, simulationRpc, revision } from '@/lib/simulations';
type Context = { params: Promise<{ id: string }> };
function mutate(action: 'create' | 'update' | 'delete') {
  return api(async (req: Request, context: Context) => {
    await requireAdmin(); const id = simulationId((await context.params).id); const body = await readBody(req);
    onlyFields(body, action === 'create' ? ['revision','firstName','lastName','avatarId'] : action === 'delete' ? ['revision','participantId'] : ['revision','participantId','firstName','lastName','avatarId']);
    if (action !== 'delete' && (!isAvatar(body.avatarId) || !['santa','reindeer','elf','snowman'].includes(String(body.avatarId)))) throw new ApiError(400, 'Avatar non valido.');
    return json(parseSimulation(await simulationRpc('simulation_participant', { p_game_id: id, p_revision: revision(body.revision), p_action: action, p_participant_id: action === 'create' ? null : simulationId(body.participantId), p_first_name: action === 'delete' ? null : simulationText(body.firstName, 'Nome', 80), p_last_name: action === 'delete' ? null : simulationText(body.lastName, 'Cognome', 80), p_avatar_id: action === 'delete' ? null : body.avatarId })));
  });
}
export const POST = mutate('create');
export const PATCH = mutate('update');
export const DELETE = mutate('delete');
