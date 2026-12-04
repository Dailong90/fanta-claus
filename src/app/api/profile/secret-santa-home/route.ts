import { api, json } from '@/lib/api';
import { requireAccount } from '@/lib/auth';
import { noQuery, secretRpc } from '@/lib/secret-santa';
import { parseSharedGame } from '@/lib/invitation-contracts';

export const GET = api(async (req: Request) => {
  await requireAccount(); noQuery(req);
  return json(parseSharedGame(await secretRpc('my_secret_home')));
});
