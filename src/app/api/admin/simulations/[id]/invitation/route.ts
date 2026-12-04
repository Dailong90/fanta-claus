import { api, json, onlyFields, readBody } from '@/lib/api';
import { requireAdmin } from '@/lib/auth';
import { revision, simulationId, simulationRpc } from '@/lib/simulations';
import { parseSimulation } from '@/lib/simulation-contracts';
export const POST = api(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  await requireAdmin(); const body = await readBody(req); onlyFields(body, ['revision']);
  return json(parseSimulation(await simulationRpc('create_simulation_invitation', { p_game_id: simulationId((await params).id), p_revision: revision(body.revision) })));
});
