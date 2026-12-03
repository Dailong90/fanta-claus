import { api, json } from '@/lib/api';
import { requireAdmin } from '@/lib/auth';
import { manageSecret, noQuery, secretRpc } from '@/lib/secret-santa';
import { simulationId } from '@/lib/simulations';
import { parseSecretStatus } from '@/lib/secret-santa-contracts';
type Context = { params: Promise<{ id: string }> };
export const GET = api(async (req: Request, context: Context) => {
  await requireAdmin(); noQuery(req); return json(parseSecretStatus(await secretRpc('secret_admin_status', { p_game_id: simulationId((await context.params).id) })));
});
export const POST = api(async (req: Request, context: Context) => { await requireAdmin(); return json(await manageSecret(req, simulationId((await context.params).id))); });
