import EditionFrame from "@/components/EditionFrame";
import MagicLinkForm from "./MagicLinkForm";
import { currentEdition } from "@/lib/edition";
import { verifiedIdentity } from '@/lib/auth';
import { redirect } from 'next/navigation';
import PasswordLoginForm from './PasswordLoginForm';
import PasswordRecoveryForm from './PasswordRecoveryForm';
import { invitationContext } from '@/lib/invitations';
export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  if (params.mode === 'recovery') return <EditionFrame title="Recupera password"><PasswordRecoveryForm/></EditionFrame>;
  const [edition, identity, invitation] = await Promise.all([currentEdition(), verifiedIdentity(), invitationContext()]);
  if (identity) redirect('/profilo');
  const props = { registrationsOpen: edition.registrationsOpen || !!invitation?.invitation.registrationsOpen, invalidLink: params.error === 'invalid_link', register: params.mode === 'register' };
  return <EditionFrame title="Accedi con la tua email">{params.method === 'link' ? <MagicLinkForm {...props}/> : <PasswordLoginForm {...props}/>}</EditionFrame>;
}
