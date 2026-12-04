import { api, ApiError, json, onlyFields, readBody } from '@/lib/api';
import { currentAccount } from '@/lib/auth';
import { finishInvitation, invitationToken, readInvitation, rememberInvitation } from '@/lib/invitations';
import { parseSharedGame } from '@/lib/invitation-contracts';
import { secretRpc } from '@/lib/secret-santa';

export const POST = api(async (req: Request, { params }: { params: Promise<{ token: string }> }) => {
  onlyFields(await readBody(req), []);
  const token = invitationToken((await params).token);
  const account = await currentAccount();
  const invitation = await readInvitation(token);
  if (!invitation) throw new ApiError(404, 'Invito non disponibile.');
  if (invitation.participating && account) {
    await finishInvitation(invitation.id);
    return json({ next: `/partite/${invitation.id}` });
  }
  if (!invitation.registrationsOpen) {
    if (!account) { await rememberInvitation(token); return json({ next: '/login' }); }
    throw new ApiError(409, 'Iscrizioni chiuse.');
  }
  if (!account || !account.profile) {
    await rememberInvitation(token);
    return json({ next: account ? '/profilo' : '/login?mode=register' });
  }
  const game = parseSharedGame(await secretRpc('join_simulation_invitation', { p_token: token }));
  await finishInvitation(game.id);
  return json({ next: `/partite/${game.id}` });
});
