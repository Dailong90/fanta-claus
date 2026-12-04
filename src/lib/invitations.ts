import 'server-only';
import { cookies } from 'next/headers';
import { ApiError } from '@/lib/api';
import { userClient } from '@/lib/supabase/server';
import { authCookieOptions } from '@/lib/supabase/config';
import { isInvitationToken, parseInvitation, type Invitation } from '@/lib/invitation-contracts';
import { rpcFailure } from '@/lib/edition';

export const INVITATION_COOKIE = 'fc_invitation';
export const GAME_COOKIE = 'fc_game';
export function invitationToken(value: unknown): string {
  if (!isInvitationToken(value)) throw new ApiError(404, 'Invito non disponibile.');
  return value;
}
export async function readInvitation(token: string): Promise<Invitation | null> {
  const client = await userClient();
  const { data, error } = await client.rpc('simulation_invitation', { p_token: invitationToken(token) });
  if (error) rpcFailure(error);
  return data === null ? null : parseInvitation(data);
}
export async function invitationContext(authenticated = false): Promise<{ token: string; invitation: Invitation } | null> {
  const jar = await cookies();
  let token: unknown = jar.get(INVITATION_COOKIE)?.value;
  let invitation = isInvitationToken(token) ? await readInvitation(token) : null;
  if ((!invitation || (!invitation.registrationsOpen && !invitation.participating)) && authenticated) {
    const client = await userClient();
    const { data, error } = await client.rpc('my_pending_simulation_invitation');
    if (error) rpcFailure(error);
    if (isInvitationToken(data)) { token = data; invitation = await readInvitation(data); }
  }
  if (!isInvitationToken(token)) return null;
  return invitation ? { token, invitation } : null;
}
export async function rememberInvitation(token: string) {
  (await cookies()).set(INVITATION_COOKIE, invitationToken(token), { ...authCookieOptions(), maxAge: 7 * 86400 });
}
export async function finishInvitation(gameId: string) {
  const jar = await cookies();
  jar.set(INVITATION_COOKIE, '', { ...authCookieOptions(), maxAge: 0 });
  jar.set(GAME_COOKIE, gameId, { ...authCookieOptions(), maxAge: 30 * 86400 });
}
