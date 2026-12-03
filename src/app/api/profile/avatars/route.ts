import { api, ApiError, json } from '@/lib/api';
import { requireAccount } from '@/lib/auth';
import { userClient } from '@/lib/supabase/server';
import { parseAvailableAvatars } from '@/lib/avatars';
export const GET = api(async (req: Request) => {
  await requireAccount();
  if (new URL(req.url).search) throw new ApiError(400, 'Parametri non validi.');
  const client = await userClient();
  const { data, error } = await client.rpc('available_avatars');
  if (error) throw new ApiError(503, 'Disponibilità avatar non disponibile. Riprova.');
  return json(parseAvailableAvatars(data));
});
