import { api, json, onlyFields, readBody } from '@/lib/api';
import { requireAdmin } from '@/lib/auth';
import { adminUserRpc, managedUserId } from '@/lib/admin-users';
import { parseUserSaved } from '@/lib/admin-user-contracts';
import { authPassword } from '@/lib/password-auth';
import { noQuery } from '@/lib/secret-santa';
export const PATCH = api(async (req: Request, context: { params: Promise<{ id: string }> }) => {
  await requireAdmin(); noQuery(req); const id = managedUserId((await context.params).id);
  const body = await readBody(req); onlyFields(body, ['password']);
  parseUserSaved(await adminUserRpc('admin_set_user_password', { p_user_id: id, p_password: authPassword(body.password, true) }));
  return json({ ok: true });
});
