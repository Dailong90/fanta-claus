import { api, json, onlyFields, readBody } from '@/lib/api';
import { requireAdmin } from '@/lib/auth';
import { fantaCommand, fantaRpc } from '@/lib/fanta';
import { parseFanta } from '@/lib/fanta-contracts';
import { revision, simulationId, simulationText } from '@/lib/simulations';
import { noQuery } from '@/lib/secret-santa';
import { canPreviewFanta, FANTA_PREVIEW_COOKIE } from '@/lib/fanta-preview';
type Context = { params: Promise<{ id: string }> };
export const GET = api(async (req: Request, context: Context) => {
  await requireAdmin(); noQuery(req); const id = simulationId((await context.params).id);
  return json(parseFanta(await fantaRpc('fanta_detail',{ p_game_id:id })));
});
export const PATCH = api(async (req: Request, context: Context) => {
  const account = await requireAdmin(); noQuery(req); const id = simulationId((await context.params).id);
  const body = await readBody(req); onlyFields(body,['revision','action','payload']); const command = fantaCommand(body.action,body.payload);
  const response = json(parseFanta(await fantaRpc('fanta_command',{ p_game_id:id,p_revision:revision(body.revision),p_action:command.action,p_payload:command.payload })));
  if (canPreviewFanta(account)) response.cookies.set(FANTA_PREVIEW_COOKIE,id,{httpOnly:true,sameSite:'lax',secure:new URL(req.url).protocol==='https:',path:'/'});
  return response;
});
export const DELETE = api(async (req: Request, context: Context) => {
  await requireAdmin(); noQuery(req); const id = simulationId((await context.params).id);
  const body = await readBody(req); onlyFields(body,['revision','confirmation']);
  await fantaRpc('fanta_delete',{ p_game_id:id,p_revision:revision(body.revision),p_confirmation:simulationText(body.confirmation,'Conferma',100) });
  return json({ deletedId:id });
});
