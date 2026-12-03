import 'server-only';
import { ApiError, onlyFields, readBody } from '@/lib/api';
import { userClient } from '@/lib/supabase/server';
import { isUuid, isTimestamp } from '@/lib/simulation-contracts';
import { SECRET_ACTIONS, parseSecretStatus, type SecretAction } from '@/lib/secret-santa-contracts';
import { revision } from '@/lib/simulations';
import { rpcFailure } from '@/lib/edition';

export async function secretRpc(name: string, args?: Record<string, unknown>): Promise<unknown> {
  const client = await userClient(); const { data, error } = await client.rpc(name, args);
  if (error) {
    if (['40001', 'PT409'].includes(error.code)) throw new ApiError(409, 'Lo stato è cambiato. Aggiorna e riprova.');
    if (error.code === 'PT412') throw new ApiError(409, 'Chiudi prima le iscrizioni.');
    if (error.code === 'PT422') throw new ApiError(422, 'Servono almeno due iscritti.');
    if (error.code === 'PT423') throw new ApiError(409, 'Operazione non disponibile in questa fase.');
    rpcFailure(error);
  }
  return data;
}
export function noQuery(req: Request) {
  if (new URL(req.url).search) throw new ApiError(400, 'Parametri non consentiti.');
}
export async function manageSecret(req: Request, gameId: string | null) {
  noQuery(req);
  const body = await readBody(req); onlyFields(body, ['action', 'secretRevision', 'requestId', 'scheduledAt']);
  if (typeof body.action !== 'string' || !SECRET_ACTIONS.includes(body.action as SecretAction) || !isUuid(body.requestId)
    || (body.action === 'schedule' ? body.scheduledAt !== null && !isTimestamp(body.scheduledAt) : body.scheduledAt !== undefined && body.scheduledAt !== null)) throw new ApiError(400, 'Comando non valido.');
  return parseSecretStatus(await secretRpc('manage_secret', { p_game_id: gameId, p_action: body.action, p_revision: revision(body.secretRevision), p_request_id: body.requestId, p_scheduled_at: body.scheduledAt ?? null }));
}
