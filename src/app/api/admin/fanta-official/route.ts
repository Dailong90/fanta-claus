import { api, ApiError, json, onlyFields, readBody } from '@/lib/api';
import { requireAdmin } from '@/lib/auth';
import { officialFantaRpc } from '@/lib/fanta-official';
import { parseOfficialAdmin } from '@/lib/fanta-official-contracts';
import { noQuery } from '@/lib/secret-santa';
import { isTimestamp } from '@/lib/simulation-contracts';

export const GET = api(async (req: Request) => {
  await requireAdmin(); noQuery(req);
  return json(parseOfficialAdmin(await officialFantaRpc('fanta_official_admin')));
});

export const PATCH = api(async (req: Request) => {
  await requireAdmin(); noQuery(req);
  const body = await readBody(req); onlyFields(body, ['revision', 'teamClosesAt']);
  if (typeof body.revision !== 'number' || !Number.isInteger(body.revision) || body.revision < 0 || !isTimestamp(body.teamClosesAt)) {
    throw new ApiError(400, 'Scadenza non valida.');
  }
  return json(parseOfficialAdmin(await officialFantaRpc('fanta_official_set_deadline', {
    p_revision: body.revision, p_deadline: body.teamClosesAt,
  })));
});
