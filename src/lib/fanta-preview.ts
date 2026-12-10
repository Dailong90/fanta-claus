import 'server-only';
import { ApiError } from '@/lib/api';
import type { Account } from '@/lib/identity-contracts';
import { fantaRpc } from '@/lib/fanta';
import { parseFanta, parseFantaList } from '@/lib/fanta-contracts';

// Temporary, explicitly authorized preview for the verified Luca Garofalo account.
export const FANTA_PREVIEW_ACCOUNT_ID = 'c673253e-8eff-47da-a031-f24dfc976202';
export function canPreviewFanta(account: Pick<Account, 'userId' | 'isAdmin'>): boolean {
  return account.isAdmin && account.userId === FANTA_PREVIEW_ACCOUNT_ID;
}
export async function latestFantaPreviewId(account: Account): Promise<string | null> {
  if (!canPreviewFanta(account)) return null;
  return parseFantaList(await fantaRpc('fanta_list'))[0]?.id ?? null;
}
export async function myFantaPreview(account: Account) {
  const id = await latestFantaPreviewId(account);
  if (!id || !account.profile) throw new ApiError(404, 'Simulazione non disponibile.');
  const sim = parseFanta(await fantaRpc('fanta_detail', { p_game_id: id }));
  // Snapshots have separate UUIDs. Match only a unique copy inside the creator's trial;
  // names identify the preview subject, never authorize access.
  const key = (text: string) => text.trim().toLocaleLowerCase('it');
  const owners = sim.participants.filter(p => key(p.firstName) === key(account.profile!.firstName) && key(p.lastName) === key(account.profile!.lastName));
  if (owners.length !== 1) throw new ApiError(404, 'Simulazione non disponibile.');
  return { sim, ownerId: owners[0].id };
}
