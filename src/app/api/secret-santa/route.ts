import { api, json, onlyFields, readBody } from '@/lib/api';
import { requireAccount } from '@/lib/auth';
import { noQuery, secretRpc } from '@/lib/secret-santa';
import { parsePersonalSecret } from '@/lib/secret-santa-contracts';
export const dynamic = 'force-dynamic';
export const GET = api(async (req: Request) => {
  await requireAccount(); noQuery(req);
  return json(parsePersonalSecret(await secretRpc('my_secret')));
});
export const POST = api(async (req: Request) => {
  await requireAccount(); noQuery(req); onlyFields(await readBody(req), []);
  return json(parsePersonalSecret(await secretRpc('reveal_my_secret')));
});
