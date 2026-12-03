import { api, json, readBody, onlyFields } from '@/lib/api';
import { requireAdmin } from '@/lib/auth';
import { simulationId, revision } from '@/lib/simulations';
import { secretRpc } from '@/lib/secret-santa';
import { parseSimulation } from '@/lib/simulation-contracts';
export const POST = api(async (req: Request, context: { params: Promise<{ id: string }> }) => {
  await requireAdmin(); const id = simulationId((await context.params).id); const body = await readBody(req); onlyFields(body, ['revision']);
  return json(parseSimulation(await secretRpc('generate_simulation_participants', { p_game_id: id, p_revision: revision(body.revision) })));
});
