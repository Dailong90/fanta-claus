import { isObject } from '@/lib/contracts';
import { parseProfile, type Profile } from '@/lib/identity-contracts';
import { isTimestamp, isUuid } from '@/lib/simulation-contracts';

export type PersonalSecret = { phase: 'not_enrolled' | 'waiting' | 'ready' | 'revealed'; scheduledAt: string | null; recipient: Profile | null };
export type SecretStatus = {
  gameId: string; revision: number; generation: number; scheduledAt: string | null; drawnAt: string | null; unlockedAt: string | null;
  registrationOpen: boolean; enrollmentLocked: boolean; closesAt: string | null; now: string;
  participantCount: number; assignmentCount: number; distinctRecipientCount: number; selfAssignmentCount: number;
  scheduleError: 'insufficient_participants' | 'registrations_open' | 'inactive' | 'failed' | null;
};
export const SECRET_ACTIONS = ['schedule', 'draw', 'cancel', 'unlock'] as const;
export type SecretAction = typeof SECRET_ACTIONS[number];
const nullableTime = (v: unknown): v is string | null => v === null || isTimestamp(v);
const integer = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
export function parsePersonalSecret(value: unknown): PersonalSecret {
  if (!isObject(value) || !['not_enrolled', 'waiting', 'ready', 'revealed'].includes(String(value.phase)) || !nullableTime(value.scheduledAt)) throw new Error('Secret Santa non disponibile.');
  if (value.phase !== 'revealed' && value.recipient !== null) throw new Error('Risposta Secret Santa non valida.');
  return { phase: value.phase as PersonalSecret['phase'], scheduledAt: value.scheduledAt, recipient: value.phase === 'revealed' ? parseProfile(value.recipient) : null };
}
export function parseSecretStatus(v: unknown): SecretStatus {
  if (!isObject(v) || !isUuid(v.gameId) || !integer(v.revision) || !integer(v.generation) || !nullableTime(v.scheduledAt) || !nullableTime(v.drawnAt) || !nullableTime(v.unlockedAt)
    || !nullableTime(v.closesAt) || !isTimestamp(v.now) || typeof v.registrationOpen !== 'boolean' || typeof v.enrollmentLocked !== 'boolean'
    || !integer(v.participantCount) || !integer(v.assignmentCount) || !integer(v.distinctRecipientCount) || !integer(v.selfAssignmentCount)
    || (v.scheduleError !== null && !['insufficient_participants','registrations_open','inactive','failed'].includes(String(v.scheduleError)))) throw new Error('Stato del sorteggio non valido.');
  return { gameId: v.gameId, revision: v.revision, generation: v.generation, scheduledAt: v.scheduledAt, drawnAt: v.drawnAt, unlockedAt: v.unlockedAt, registrationOpen: v.registrationOpen,
    enrollmentLocked: v.enrollmentLocked, closesAt: v.closesAt, now: v.now, participantCount: v.participantCount, assignmentCount: v.assignmentCount,
    distinctRecipientCount: v.distinctRecipientCount, selfAssignmentCount: v.selfAssignmentCount, scheduleError: v.scheduleError as SecretStatus['scheduleError'] };
}
