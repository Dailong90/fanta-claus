import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import EditionFrame from '@/components/EditionFrame';
import { currentAccount } from '@/lib/auth';
import { invitationContext, readInvitation } from '@/lib/invitations';
import { isInvitationToken } from '@/lib/invitation-contracts';
import InvitationJoin from './InvitationJoin';
import SecretSantaWelcome from '@/components/secret-santa/SecretSantaWelcome';

export const metadata: Metadata = { robots: { index: false, follow: false } };
export default async function InvitationPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const invitation = isInvitationToken(token) ? await readInvitation(token) : null;
  if (!invitation) return <EditionFrame title="Invito non disponibile">{null}</EditionFrame>;
  const account = await currentAccount();
  const context = account?.profile ? await invitationContext(true) : null;
  if (invitation.participating && context?.token !== token) redirect(`/partite/${invitation.id}`);
  return <EditionFrame title={invitation.name}>{invitation.registrationsOpen || invitation.participating ? <SecretSantaWelcome><InvitationJoin key={token} token={token} resume={context?.token === token}/></SecretSantaWelcome> : <Stack spacing={2}><Typography role="status">Iscrizioni chiuse</Typography>{!account && <InvitationJoin token={token} resume={false} label="Accedi"/>}</Stack>}</EditionFrame>;
}
