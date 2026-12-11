import { isObject } from '@/lib/contracts';
import { isAvatar, type AvatarId } from '@/lib/identity-contracts';
import { isTimestamp, isUuid } from '@/lib/simulation-contracts';

export const FANTA_PHASES = { setup: 'Attesa apertura squadre', teams: 'Composizione squadra', waiting_votes: 'Attesa votazioni', votes: 'Votazioni aperte', closed: 'Attesa risultati', published: 'Risultati pubblicati' } as const;
export const AWARD_CODES = ['best_wrapping', 'worst_wrapping', 'most_fitting'] as const;
export type AwardCode = typeof AWARD_CODES[number];
export const FANTA_REOPEN_PHASES = ['setup','teams','waiting_votes','votes','closed'] as const;
export type FantaPerson = { id: string; firstName: string; lastName: string; avatarId: AvatarId };
export type FantaCategory = { id: string; label: string; points: number };
export type FantaAward = { code: AwardCode; label: string; points: number };
export type FantaTeam = { ownerId: string; members: string[]; captainId: string | null };
export type FantaGift = { giverId: string; categoryIds: string[]; bonus: number };
export type FantaVote = { voterId: string; code: AwardCode; targetId: string };
export type FantaSummary = { id: string; name: string; createdAt: string };
export type Fanta = FantaSummary & {
  revision: number; now: string; teamOpensAt: string; teamClosesAt: string; votingClosesAt: string; phase: keyof typeof FANTA_PHASES;
  votingUnlocked: boolean; ballots: { voterId: string; confirmedAt: string }[];
  participants: FantaPerson[]; categories: FantaCategory[]; awards: FantaAward[]; teams: FantaTeam[]; gifts: FantaGift[]; votes: FantaVote[];
  scores: { teams: { ownerId: string; points: number; members: { id: string; points: number; captain: boolean }[] }[];
    winners: { code: AwardCode; participantId: string; votes: number; points: number }[] };
};
export const FANTA_ACTIONS = ['team','gift','category','delete_category','award','vote','ballot','open_votes','phase','clock','schedule','publish','generate_teams','generate_gifts','generate_votes'] as const;
export type FantaAction = typeof FANTA_ACTIONS[number];
function invalid(): never { throw new Error('Dati della simulazione non validi.'); }
function record(v: unknown): Record<string, unknown> { return isObject(v) ? v : invalid(); }
function uuid(v: unknown): string { return isUuid(v) ? v : invalid(); }
function text(v: unknown): string { return typeof v === 'string' && v.trim() && v.length <= 160 ? v : invalid(); }
function number(v: unknown): number { return typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= Number.MAX_SAFE_INTEGER ? v : invalid(); }
function time(v: unknown): string { return isTimestamp(v) ? v : invalid(); }
function list<T>(v: unknown, parse: (item: unknown) => T): T[] { return Array.isArray(v) ? v.map(parse) : invalid(); }
function code(v: unknown): AwardCode { return AWARD_CODES.includes(v as AwardCode) ? v as AwardCode : invalid(); }
function summary(v: unknown): FantaSummary { const r = record(v); return { id: uuid(r.id), name: text(r.name), createdAt: time(r.createdAt) }; }
export function parseFantaList(v: unknown): FantaSummary[] { return list(v, summary); }
export function parseFanta(v: unknown): Fanta {
  const r = record(v); const phase = r.phase;
  if (typeof phase !== 'string' || !Object.hasOwn(FANTA_PHASES, phase) || !Number.isInteger(r.revision) || number(r.revision) < 0 || typeof r.votingUnlocked !== 'boolean') invalid();
  const scores = record(r.scores);
  const result: Fanta = { ...summary(r), revision: number(r.revision), now: time(r.now), teamOpensAt: time(r.teamOpensAt), teamClosesAt: time(r.teamClosesAt), votingClosesAt: time(r.votingClosesAt), phase: phase as Fanta['phase'],
    votingUnlocked: r.votingUnlocked, ballots: list(r.ballots, v => { const b=record(v); return {voterId:uuid(b.voterId),confirmedAt:time(b.confirmedAt)}; }),
    participants: list(r.participants, v => { const p = record(v); if (!isAvatar(p.avatarId)) invalid(); return { id: uuid(p.id), firstName: text(p.firstName), lastName: text(p.lastName), avatarId: p.avatarId }; }),
    categories: list(r.categories, v => { const c = record(v); return { id: uuid(c.id), label: text(c.label), points: number(c.points) }; }),
    awards: list(r.awards, v => { const a = record(v); return { code: code(a.code), label: text(a.label), points: number(a.points) }; }),
    teams: list(r.teams, v => { const t = record(v); return { ownerId: uuid(t.ownerId), members: list(t.members, uuid), captainId: t.captainId === null ? null : uuid(t.captainId) }; }),
    gifts: list(r.gifts, v => { const g = record(v); return { giverId: uuid(g.giverId), categoryIds: list(g.categoryIds, uuid), bonus: number(g.bonus) }; }),
    votes: list(r.votes, v => { const x = record(v); return { voterId: uuid(x.voterId), targetId: uuid(x.targetId), code: code(x.code) }; }),
    scores: {
      teams: list(scores.teams, v => { const t = record(v); return { ownerId: uuid(t.ownerId), points: number(t.points), members: list(t.members, v => { const m = record(v); if (typeof m.captain !== 'boolean') invalid(); return { id: uuid(m.id), points: number(m.points), captain: m.captain }; }) }; }),
      winners: list(scores.winners, v => { const w = record(v); return { code: code(w.code), participantId: uuid(w.participantId), votes: number(w.votes), points: number(w.points) }; }),
    },
  };
  const people = new Set(result.participants.map(p => p.id)); const cats = new Set(result.categories.map(c => c.id));
  if (people.size !== result.participants.length || cats.size !== result.categories.length || result.awards.length !== 3 || new Set(result.awards.map(a => a.code)).size !== 3
    || result.teams.some(t => !people.has(t.ownerId) || t.members.length > 7 || new Set(t.members).size !== t.members.length || t.members.includes(t.ownerId) || t.members.some(id => !people.has(id)) || (t.captainId !== null && !t.members.includes(t.captainId)))
    || result.gifts.some(g => !people.has(g.giverId) || !g.categoryIds.length || g.categoryIds.some(id => !cats.has(id)))
    || result.votes.some(x => !people.has(x.voterId) || !people.has(x.targetId) || x.voterId === x.targetId)
    || new Set(result.ballots.map(b=>b.voterId)).size!==result.ballots.length || result.ballots.some(b=>!people.has(b.voterId))) invalid();
  return result;
}
export function points(value: number): string { return new Intl.NumberFormat('it-IT', { maximumFractionDigits: 1 }).format(value); }
