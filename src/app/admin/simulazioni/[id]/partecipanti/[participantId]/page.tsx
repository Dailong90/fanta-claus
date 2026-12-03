import { redirect, notFound } from 'next/navigation';
import Link from 'next/link';
import { currentAccount } from '@/lib/auth';
import { simulationRpc } from '@/lib/simulations';
import { isUuid, parseSimulation } from '@/lib/simulation-contracts';
import EditionFrame from '@/components/EditionFrame';
import RecipientReveal from '@/components/secret-santa/RecipientReveal';
export default async function SimulatedProfile({ params }: { params: Promise<{ id: string; participantId: string }> }) {
  const account = await currentAccount(); if (!account) redirect('/login'); if (!account.isAdmin) redirect('/profilo');
  const { id, participantId } = await params; if (!isUuid(id) || !isUuid(participantId)) notFound();
  const sim = parseSimulation(await simulationRpc('simulation_detail', { p_game_id: id }));
  const person = sim.participants.find(p => p.id === participantId); if (!person) notFound();
  return <EditionFrame title="Profilo simulato"><p><Link href={'/admin/simulazioni/' + id}>Torna alla simulazione</Link></p><RecipientReveal key={person.id} participantName={person.firstName + ' ' + person.lastName} endpoint={'/api/admin/simulations/' + id + '/participants/' + person.id + '/secret-santa'} /></EditionFrame>;
}
