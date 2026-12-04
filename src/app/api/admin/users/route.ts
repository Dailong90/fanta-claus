import { api, ApiError, json } from '@/lib/api';
import { requireAdmin } from '@/lib/auth';
import { adminUserRpc } from '@/lib/admin-users';
import { parseUserDirectory } from '@/lib/admin-user-contracts';
export const GET = api(async (req: Request) => {
  await requireAdmin(); const params = new URL(req.url).searchParams;
  if ([...params.keys()].some(k => !['search','page'].includes(k)) || params.getAll('search').length > 1 || params.getAll('page').length > 1) throw new ApiError(400, 'Parametri non consentiti.');
  const search = params.get('search') ?? '', rawPage = params.get('page') ?? '1';
  if (search.length > 200 || !/^[1-9]\d{0,5}$/.test(rawPage) || Number(rawPage) > 100000) throw new ApiError(400, 'Ricerca non valida.');
  return json(parseUserDirectory(await adminUserRpc('admin_users', { p_search: search, p_page: Number(rawPage) })));
});
