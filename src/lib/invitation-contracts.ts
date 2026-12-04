import { isObject } from '@/lib/contracts';
import { isUuid } from '@/lib/simulation-contracts';

export type Invitation = { id: string; name: string; registrationsOpen: boolean; participating: boolean };
export type SharedGame = { id: string; name: string; phase: 'waiting_draw' | 'waiting_unlock' | 'ready'; revealed: boolean };
export function isInvitationToken(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{64}$/.test(value);
}
export function parseInvitation(value: unknown): Invitation {
  if (!isObject(value) || !isUuid(value.id) || typeof value.name !== 'string' || !value.name.trim() || typeof value.registrationsOpen !== 'boolean' || typeof value.participating !== 'boolean') throw new Error('Invito non valido.');
  return { id: value.id, name: value.name, registrationsOpen: value.registrationsOpen, participating: value.participating };
}
export function parseSharedGame(value: unknown): SharedGame {
  if (!isObject(value) || !isUuid(value.id) || typeof value.name !== 'string' || !value.name.trim() || typeof value.phase !== 'string' || !['waiting_draw', 'waiting_unlock', 'ready'].includes(value.phase) || typeof value.revealed !== 'boolean' || (value.revealed && value.phase !== 'ready')) throw new Error('Partita non valida.');
  return { id: value.id, name: value.name, phase: value.phase as SharedGame['phase'], revealed: value.revealed };
}
