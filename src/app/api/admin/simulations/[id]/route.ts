import { api, ApiError, json, readBody, onlyFields } from '@/lib/api';
import { requireAdmin } from '@/lib/auth';
import { isTimestamp, parseSimulation } from '@/lib/simulation-contracts';
import { simulationRpc, simulationId, simulationText, revision } from '@/lib/simulations';
type Context = { params: Promise<{ id: string }> };
export const GET = api(async (_req: Request, context: Context) => {
  await requireAdmin(); return json(parseSimulation(await simulationRpc('simulation_detail', { p_game_id: simulationId((await context.params).id) })));
});
export const PATCH = api(async (req: Request, context: Context) => {
  await requireAdmin(); const id = simulationId((await context.params).id); const body = await readBody(req);
  onlyFields(body, ['revision', 'name', 'registrationsOpen', 'closesAt', 'frozenAt']);
  if (typeof body.registrationsOpen !== 'boolean' || (body.closesAt !== null && !isTimestamp(body.closesAt)) || (body.frozenAt !== null && !isTimestamp(body.frozenAt))) throw new ApiError(400, 'Configurazione non valida.');
  return json(parseSimulation(await simulationRpc('configure_simulation', { p_game_id: id, p_revision: revision(body.revision), p_name: simulationText(body.name, 'Nome', 100), p_open: body.registrationsOpen, p_closes_at: body.closesAt, p_frozen_at: body.frozenAt })));
});
export const DELETE = api(async (req: Request, context: Context) => {
  await requireAdmin(); const id = simulationId((await context.params).id); const body = await readBody(req); onlyFields(body, ['revision', 'confirmation']);
  await simulationRpc('delete_simulation', { p_game_id: id, p_revision: revision(body.revision), p_confirmation: simulationText(body.confirmation, 'Conferma', 100) });
  return json({ deletedId: id });
});
