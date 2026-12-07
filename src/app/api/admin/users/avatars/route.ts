import { api, json } from '@/lib/api';
import { requireAdmin } from '@/lib/auth';
import { adminUserRpc } from '@/lib/admin-users';
import { parseAvailableAvatars } from '@/lib/avatars';
import { noQuery } from '@/lib/secret-santa';

export const GET = api(async (req: Request) => {
  await requireAdmin(); noQuery(req);
  return json(parseAvailableAvatars(await adminUserRpc('admin_available_avatars')));
});
