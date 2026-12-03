import { api, json } from '@/lib/api';
import { requireAdmin } from '@/lib/auth';
import { manageSecret, noQuery, secretRpc } from '@/lib/secret-santa';
import { parseSecretStatus } from '@/lib/secret-santa-contracts';
export const GET = api(async (req: Request) => {
  await requireAdmin(); noQuery(req); return json(parseSecretStatus(await secretRpc('secret_admin_status', { p_game_id: null })));
});
export const POST = api(async (req: Request) => { await requireAdmin(); return json(await manageSecret(req, null)); });
