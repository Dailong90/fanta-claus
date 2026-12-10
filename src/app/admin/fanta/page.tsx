import { redirect } from 'next/navigation';
import { currentAccount } from '@/lib/auth';
import { fantaRpc } from '@/lib/fanta';
import { parseFantaList } from '@/lib/fanta-contracts';
import EditionFrame from '@/components/EditionFrame';
import FantaList from './FantaList';
export default async function FantaPage() {
  const account = await currentAccount(); if (!account) redirect('/login'); if (!account.isAdmin) redirect('/profilo');
  return <EditionFrame title="Simulazioni Fanta"><FantaList initial={parseFantaList(await fantaRpc('fanta_list'))}/></EditionFrame>;
}
