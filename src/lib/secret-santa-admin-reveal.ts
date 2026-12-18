import 'server-only';
import { isObject } from '@/lib/contracts';
import type { Account } from '@/lib/identity-contracts';

const REVEAL_ACCOUNT_ID = 'c673253e-8eff-47da-a031-f24dfc976202';

export function canViewSecretSantaPairs(account: Pick<Account, 'userId' | 'isAdmin'>): boolean {
  return account.isAdmin && account.userId === REVEAL_ACCOUNT_ID;
}

type Name = { firstName: string; lastName: string };
export type SecretSantaPair = { giver: Name; recipient: Name };

function name(value: unknown): Name {
  if (!isObject(value) || typeof value.firstName !== 'string' || typeof value.lastName !== 'string'
    || !value.firstName.trim() || !value.lastName.trim() || value.firstName.length > 80 || value.lastName.length > 80) {
    throw new Error('Dati Secret Santa non validi.');
  }
  return { firstName: value.firstName, lastName: value.lastName };
}

export function parseSecretSantaPairs(value: unknown): SecretSantaPair[] {
  if (!Array.isArray(value) || value.length === 0) throw new Error('Dati Secret Santa non validi.');
  return value.map(pair => {
    if (!isObject(pair)) throw new Error('Dati Secret Santa non validi.');
    return { giver: name(pair.giver), recipient: name(pair.recipient) };
  });
}
