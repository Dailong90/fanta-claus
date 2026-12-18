import { isObject } from '@/lib/contracts';
import { AWARD_CODES, type AwardCode } from '@/lib/fanta-contracts';
import { isTimestamp, isUuid } from '@/lib/simulation-contracts';

export type VotingAward = { code: AwardCode; label: string };
export type VotingAdmin = { revision: number; closesAt: string | null; openedAt: string | null; awards: (VotingAward & { points: number })[] };
export type OfficialVoting = { revision: number; closesAt: string; open: boolean; confirmed: boolean; awards: VotingAward[]; votes: {code: AwardCode; targetId: string}[] };
function invalid(): never { throw new Error('Dati votazioni non validi.'); }
function row(value: unknown): Record<string, unknown> { return isObject(value) ? value : invalid(); }
function code(value: unknown): AwardCode { return typeof value === 'string' && AWARD_CODES.some(c => c === value) ? value as AwardCode : invalid(); }
function awards(value: unknown, admin: boolean): (VotingAward & {points?: number})[] {
  if (!Array.isArray(value) || value.length !== 3) invalid();
  const result = value.map(item => { const a=row(item); if (typeof a.label !== 'string' || !a.label.trim() || a.label.length > 160 || (admin && (typeof a.points !== 'number' || !Number.isInteger(a.points) || Math.abs(a.points)>100000))) invalid(); return {code:code(a.code),label:a.label,...(admin?{points:a.points as number}:{})}; });
  if (new Set(result.map(a=>a.code)).size!==3 || AWARD_CODES.some((c,i)=>result[i].code!==c)) invalid();
  return result;
}
export function parseVotingAdmin(value: unknown): VotingAdmin | null {
  if (value === null) return null;
  const r=row(value);
  if (typeof r.revision !== 'number' || !Number.isInteger(r.revision) || r.revision<0 || (r.closesAt!==null&&!isTimestamp(r.closesAt)) || (r.openedAt!==null&&!isTimestamp(r.openedAt))) invalid();
  return {revision:r.revision,closesAt:r.closesAt as string|null,openedAt:r.openedAt as string|null,awards:awards(r.awards,true) as VotingAdmin['awards']};
}
export function parseOfficialVoting(value: unknown): OfficialVoting | null {
  if (value === null) return null;
  const r=row(value);
  if (typeof r.revision !== 'number' || !Number.isInteger(r.revision) || r.revision<1 || !isTimestamp(r.closesAt) || typeof r.open !== 'boolean' || typeof r.confirmed !== 'boolean' || !Array.isArray(r.votes)) invalid();
  const votes=r.votes.map(v=>{const x=row(v);if(!isUuid(x.targetId))invalid();return {code:code(x.code),targetId:x.targetId};});
  if ((r.confirmed && votes.length!==3) || (!r.confirmed && votes.length!==0) || new Set(votes.map(v=>v.code)).size!==votes.length) invalid();
  return {revision:r.revision,closesAt:r.closesAt,open:r.open,confirmed:r.confirmed,awards:awards(r.awards,false),votes};
}
