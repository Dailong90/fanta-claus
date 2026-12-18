import { api, json, onlyFields, readBody } from '@/lib/api';
import { requireAdmin } from '@/lib/auth';
import { officialFantaRpc } from '@/lib/fanta-official';
import { parseOfficialScoreStatus } from '@/lib/official-scoring-contracts';
import { noQuery } from '@/lib/secret-santa';
export const GET=api(async(req:Request)=>{await requireAdmin();noQuery(req);return json(parseOfficialScoreStatus(await officialFantaRpc('fanta_official_score_status')));});
export const POST=api(async(req:Request)=>{await requireAdmin();noQuery(req);onlyFields(await readBody(req),[]);return json(parseOfficialScoreStatus(await officialFantaRpc('fanta_official_score_calculate')));});
