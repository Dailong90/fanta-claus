import { api, json, readBody, onlyFields } from '@/lib/api';
import { requireAdmin } from '@/lib/auth';
import { parseSimulation, parseSimulations } from '@/lib/simulation-contracts';
import { simulationRpc, simulationText } from '@/lib/simulations';
export const GET = api(async () => { await requireAdmin(); return json(parseSimulations(await simulationRpc('list_simulations'))); });
export const POST = api(async (req: Request) => {
  await requireAdmin(); const body = await readBody(req); onlyFields(body, ['name']);
  return json(parseSimulation(await simulationRpc('create_simulation', { p_name: simulationText(body.name, 'Nome', 100) })), 201);
});
