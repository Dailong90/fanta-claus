import { api, json, onlyFields, readBody } from '@/lib/api';
import { requireAdmin } from '@/lib/auth';
import { adminUserRpc, managedGameIds, managedUserId } from '@/lib/admin-users';
import { parseUserSaved } from '@/lib/admin-user-contracts';
import { noQuery } from '@/lib/secret-santa';
export const PATCH = api(async (req: Request, context: { params: Promise<{ id: string }> }) => {
  await requireAdmin(); noQuery(req); const id = managedUserId((await context.params).id);
  const body = await readBody(req); onlyFields(body, ['gameIds','expectedGameIds']);
  parseUserSaved(await adminUserRpc('admin_set_user_games', { p_user_id: id, p_game_ids: managedGameIds(body.gameIds), p_expected_game_ids: managedGameIds(body.expectedGameIds) }));
  return json({ ok: true });
});
