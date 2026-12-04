import { isObject } from '@/lib/contracts';
import { isAvatar, type Profile } from '@/lib/identity-contracts';
export type SimulationSummary = { id: string; name: string; createdAt: string; shared?: boolean };
export type SimulatedParticipant = Profile & { id: string };
export type Simulation = SimulationSummary & { revision: number; frozenAt: string | null; now: string; registrationsOpen: boolean; closesAt: string | null; locked: boolean; phase: SimulationPhase; participants: SimulatedParticipant[]; personalParticipant: SimulatedParticipant | null; participating: boolean; realParticipants?: SimulatedParticipant[]; invitationToken?: string | null };
export const PHASES = { setup: 'Preparazione', registration_open: 'Iscrizioni aperte', registration_closed: 'Iscrizioni chiuse', locked: 'Iscrizioni bloccate' } as const;
export type SimulationPhase = keyof typeof PHASES;
export function isUuid(value: unknown): value is string { return typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value); }
export function isTimestamp(value: unknown): value is string { return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:\d{2})$/.test(value) && Number.isFinite(Date.parse(value)); }
function summary(value: unknown): SimulationSummary {
  if (!isObject(value) || !isUuid(value.id) || typeof value.name !== 'string' || !value.name.trim() || !isTimestamp(value.createdAt)) throw new Error('Simulazione non valida.');
  if (value.shared !== undefined && typeof value.shared !== 'boolean') throw new Error('Partita non valida.');
  return { id: value.id, name: value.name, createdAt: value.createdAt, ...(value.shared === undefined ? {} : { shared: value.shared }) };
}
export function parseSimulations(value: unknown): SimulationSummary[] {
  if (!Array.isArray(value)) throw new Error('Elenco simulazioni non valido.');
  return value.map(summary);
}
export function parseSimulation(value: unknown): Simulation {
  const result = summary(value);
  if (!isObject(value) || typeof value.revision !== 'number' || !Number.isSafeInteger(value.revision) || value.revision < 0 || !isTimestamp(value.now) || (value.frozenAt !== null && !isTimestamp(value.frozenAt)) || (value.closesAt !== null && !isTimestamp(value.closesAt)) || typeof value.registrationsOpen !== 'boolean' || typeof value.locked !== 'boolean' || typeof value.phase !== 'string' || !Object.hasOwn(PHASES, value.phase) || !Array.isArray(value.participants)) throw new Error('Stato simulazione non valido.');
  const participant = (p: unknown): SimulatedParticipant => {
    if (!isObject(p) || !isUuid(p.id) || typeof p.firstName !== 'string' || !p.firstName || typeof p.lastName !== 'string' || !p.lastName || !isAvatar(p.avatarId)) throw new Error('Partecipante fittizio non valido.');
    return { id: p.id, firstName: p.firstName, lastName: p.lastName, avatarId: p.avatarId };
  };
  if (typeof value.participating !== 'boolean') throw new Error('Partecipazione alla simulazione non valida.');
  const personalParticipant = value.personalParticipant === null ? null : participant(value.personalParticipant);
  if (value.participating && !personalParticipant) throw new Error('Partecipante della simulazione assente.');
  const participants = value.participants.map(participant);
  if (value.realParticipants !== undefined && !Array.isArray(value.realParticipants)) throw new Error('Partecipanti non validi.');
  if (value.invitationToken !== undefined && value.invitationToken !== null && (typeof value.invitationToken !== 'string' || !/^[0-9a-f]{64}$/.test(value.invitationToken))) throw new Error('Invito non valido.');
  return { ...result, revision: value.revision, now: value.now, frozenAt: value.frozenAt, registrationsOpen: value.registrationsOpen, closesAt: value.closesAt, locked: value.locked, phase: value.phase as SimulationPhase, participants, personalParticipant, participating: value.participating,
    ...(Array.isArray(value.realParticipants) ? { realParticipants: value.realParticipants.map(participant) } : {}),
    ...(value.invitationToken === undefined ? {} : { invitationToken: value.invitationToken }) };
}
