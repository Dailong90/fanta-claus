import { redirect } from 'next/navigation';
import Link from 'next/link';
import { currentAccount } from '@/lib/auth';
import { simulationRpc } from '@/lib/simulations';
import { isUuid, parseSimulation } from '@/lib/simulation-contracts';
import { ApiError } from '@/lib/api';
import EditionFrame from '@/components/EditionFrame';
import SimulationEditor from './SimulationEditor';
export default async function SimulationPage({ params }: { params: Promise<{ id: string }> }) {
  const account = await currentAccount(); if (!account) redirect('/login'); if (!account.isAdmin) redirect('/profilo');
  const { id } = await params;
  let initial;
  try {
    if (!isUuid(id)) throw new ApiError(404, 'Simulazione non disponibile.');
    initial = parseSimulation(await simulationRpc('simulation_detail', { p_game_id: id }));
  } catch (error) {
    if (!(error instanceof ApiError) || ![403,404].includes(error.status)) throw error;
    return <EditionFrame title="Simulazione non disponibile"><p>La simulazione è stata eliminata o non è accessibile.</p><Link href="/admin/simulazioni">Torna alle simulazioni</Link></EditionFrame>;
  }
  return <EditionFrame title="Dettaglio simulazione"><SimulationEditor initial={initial} /></EditionFrame>;
}
