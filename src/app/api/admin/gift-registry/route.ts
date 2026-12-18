import { api, ApiError, json, onlyFields, readBody } from '@/lib/api';
import { requireAdmin } from '@/lib/auth';
import { officialFantaRpc } from '@/lib/fanta-official';
import { parseGiftRegistry } from '@/lib/gift-registry-contracts';
import { noQuery } from '@/lib/secret-santa';
import { isUuid } from '@/lib/simulation-contracts';

export const GET = api(async (req: Request) => {
  await requireAdmin(); noQuery(req);
  return json(parseGiftRegistry(await officialFantaRpc('fanta_official_registry_admin')));
});

export const PUT = api(async (req: Request) => {
  await requireAdmin(); noQuery(req);
  const body = await readBody(req); onlyFields(body, ['recipientId','delivery','categoryKey','notes','malusKeys','manualSpecialKeys','revision']);
  if (!isUuid(body.recipientId) || !['delivered','not_delivered'].includes(String(body.delivery))
      || (body.categoryKey !== null && typeof body.categoryKey !== 'string') || typeof body.notes !== 'string' || body.notes.length > 1000
      || !Array.isArray(body.malusKeys) || body.malusKeys.some(x => typeof x !== 'string')
      || !Array.isArray(body.manualSpecialKeys) || body.manualSpecialKeys.some(x => typeof x !== 'string')
      || (body.revision !== null && (typeof body.revision !== 'number' || !Number.isInteger(body.revision) || body.revision < 1))) {
    throw new ApiError(400, 'Registrazione non valida.');
  }
  if (new Set(body.malusKeys).size !== body.malusKeys.length || new Set(body.manualSpecialKeys).size !== body.manualSpecialKeys.length) throw new ApiError(400, 'Selezione non valida.');
  return json(parseGiftRegistry(await officialFantaRpc('fanta_official_gift_save', {
    p_recipient: body.recipientId, p_delivery: body.delivery, p_category: body.categoryKey,
    p_notes: body.notes, p_malus: body.malusKeys, p_specials: body.manualSpecialKeys, p_revision: body.revision,
  })));
});
