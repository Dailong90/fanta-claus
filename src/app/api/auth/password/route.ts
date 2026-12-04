import { api, ApiError, json, onlyFields, readBody } from '@/lib/api';
import { verifiedIdentity } from '@/lib/auth';
import { currentEdition } from '@/lib/edition';
import { authEmail, authPassword, passwordAuthError } from '@/lib/password-auth';
import { appOrigin } from '@/lib/supabase/config';
import { userClient } from '@/lib/supabase/server';
import { invitationContext } from '@/lib/invitations';

export const POST = api(async (req: Request) => {
  const body = await readBody(req);
  onlyFields(body, ['email', 'password', 'intent']);
  if (body.intent !== 'login' && body.intent !== 'register') throw new ApiError(400, 'Modalità di accesso non valida.');
  const register = body.intent === 'register';
  const email = authEmail(body.email);
  const password = authPassword(body.password, register);
  const invitation = register ? await invitationContext() : null;
  if (register && !invitation?.invitation.registrationsOpen && !(await currentEdition()).registrationsOpen) throw new ApiError(403, 'Le nuove iscrizioni sono chiuse. Gli account esistenti possono accedere.');
  const client = await userClient(true);
  if (register) {
    const { data, error } = await client.auth.signUp({ email, password, options: { emailRedirectTo: `${appOrigin()}/auth/confirm`, ...(invitation?.invitation.registrationsOpen ? { data: { fc_simulation_invite: invitation.token } } : {}) } });
    if (error) passwordAuthError(error, true);
    return json({ ok: true, checkEmail: !data.session?.user.email_confirmed_at });
  }
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error) passwordAuthError(error);
  if (!data.user?.email_confirmed_at || !data.session) throw new ApiError(401, 'Email o password non valide.');
  return json({ ok: true, checkEmail: false });
});

export const PATCH = api(async (req: Request) => {
  const body = await readBody(req);
  onlyFields(body, ['password']);
  const password = authPassword(body.password, true);
  const identity = await verifiedIdentity();
  if (!identity) throw new ApiError(401, 'Accesso richiesto.');
  const client = await userClient(true);
  const { data, error } = await client.auth.updateUser({ password });
  if (error) passwordAuthError(error, true);
  if (data.user?.id !== identity.user.id) throw new ApiError(503, 'Impossibile confermare il salvataggio.');
  return json({ ok: true });
});
