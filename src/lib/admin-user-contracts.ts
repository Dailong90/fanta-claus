import { isObject as isRecord } from './contracts';
import { parseProfile, type Profile } from './identity-contracts';
import { isTimestamp, isUuid } from './simulation-contracts';

export type DeletionBlock = 'self' | 'admin' | 'drawn' | 'history';
export type ManagedUser = {
  id: string; email: string; emailConfirmed: boolean; profile: Profile | null;
  createdAt: string | null; lastSignInAt: string | null; isAdmin: boolean;
  deletionBlock: DeletionBlock | null; gameIds: string[];
  officialLetterOpened: boolean | null;
};
export type ManagedGame = { id: string; name: string; kind: 'official' | 'simulation'; locked: boolean };
export type UserDirectory = { users: ManagedUser[]; games: ManagedGame[]; total: number; page: number; pageSize: number };
const nullableDate = (value: unknown) => value === null || isTimestamp(value);
export function parseUserDirectory(value: unknown): UserDirectory {
  if (!isRecord(value) || !Array.isArray(value.users) || !Array.isArray(value.games)
    || !Number.isSafeInteger(value.total) || (value.total as number) < 0 || !Number.isSafeInteger(value.page) || (value.page as number) < 1
    || value.pageSize !== 25) throw new Error('Elenco utenti non valido.');
  const users = value.users.map((u: unknown): ManagedUser => {
    if (!isRecord(u) || !isUuid(u.id) || typeof u.email !== 'string' || typeof u.emailConfirmed !== 'boolean'
      || typeof u.isAdmin !== 'boolean' || !nullableDate(u.createdAt) || !nullableDate(u.lastSignInAt)
      || !Array.isArray(u.gameIds) || !u.gameIds.every(isUuid)
      || (u.officialLetterOpened !== undefined && u.officialLetterOpened !== null && typeof u.officialLetterOpened !== 'boolean')
      || (u.deletionBlock !== null && !['self','admin','drawn','history'].includes(String(u.deletionBlock)))) throw new Error('Utente non valido.');
    return { id: u.id, email: u.email, emailConfirmed: u.emailConfirmed, isAdmin: u.isAdmin,
      profile: u.profile === null ? null : parseProfile(u.profile), createdAt: u.createdAt as string | null,
      officialLetterOpened: typeof u.officialLetterOpened === 'boolean' ? u.officialLetterOpened : null,
      lastSignInAt: u.lastSignInAt as string | null, deletionBlock: u.deletionBlock as DeletionBlock | null, gameIds: u.gameIds };
  });
  const games = value.games.map((g: unknown): ManagedGame => {
    if (!isRecord(g) || !isUuid(g.id) || typeof g.name !== 'string' || !['official','simulation'].includes(String(g.kind)) || typeof g.locked !== 'boolean') throw new Error('Partita non valida.');
    return { id: g.id, name: g.name, kind: g.kind as ManagedGame['kind'], locked: g.locked };
  });
  return { users, games, total: value.total as number, page: value.page as number, pageSize: 25 };
}
export function parseUserSaved(value: unknown): void {
  if (!isRecord(value) || value.ok !== true) throw new Error('Salvataggio non confermato.');
}
