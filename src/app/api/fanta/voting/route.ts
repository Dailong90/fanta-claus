import { api, ApiError, json, onlyFields, readBody } from '@/lib/api';
import { requireAccount } from '@/lib/auth';
import { officialFantaRpc } from '@/lib/fanta-official';
import { parseOfficialVoting } from '@/lib/official-voting-contracts';
import { noQuery } from '@/lib/secret-santa';

export const GET=api(async (req:Request)=>{await requireAccount();noQuery(req);return json(parseOfficialVoting(await officialFantaRpc('fanta_official_voting_me')));});
export const POST=api(async (req:Request)=>{
  await requireAccount();noQuery(req);const body=await readBody(req);onlyFields(body,['revision','target','votes']);
  if (body.target!=='recipient' || typeof body.revision!=='number' || !Number.isInteger(body.revision) || body.revision<1 || !Array.isArray(body.votes) || body.votes.length!==3) throw new ApiError(400,'Voti non validi.');
  return json(parseOfficialVoting(await officialFantaRpc('fanta_official_recipient_ballot_submit',{p_revision:body.revision,p_votes:body.votes})));
});
