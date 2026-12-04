import { api, ApiError, json, onlyFields, readBody } from '@/lib/api';
import { requireAdmin } from '@/lib/auth';
import { adminUserRpc, managedUserId } from '@/lib/admin-users';
import { parseUserSaved } from '@/lib/admin-user-contracts';
import { noQuery } from '@/lib/secret-santa';
export const DELETE = api(async (req: Request, context: { params: Promise<{ id: string }> }) => {
  await requireAdmin(); noQuery(req); const id = managedUserId((await context.params).id);
  const body = await readBody(req); onlyFields(body, ['confirmation']);
  if (typeof body.confirmation !== 'string' || !body.confirmation || body.confirmation.length > 254) throw new ApiError(400, 'Conferma non valida.');
  parseUserSaved(await adminUserRpc('admin_delete_user', { p_user_id: id, p_confirmation: body.confirmation }));
  return json({ ok: true });
});
