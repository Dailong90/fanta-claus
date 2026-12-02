import { redirect } from 'next/navigation';
import { currentAccount } from '@/lib/auth';
import { simulationRpc } from '@/lib/simulations';
import { parseSimulations } from '@/lib/simulation-contracts';
import EditionFrame from '@/components/EditionFrame';
import SimulationList from './SimulationList';
export default async function SimulationsPage() {
  const account = await currentAccount(); if (!account) redirect('/login'); if (!account.isAdmin) redirect('/profilo');
  return <EditionFrame title="Simulazioni"><SimulationList initial={parseSimulations(await simulationRpc('list_simulations'))} /></EditionFrame>;
}
