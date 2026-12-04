import { api, ApiError, json, onlyFields, readBody } from '@/lib/api';
import { authEmail } from '@/lib/password-auth';
import { appOrigin } from '@/lib/supabase/config';
import { userClient } from '@/lib/supabase/server';

export const POST = api(async (req: Request) => {
  const body = await readBody(req);
  onlyFields(body, ['email']);
  const email = authEmail(body.email);
  const client = await userClient(true);
  const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo: `${appOrigin()}/auth/confirm` });
  if (error?.status === 429) throw new ApiError(429, 'Troppi invii. Attendi prima di riprovare.');
  if (error && !['user_not_found', 'email_not_found'].includes(error.code ?? '')) throw new ApiError(503, 'Invio non disponibile. Riprova più tardi.');
  return json({ ok: true, message: 'Se l’indirizzo è abilitato, riceverai un link per impostare la password.' });
});
