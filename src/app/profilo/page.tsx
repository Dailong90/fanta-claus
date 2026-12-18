import { redirect } from "next/navigation";
import { currentAccount } from "@/lib/auth";
import { currentEdition } from "@/lib/edition";
import ProfileEditor from "./ProfileEditor";
import { simulationRpc } from '@/lib/simulations';
import { parseSimulations } from '@/lib/simulation-contracts';
import { invitationContext } from '@/lib/invitations';
import { canPreviewFanta, availableFantaPreview, profileFantaTeam } from '@/lib/fanta-preview';
import { availableOfficialFanta } from '@/lib/fanta-official';
import MainNavbar from '@/components/MainNavbar/MainNavbar';
import {giftDeliveryStatus} from '@/lib/gift-delivery';
import ProfileRulesView from './ProfileRulesView';
import RulesContent from './regole/RulesContent';
import rulesStyles from './regole/Rules.module.css';
import { officialFantaRpc } from '@/lib/fanta-official';
import { parseOfficialVoting } from '@/lib/official-voting-contracts';
import {resultsPublished} from '@/lib/official-publication';
export default async function ProfiloPage() {
  const account = await currentAccount(); if (!account) redirect("/login");
  const simulationsRead=simulationRpc('my_simulations').then(parseSimulations);
  const deliveryRead=Promise.all([account.participating?giftDeliveryStatus(null):Promise.resolve(null),canPreviewFanta(account)?simulationsRead.then(sims=>Promise.all(sims.map(sim=>giftDeliveryStatus(sim.id)))):Promise.resolve([])]).then(([official,simulations])=>({official,simulations}));
  const [edition, simulations, invitation, official, delivery] = await Promise.all([currentEdition(), simulationsRead, invitationContext(true), availableOfficialFanta(account), deliveryRead]);
  const preview = official ? null : await availableFantaPreview(account);
  if (account.profile && invitation && (invitation.invitation.registrationsOpen || invitation.invitation.participating)) redirect(`/invito/${invitation.token}`);
  const officialVoting=official ? parseOfficialVoting(await officialFantaRpc('fanta_official_voting_me')) : null;
  const votingPreview=officialVoting?.open&&!officialVoting.confirmed ? {awards:officialVoting.awards} : preview?.sim.phase==='votes'&&!preview.sim.ballots.some(ballot=>ballot.voterId===preview.ownerId)
    ?{id:preview.sim.id,awards:preview.sim.awards}:undefined;
  const teamPreview = official ? {
    formation: { participants: official.participants, members: official.team?.members ?? [], captainId: official.team?.captainId ?? null, now: official.now, closesAt: official.teamClosesAt },
    locked: official.phase !== 'teams', phase: official.phase,
  } : preview ? profileFantaTeam(preview) : undefined;
  const editor=<ProfileEditor key={official?.id ?? preview?.sim.id} initialAccount={account} edition={edition} initialSimulations={simulations} trialMode={!!invitation || simulations.some(s => s.shared)} deliveryPreview={delivery} teamPreview={teamPreview} votingPreview={votingPreview} resultsPublished={await resultsPublished()}/>;
  return official || preview ? <ProfileRulesView rules={<div className={rulesStyles.page}><MainNavbar variant="team"/><RulesContent prefetchProfile={false} contentId="regole-contenuto"/></div>}>{editor}</ProfileRulesView> : editor;
}
