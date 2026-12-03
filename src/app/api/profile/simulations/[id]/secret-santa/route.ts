import { api, json, onlyFields, readBody } from '@/lib/api';
import { requireAccount } from '@/lib/auth';
import { simulationId } from '@/lib/simulations';
import { noQuery, secretRpc } from '@/lib/secret-santa';
import { parsePersonalSecret } from '@/lib/secret-santa-contracts';
type Context = { params: Promise<{ id: string }> };
export const dynamic = 'force-dynamic';
export const GET = api(async (req: Request, context: Context) => {
  await requireAccount(); noQuery(req);
  const id = simulationId((await context.params).id);
  return json(parsePersonalSecret(await secretRpc('my_simulation_secret', { p_game_id: id, p_reveal: false })));
});
export const POST = api(async (req: Request, context: Context) => {
  await requireAccount(); noQuery(req); onlyFields(await readBody(req), []);
  const id = simulationId((await context.params).id);
  return json(parsePersonalSecret(await secretRpc('my_simulation_secret', { p_game_id: id, p_reveal: true })));
});
