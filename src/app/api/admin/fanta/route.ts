import { api, json, onlyFields, readBody } from '@/lib/api';
import { requireAdmin } from '@/lib/auth';
import { fantaRpc } from '@/lib/fanta';
import { parseFanta, parseFantaList } from '@/lib/fanta-contracts';
import { simulationText } from '@/lib/simulations';
import { noQuery } from '@/lib/secret-santa';
export const GET = api(async (req: Request) => { await requireAdmin(); noQuery(req); return json(parseFantaList(await fantaRpc('fanta_list'))); });
export const POST = api(async (req: Request) => {
  await requireAdmin(); noQuery(req); const body = await readBody(req); onlyFields(body,['name']);
  return json(parseFanta(await fantaRpc('fanta_create', { p_name: simulationText(body.name,'Nome',100) })),201);
});
