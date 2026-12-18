import EditionFrame from '@/components/EditionFrame';
import { currentEdition } from '@/lib/edition';
import { currentAccount } from '@/lib/auth';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { simulationRpc } from '@/lib/simulations';
import { parseSimulations } from '@/lib/simulation-contracts';
import { GAME_COOKIE, invitationContext } from '@/lib/invitations';
import SecretSantaWelcome from '@/components/secret-santa/SecretSantaWelcome';
import SecretSantaHome from '@/components/secret-santa/SecretSantaHome';
import RegistrationWelcome from '@/components/secret-santa/RegistrationWelcome';
import { secretRpc } from '@/lib/secret-santa';
import { parseSharedGame } from '@/lib/invitation-contracts';
import { availableFantaPreview } from '@/lib/fanta-preview';
import FantaHomePreview from '@/components/FantaHomePreview';
import FantaHomeOfficial from '@/components/FantaHomeOfficial';
import { availableOfficialFanta } from '@/lib/fanta-official';
import { giftDeliveryStatus } from '@/lib/gift-delivery';
import GiftDeliveryPreview from '@/components/secret-santa/GiftDeliveryPreview';
import Stack from '@mui/material/Stack';
import RulesAnnouncement from '@/components/RulesAnnouncement';
import OfficialResultsCard from '@/components/OfficialResultsCard';
import {resultsPublished} from '@/lib/official-publication';
export const dynamic = 'force-dynamic';
export default async function HomePage() {
  const [edition, account] = await Promise.all([currentEdition(), currentAccount()]);
  const results=account&&await resultsPublished()?<OfficialResultsCard/>:null;
  let fanta;
  if (account) {
    const pending = await invitationContext(true);
    if (pending && (pending.invitation.registrationsOpen || pending.invitation.participating)) redirect(account.profile ? `/invito/${pending.token}` : '/profilo');
    const shared = parseSimulations(await simulationRpc('my_simulations')).filter(s => s.shared);
    const selectedId = (await cookies()).get(GAME_COOKIE)?.value;
    const selected = shared.find(s => s.id === selectedId) ?? shared[0];
    if (selected) redirect(`/partite/${selected.id}`);
    const official = await availableOfficialFanta(account);
    const preview = official ? null : await availableFantaPreview(account);
    fanta = preview ? <FantaHomePreview {...preview}/> : undefined;
    if (account.participating) {
      if (official) {
        const delivery = await giftDeliveryStatus(null);
        return <EditionFrame title="Fanta Claus 2026" home><Stack spacing={3}>{results}<RulesAnnouncement/><FantaHomeOfficial game={official}/>{delivery && <GiftDeliveryPreview initial={delivery} endpoint="/api/profile/secret-santa/delivery"/>}</Stack></EditionFrame>;
      }
      const [initial, delivery] = await Promise.all([secretRpc('my_secret_home').then(parseSharedGame), giftDeliveryStatus(null)]);
      return <EditionFrame title="Fanta Claus 2026" home><Stack spacing={3}>{results}<RulesAnnouncement/><SecretSantaHome initial={initial} endpoint="/api/profile/secret-santa-home" profileHref="/profilo#secret-santa" fanta={fanta} delivery={delivery}/></Stack></EditionFrame>;
    }
  }
  // eslint-disable-next-line react-hooks/purity -- Dynamic Server Component: serialize one request timestamp for identical SSR and hydration.
  const initialNow = Date.now();
  return <EditionFrame title="Fanta Claus 2026" home hideHeader={!fanta}><Stack spacing={3}>{results}<RulesAnnouncement/>{fanta ?? <SecretSantaWelcome headingLevel="h1">
    <RegistrationWelcome initialEdition={edition} initialNow={initialNow} signedIn={Boolean(account)} isAdmin={account?.isAdmin ?? false}/>
  </SecretSantaWelcome>}</Stack></EditionFrame>;
}
