import 'server-only';
import { ApiError } from '@/lib/api';
import { userClient } from '@/lib/supabase/server';
import type { Account } from '@/lib/identity-contracts';
import { parseOfficialFanta, type OfficialFanta } from '@/lib/fanta-official-contracts';

export async function officialFantaRpc(name: 'fanta_official_me' | 'fanta_official_save_team' | 'fanta_official_admin' | 'fanta_official_set_deadline', args?: Record<string, unknown>): Promise<unknown> {
  const client = await userClient();
  const { data, error } = await client.rpc(name, args);
  if (error) {
    if (error.code === '42501') throw new ApiError(403, 'Fanta Claus non disponibile.');
    if (['PT409', '40001'].includes(error.code)) throw new ApiError(409, 'Lo stato è cambiato. Aggiorna e riprova.');
    if (error.code === 'PT423') throw new ApiError(409, 'Operazione non disponibile in questa fase.');
    if (['22023', '23514', '23503', '22P02'].includes(error.code)) throw new ApiError(400, 'Dati non validi.');
    throw new ApiError(503, 'Fanta Claus temporaneamente non disponibile.');
  }
  return data;
}

export async function availableOfficialFanta(account: Account): Promise<OfficialFanta | null> {
  if (!account.participating) return null;
  return parseOfficialFanta(await officialFantaRpc('fanta_official_me'));
}
