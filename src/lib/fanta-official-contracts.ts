import { isObject } from '@/lib/contracts';
import { isAvatar } from '@/lib/identity-contracts';
import { isTimestamp, isUuid } from '@/lib/simulation-contracts';
import type { FantaPerson } from '@/lib/fanta-contracts';

export type OfficialTeam = { members: string[]; captainId: string | null };
export type OfficialFanta = {
  id: string; ownerId: string; revision: number; now: string; teamClosesAt: string;
  phase: 'teams' | 'closed'; participants: FantaPerson[]; team: OfficialTeam | null;
};
export type OfficialAdmin = {
  revision: number; now: string; teamClosesAt: string | null;
  participants: FantaPerson[];
  teams: (OfficialTeam & { ownerId: string; revision: number })[];
};

function invalid(): never { throw new Error('Dati Fanta Claus non validi.'); }
function record(value: unknown): Record<string, unknown> { return isObject(value) ? value : invalid(); }
function uuid(value: unknown): string { return isUuid(value) ? value : invalid(); }
function timestamp(value: unknown): string { return isTimestamp(value) ? value : invalid(); }
function version(value: unknown): number { return typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : invalid(); }
function people(value: unknown): FantaPerson[] {
  if (!Array.isArray(value)) invalid();
  const result = value.map(item => {
    const row = record(item);
    if (typeof row.firstName !== 'string' || !row.firstName || typeof row.lastName !== 'string' || !row.lastName || !isAvatar(row.avatarId)) invalid();
    return { id: uuid(row.id), firstName: row.firstName, lastName: row.lastName, avatarId: row.avatarId };
  });
  if (new Set(result.map(person => person.id)).size !== result.length) invalid();
  return result;
}
function team(value: unknown, ownerId: string, roster: Set<string>): OfficialTeam {
  const row = record(value);
  if (!Array.isArray(row.members) || row.members.length < 1 || row.members.length > 7) invalid();
  const members = row.members.map(uuid);
  const captainId = row.captainId === null ? null : uuid(row.captainId);
  if (new Set(members).size !== members.length || members.includes(ownerId) || members.some(id => !roster.has(id)) || (captainId !== null && !members.includes(captainId))) invalid();
  return { members, captainId };
}
export function parseOfficialFanta(value: unknown): OfficialFanta | null {
  if (value === null) return null;
  const row = record(value);
  const participants = people(row.participants);
  const ownerId = uuid(row.ownerId);
  const roster = new Set(participants.map(person => person.id));
  if (!roster.has(ownerId) || (row.phase !== 'teams' && row.phase !== 'closed')) invalid();
  return { id: uuid(row.id), ownerId, revision: version(row.revision), now: timestamp(row.now),
    teamClosesAt: timestamp(row.teamClosesAt), phase: row.phase,
    participants, team: row.team === null ? null : team(row.team, ownerId, roster) };
}
export function parseOfficialAdmin(value: unknown): OfficialAdmin {
  const row = record(value);
  const participants = people(row.participants);
  const roster = new Set(participants.map(person => person.id));
  if (!Array.isArray(row.teams)) invalid();
  const teams = row.teams.map(item => {
    const entry = record(item); const ownerId = uuid(entry.ownerId);
    if (!roster.has(ownerId)) invalid();
    return { ownerId, revision: version(entry.revision), ...team(entry, ownerId, roster) };
  });
  if (new Set(teams.map(entry => entry.ownerId)).size !== teams.length) invalid();
  return { revision: version(row.revision), now: timestamp(row.now),
    teamClosesAt: row.teamClosesAt === null ? null : timestamp(row.teamClosesAt), participants, teams };
}
