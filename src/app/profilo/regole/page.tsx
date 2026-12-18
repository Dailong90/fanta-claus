import { currentAccount } from '@/lib/auth';
import MainNavbar from '@/components/MainNavbar/MainNavbar';
import RulesContent from './RulesContent';
import styles from './Rules.module.css';

export default async function RulesPage() {
  const account = await currentAccount();
  return <div className={styles.page}>
    <MainNavbar variant="team" />
    <RulesContent signedIn={Boolean(account)} />
  </div>;
}
