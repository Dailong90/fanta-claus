import { redirect } from 'next/navigation';
import { currentAccount } from '@/lib/auth';
import { adminUserRpc } from '@/lib/admin-users';
import { parseUserDirectory } from '@/lib/admin-user-contracts';
import EditionFrame from '@/components/EditionFrame';
import UserDirectory from './UserDirectory';
export default async function UsersPage() {
  const account = await currentAccount(); if (!account) redirect('/login'); if (!account.isAdmin) redirect('/profilo');
  const initial = parseUserDirectory(await adminUserRpc('admin_users', { p_search: '', p_page: 1 }));
  return <EditionFrame title="Utenti" wide><UserDirectory initial={initial} currentUserId={account.userId}/></EditionFrame>;
}
