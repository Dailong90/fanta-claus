import 'server-only';
import { ApiError, textField } from '@/lib/api';
import { isUuid } from '@/lib/simulation-contracts';
import { userClient } from '@/lib/supabase/server';
import { rpcFailure } from '@/lib/edition';
export function simulationId(value: unknown) { if (!isUuid(value)) throw new ApiError(400, 'Simulazione non valida.'); return value; }
export function revision(value: unknown) { if (typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value > 2147483646) throw new ApiError(400, 'Versione non valida.'); return value; }
export function simulationText(value: unknown, label: string, max: number) { const text = textField(value, label, max); if (/[\u0000-\u001f\u007f]/.test(text)) throw new ApiError(400, `${label} non valido.`); return text; }
export async function simulationRpc(name: string, args?: Record<string, unknown>): Promise<unknown> {
  const client = await userClient(); const { data, error } = await client.rpc(name, args);
  if (error && ['40001','PT409'].includes(error.code)) throw new ApiError(409, 'La simulazione è cambiata. Ricarica prima di riprovare.');
  if (error) rpcFailure(error); return data;
}
