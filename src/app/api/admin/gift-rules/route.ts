import { api, ApiError, json, onlyFields, readBody } from '@/lib/api';
import { requireAdmin } from '@/lib/auth';
import { officialFantaRpc } from '@/lib/fanta-official';
import { parseRulesRegistry } from '@/lib/gift-registry-contracts';
import { noQuery } from '@/lib/secret-santa';

export const GET = api(async (req: Request) => {
  await requireAdmin(); noQuery(req);
  return json(parseRulesRegistry(await officialFantaRpc('fanta_official_rules_admin')));
});

export const PUT = api(async (req: Request) => {
  await requireAdmin(); noQuery(req);
  const body = await readBody(req); onlyFields(body, ['revision','rules']);
  if (typeof body.revision !== 'number' || !Number.isInteger(body.revision) || body.revision < 0 || !Array.isArray(body.rules)) throw new ApiError(400, 'Regolamento non valido.');
  for (const rule of body.rules) {
    if (typeof rule !== 'object' || rule === null || Array.isArray(rule)) throw new ApiError(400, 'Voce non valida.');
    const r = rule as Record<string, unknown>;
    if (Object.keys(r).some(key => !['key','kind','label','description','points','threshold','active','order'].includes(key))
        || typeof r.key !== 'string' || typeof r.kind !== 'string' || typeof r.label !== 'string' || r.label.trim().length < 1 || r.label.length > 100
        || typeof r.description !== 'string' || r.description.trim().length < 1 || r.description.length > 400
        || typeof r.active !== 'boolean' || typeof r.order !== 'number' || !Number.isInteger(r.order) || r.order < 0 || r.order > 999
        || (r.points !== null && (typeof r.points !== 'number' || !Number.isInteger(r.points) || Math.abs(r.points) > 999999))
        || (r.threshold !== null && (typeof r.threshold !== 'number' || !Number.isInteger(r.threshold) || r.threshold < 1 || r.threshold > 100))) throw new ApiError(400, 'Voce del regolamento non valida.');
  }
  return json(parseRulesRegistry(await officialFantaRpc('fanta_official_rules_save', { p_revision: body.revision, p_rules: body.rules })));
});
