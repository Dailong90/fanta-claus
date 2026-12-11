import SecretSantaHome from '@/components/secret-santa/SecretSantaHome';
import type { SharedGame } from '@/lib/invitation-contracts';
import type {ReactNode} from 'react';

export default function GameHome({ initial, fanta }: { initial: SharedGame; fanta?:ReactNode }) {
  return <SecretSantaHome initial={initial} endpoint={`/api/partite/${initial.id}`} profileHref={`/profilo#simulazione-${initial.id}`} fanta={fanta}/>;
}
