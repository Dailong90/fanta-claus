import { redirect } from "next/navigation";
import { currentAccount } from "@/lib/auth";
import { currentEdition } from "@/lib/edition";
import EditionFrame from "@/components/EditionFrame";
import ProfileEditor from "./ProfileEditor";
import { simulationRpc } from '@/lib/simulations';
import { parseSimulations } from '@/lib/simulation-contracts';
import { invitationContext } from '@/lib/invitations';
export default async function ProfiloPage() {
  const account = await currentAccount(); if (!account) redirect("/login");
  const [edition, simulations, invitation] = await Promise.all([currentEdition(), simulationRpc('my_simulations').then(parseSimulations), invitationContext(true)]);
  if (account.profile && invitation && (invitation.invitation.registrationsOpen || invitation.invitation.participating)) redirect(`/invito/${invitation.token}`);
  return <EditionFrame title="Il tuo profilo"><ProfileEditor initialAccount={account} edition={edition} initialSimulations={simulations} trialMode={!!invitation || simulations.some(s => s.shared)} /></EditionFrame>;
}
