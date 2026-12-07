import { api, ApiError, json, onlyFields, readBody, textField } from '@/lib/api';
import { requireAdmin } from '@/lib/auth';
import { adminUserRpc, managedUserId } from '@/lib/admin-users';
import { parseUserSaved } from '@/lib/admin-user-contracts';
import { isChristmasAvatar } from '@/lib/avatars';
import { noQuery } from '@/lib/secret-santa';

export const POST = api(async (req: Request, context: { params: Promise<{ id: string }> }) => {
  await requireAdmin(); noQuery(req);
  const id = managedUserId((await context.params).id);
  const body = await readBody(req); onlyFields(body, ['firstName', 'lastName', 'avatarId']);
  const firstName = textField(body.firstName, 'nome', 80), lastName = textField(body.lastName, 'cognome', 80);
  if (!isChristmasAvatar(body.avatarId) || /[\u0000-\u001f\u007f]/.test(firstName + lastName)) throw new ApiError(400, 'Profilo non valido.');
  parseUserSaved(await adminUserRpc('admin_complete_user_profile', { p_user_id: id, p_first_name: firstName, p_last_name: lastName, p_avatar_id: body.avatarId }));
  return json({ ok: true });
});
