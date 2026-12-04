import { redirect } from 'next/navigation';
import EditionFrame from '@/components/EditionFrame';
import { verifiedIdentity } from '@/lib/auth';
import PasswordForm from './PasswordForm';

export default async function PasswordPage() {
  const identity = await verifiedIdentity();
  if (!identity) redirect('/login?mode=recovery');
  return <EditionFrame title="Imposta password"><PasswordForm email={identity.user.email!}/></EditionFrame>;
}
