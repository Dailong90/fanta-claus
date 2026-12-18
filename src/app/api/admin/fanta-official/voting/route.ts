import { api, ApiError, json, onlyFields, readBody } from '@/lib/api';
import { requireAdmin } from '@/lib/auth';
import { officialFantaRpc } from '@/lib/fanta-official';
import { parseVotingAdmin } from '@/lib/official-voting-contracts';
import { noQuery } from '@/lib/secret-santa';
import { isTimestamp } from '@/lib/simulation-contracts';

export const GET=api(async (req:Request)=>{await requireAdmin();noQuery(req);return json(parseVotingAdmin(await officialFantaRpc('fanta_official_voting_admin')));});
export const PUT=api(async (req:Request)=>{
  await requireAdmin();noQuery(req);const b=await readBody(req);onlyFields(b,['revision','closesAt','awards','open']);
  if(typeof b.revision!=='number'||!Number.isInteger(b.revision)||b.revision<0||!isTimestamp(b.closesAt)||!Array.isArray(b.awards)||typeof b.open!=='boolean')throw new ApiError(400,'Configurazione non valida.');
  return json(parseVotingAdmin(await officialFantaRpc('fanta_official_voting_configure',{p_revision:b.revision,p_closes:b.closesAt,p_awards:b.awards,p_open:b.open})));
});
