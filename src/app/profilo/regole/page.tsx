import { redirect } from 'next/navigation';
import { currentAccount } from '@/lib/auth';
import { canPreviewFanta, myFantaPreview } from '@/lib/fanta-preview';
import { ApiError } from '@/lib/api';
import MainNavbar from '@/components/MainNavbar/MainNavbar';
import RulesContent from './RulesContent';
import styles from './Rules.module.css';
import { availableOfficialFanta } from '@/lib/fanta-official';

export default async function RulesPage() {
  const account = await currentAccount();
  if (!account) redirect('/login');
  const official = await availableOfficialFanta(account);
  if (official) return <div className={styles.page}><MainNavbar variant="team"/><RulesContent showDetailedRules={canPreviewFanta(account)}/></div>;
  if (!canPreviewFanta(account)) redirect('/profilo');

  try {
    await myFantaPreview(account);
  } catch (error) {
    if (!(error instanceof ApiError) || ![403, 404].includes(error.status)) throw error;
    redirect('/profilo');
  }

  return <div className={styles.page}>
    <MainNavbar variant="team" />
    <RulesContent showDetailedRules />
  </div>;
}
