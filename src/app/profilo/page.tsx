import { redirect } from "next/navigation";
import { currentAccount } from "@/lib/auth";
import { currentEdition } from "@/lib/edition";
import EditionFrame from "@/components/EditionFrame";
import ProfileEditor from "./ProfileEditor";
import { simulationRpc } from '@/lib/simulations';
import { parseSimulations } from '@/lib/simulation-contracts';
import { invitationContext } from '@/lib/invitations';
import { canPreviewFanta, myFantaPreview } from '@/lib/fanta-preview';
import { ApiError } from '@/lib/api';
import type { Account } from '@/lib/identity-contracts';
import MainNavbar from '@/components/MainNavbar/MainNavbar';
import {giftDeliveryStatus} from '@/lib/gift-delivery';
import ProfileRulesView from './ProfileRulesView';
import RulesContent from './regole/RulesContent';
import rulesStyles from './regole/Rules.module.css';
async function profileTeam(account:Account) {
  if(!canPreviewFanta(account))return null;
  try{return await myFantaPreview(account);}
  catch(error){if(error instanceof ApiError&&[403,404].includes(error.status))return null;throw error;}
}
export default async function ProfiloPage() {
  const account = await currentAccount(); if (!account) redirect("/login");
  const simulationsRead=simulationRpc('my_simulations').then(parseSimulations);
  const deliveryRead=canPreviewFanta(account)?Promise.all([account.participating?giftDeliveryStatus(null):Promise.resolve(null),simulationsRead.then(sims=>Promise.all(sims.map(sim=>giftDeliveryStatus(sim.id))))]).then(([official,simulations])=>({official,simulations})):Promise.resolve(undefined);
  const [edition, simulations, invitation, preview,delivery] = await Promise.all([currentEdition(), simulationsRead, invitationContext(true), profileTeam(account),deliveryRead]);
  if (account.profile && invitation && (invitation.invitation.registrationsOpen || invitation.invitation.participating)) redirect(`/invito/${invitation.token}`);
  const team=preview?.sim.teams.find(t=>t.ownerId===preview.ownerId);
  const editor=<ProfileEditor initialAccount={account} edition={edition} initialSimulations={simulations} trialMode={!!invitation || simulations.some(s => s.shared)} deliveryPreview={delivery} teamPreview={preview?{formation:{participants:preview.sim.participants.filter(p=>team?.members.includes(p.id)),members:team?.members??[],captainId:team?.captainId??null,now:preview.sim.now,closesAt:preview.sim.teamClosesAt},locked:preview.sim.phase!=='teams'}:undefined}/>;
  return preview?<ProfileRulesView rules={<div className={rulesStyles.page}><MainNavbar variant="team"/><RulesContent categories={preview.sim.categories} awards={preview.sim.awards} prefetchProfile={false} contentId="regole-contenuto"/></div>}>{editor}</ProfileRulesView>:<><MainNavbar/><EditionFrame title="Il tuo profilo" hideHeader>{editor}</EditionFrame></>;
}
