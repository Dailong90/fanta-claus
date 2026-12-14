import { api, ApiError, json, onlyFields, readBody } from '@/lib/api';
import { requireAccount } from '@/lib/auth';
import { officialFantaRpc } from '@/lib/fanta-official';
import { parseOfficialFanta } from '@/lib/fanta-official-contracts';
import { noQuery } from '@/lib/secret-santa';
import { isUuid } from '@/lib/simulation-contracts';

export const GET = api(async (req: Request) => {
  const account = await requireAccount(); noQuery(req);
  if (!account.participating) throw new ApiError(403, 'Fanta Claus non disponibile.');
  const game = parseOfficialFanta(await officialFantaRpc('fanta_official_me'));
  if (!game) throw new ApiError(404, 'Fanta Claus non disponibile.');
  return json(game);
});

export const PATCH = api(async (req: Request) => {
  const account = await requireAccount(); noQuery(req);
  if (!account.participating) throw new ApiError(403, 'Fanta Claus non disponibile.');
  const body = await readBody(req); onlyFields(body, ['revision', 'members', 'captainId']);
  if (typeof body.revision !== 'number' || !Number.isInteger(body.revision) || body.revision < 0
    || !Array.isArray(body.members) || body.members.length > 7 || !body.members.every(isUuid)
    || new Set(body.members).size !== body.members.length || (body.captainId !== null && !isUuid(body.captainId))) {
    throw new ApiError(400, 'Squadra non valida.');
  }
  const game = parseOfficialFanta(await officialFantaRpc('fanta_official_save_team', {
    p_revision: body.revision, p_members: body.members, p_captain_id: body.captainId,
  }));
  if (!game) throw new ApiError(503, 'Salvataggio non riuscito.');
  return json(game);
});
