import SecretSantaHome from '@/components/secret-santa/SecretSantaHome';
import type { SharedGame } from '@/lib/invitation-contracts';

export default function GameHome({ initial }: { initial: SharedGame }) {
  return <SecretSantaHome initial={initial} endpoint={`/api/partite/${initial.id}`} profileHref={`/profilo#simulazione-${initial.id}`}/>;
}
