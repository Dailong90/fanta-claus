import { api, ApiError, json } from '@/lib/api';
import { parsePublicRulebook } from '@/lib/public-rulebook';
import { userClient } from '@/lib/supabase/server';

export const GET = api(async () => {
  const client = await userClient();
  const { data, error } = await client.rpc('fanta_public_rulebook');
  if (error || data === null) throw new ApiError(503, 'Regolamento non disponibile.');
  return json(parsePublicRulebook(data));
});
