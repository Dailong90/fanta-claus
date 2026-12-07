import 'server-only';
import { ApiError } from '@/lib/api';
import { rpcFailure } from '@/lib/edition';
import { userClient } from '@/lib/supabase/server';
import { isUuid } from '@/lib/simulation-contracts';
export function managedUserId(value: unknown): string {
  if (!isUuid(value)) throw new ApiError(400, 'Utente non valido.');
  return value;
}
export function managedGameIds(value: unknown): string[] {
  if (!Array.isArray(value) || value.length > 1000 || !value.every(isUuid) || new Set(value).size !== value.length) throw new ApiError(400, 'Partite non valide.');
  return value;
}
export async function adminUserRpc(name: string, args?: Record<string, unknown>): Promise<unknown> {
  const client = await userClient(); const { data, error } = await client.rpc(name, args);
  if (error) {
    if (error.code === 'PT404') throw new ApiError(404, 'Utente non più disponibile.');
    if (error.code === 'PUM01') throw new ApiError(409, 'Le partite già sorteggiate sono bloccate.');
    if (error.code === 'PUM02') throw new ApiError(409, 'Servono email confermata e profilo completo.');
    if (error.code === 'PUM03') throw new ApiError(409, 'Account protetto da eliminazione.');
    if (error.code === 'PUM04') throw new ApiError(409, 'Serve la conferma dell’email.');
    if (['PT409','40001','40P01'].includes(error.code)) throw new ApiError(409, 'Lo stato è cambiato. Aggiorna e riprova.');
    if (error.code === '23503') throw new ApiError(409, 'Account collegato a dati da conservare.');
    rpcFailure(error);
  }
  return data;
}
