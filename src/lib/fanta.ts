import 'server-only';
import { ApiError, isRecord, onlyFields, textField } from '@/lib/api';
import { userClient } from '@/lib/supabase/server';
import { isTimestamp, isUuid } from '@/lib/simulation-contracts';
import { AWARD_CODES, FANTA_ACTIONS, FANTA_REOPEN_PHASES, type FantaAction } from '@/lib/fanta-contracts';
export async function fantaRpc(name: string, args?: Record<string, unknown>): Promise<unknown> {
  const client = await userClient(); const { data, error } = await client.rpc(name, args);
  if (error) {
    if (error.code === '42501') throw new ApiError(403, 'Simulazione non disponibile.');
    if (['PT409','40001'].includes(error.code)) throw new ApiError(409, 'Lo stato è cambiato. Aggiorna e riprova.');
    if (error.code === 'PT423') throw new ApiError(409, 'Operazione non disponibile in questa fase.');
    if (error.code === 'PT422') throw new ApiError(409, 'Partecipante o categoria non disponibili, oppure categoria già usata.');
    if (['22023','23514','23502','22P02'].includes(error.code)) throw new ApiError(400, 'Dati non validi.');
    throw new ApiError(503, 'Simulazione temporaneamente non disponibile.');
  }
  return data;
}
export function fantaCommand(action: unknown, value: unknown): { action: FantaAction; payload: Record<string, unknown> } {
  if (typeof action !== 'string' || !FANTA_ACTIONS.includes(action as FantaAction) || !isRecord(value)) throw new ApiError(400, 'Comando non valido.');
  const payload = value;
  const fail = (): never => { throw new ApiError(400, 'Dati non validi.'); };
  const id = (v: unknown) => { if (!isUuid(v)) fail(); };
  const integer = (v: unknown) => { if (typeof v !== 'number' || !Number.isInteger(v) || Math.abs(v) > 100000) fail(); };
  const ids = (v: unknown, max: number, min: number) => { if (!Array.isArray(v) || v.length < min || v.length > max || !v.every(isUuid) || new Set(v).size !== v.length) fail(); };
  const label = (v: unknown) => { const s = textField(v, 'Nome', 100); if (s !== v || /[\u0000-\u001f\u007f]/.test(s)) fail(); };
  const date = (v: unknown) => { if (!isTimestamp(v)) fail(); };
  switch (action) {
    case 'team': onlyFields(payload, ['ownerId','members','captainId']); id(payload.ownerId); ids(payload.members,7,0); if (payload.captainId !== null) id(payload.captainId); if ((payload.members as string[]).includes(payload.ownerId as string) || (payload.captainId !== null && !(payload.members as string[]).includes(payload.captainId as string))) fail(); break;
    case 'gift': onlyFields(payload,['giverId','categoryIds','bonus']); id(payload.giverId); ids(payload.categoryIds,100,1); integer(payload.bonus); break;
    case 'category': onlyFields(payload,['id','label','points']); if (payload.id !== null) id(payload.id); label(payload.label); integer(payload.points); break;
    case 'delete_category': onlyFields(payload,['id']); id(payload.id); break;
    case 'award': onlyFields(payload,['code','label','points']); if (!AWARD_CODES.includes(payload.code as typeof AWARD_CODES[number])) fail(); label(payload.label); integer(payload.points); break;
    case 'vote': onlyFields(payload,['voterId','code','targetId']); id(payload.voterId); id(payload.targetId); if (payload.voterId === payload.targetId || !AWARD_CODES.includes(payload.code as typeof AWARD_CODES[number])) fail(); break;
    case 'ballot': {
      onlyFields(payload,['voterId','votes']); id(payload.voterId);
      if (!Array.isArray(payload.votes) || payload.votes.length!==3) fail();
      const votes=payload.votes as unknown[]; const codes=new Set<string>();
      for (const vote of votes) {
        if (!isRecord(vote)) fail(); const v=vote as Record<string,unknown>;
        onlyFields(v,['code','targetId']); id(v.targetId);
        if (v.targetId===payload.voterId || typeof v.code!=='string' || !AWARD_CODES.includes(v.code as typeof AWARD_CODES[number]) || codes.has(v.code as string)) fail();
        codes.add(v.code as string);
      }
      break;
    }
    case 'phase': onlyFields(payload,['phase']); if (!FANTA_REOPEN_PHASES.some(phase=>phase===payload.phase)) fail(); break;
    case 'clock': onlyFields(payload,['now']); date(payload.now); break;
    case 'schedule': onlyFields(payload,['teamOpensAt','teamClosesAt','votingClosesAt']); date(payload.teamOpensAt); date(payload.teamClosesAt); date(payload.votingClosesAt); break;
    default: onlyFields(payload,[]);
  }
  return { action: action as FantaAction, payload };
}
