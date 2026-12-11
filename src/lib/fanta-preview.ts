import 'server-only';
import { cookies } from 'next/headers';
import { ApiError } from '@/lib/api';
import type { Account } from '@/lib/identity-contracts';
import { fantaRpc } from '@/lib/fanta';
import { parseFanta, parseFantaList, type Fanta } from '@/lib/fanta-contracts';

// Temporary, explicitly authorized preview for the verified Luca Garofalo account.
export const FANTA_PREVIEW_ACCOUNT_ID = 'c673253e-8eff-47da-a031-f24dfc976202';
export const FANTA_PREVIEW_COOKIE = 'fc_fanta_preview';
export function canPreviewFanta(account: Pick<Account, 'userId' | 'isAdmin'>): boolean {
  return account.isAdmin && account.userId === FANTA_PREVIEW_ACCOUNT_ID;
}
export async function latestFantaPreviewId(account: Account): Promise<string | null> {
  if (!canPreviewFanta(account)) return null;
  const trials = parseFantaList(await fantaRpc('fanta_list'));
  const selected = (await cookies()).get(FANTA_PREVIEW_COOKIE)?.value;
  return trials.find(trial => trial.id === selected)?.id ?? trials[0]?.id ?? null;
}
export async function myFantaPreview(account: Account, trialId?:string) {
  if (!canPreviewFanta(account)) throw new ApiError(403, 'Simulazione non disponibile.');
  const id = trialId ?? await latestFantaPreviewId(account);
  if (!id || !account.profile) throw new ApiError(404, 'Simulazione non disponibile.');
  const sim = parseFanta(await fantaRpc('fanta_detail', { p_game_id: id }));
  // Snapshots have separate UUIDs. Match only a unique copy inside the creator's trial;
  // names identify the preview subject, never authorize access.
  const key = (text: string) => text.trim().toLocaleLowerCase('it');
  const owners = sim.participants.filter(p => key(p.firstName) === key(account.profile!.firstName) && key(p.lastName) === key(account.profile!.lastName));
  if (owners.length !== 1) throw new ApiError(404, 'Simulazione non disponibile.');
  return { sim, ownerId: owners[0].id };
}

export async function availableFantaPreview(account: Account) {
  if (!canPreviewFanta(account)) return null;
  try { return await myFantaPreview(account); }
  catch (error) { if (error instanceof ApiError && [403,404].includes(error.status)) return null; throw error; }
}

export function profileFantaTeam(preview: {sim:Fanta;ownerId:string}) {
  const {sim,ownerId}=preview;
  if (sim.phase==='published') return {...demoFantaTeam(preview),phase:sim.phase};
  const team=sim.teams.find(team=>team.ownerId===ownerId);
  return {
    formation:{participants:sim.participants,members:team?.members??[],captainId:team?.captainId??null,now:sim.now,closesAt:sim.teamClosesAt},
    locked:sim.phase!=='teams',phase:sim.phase,
  };
}

// Presentation-only example for the existing account-gated preview. Never persisted.
export function demoFantaTeam({sim,ownerId}:{sim:Fanta;ownerId:string}) {
  const saved=sim.teams.find(team=>team.ownerId===ownerId);
  const members=saved?.members.length?saved.members:sim.participants.filter(person=>person.id!==ownerId).slice(0,7).map(person=>person.id);
  const captainId=saved?.captainId??members[0]??null;
  const basePoints=[15,10,-7,5,-3,0,12];
  const scores=members.map((id,index)=>({id,points:basePoints[index]*(id===captainId?1.5:1)}));
  return {
    formation:{participants:sim.participants.filter(person=>members.includes(person.id)),members,captainId,now:sim.now,closesAt:sim.teamClosesAt},
    locked:true,
    result:{members:scores,total:scores.reduce((total,member)=>total+member.points,0)},
  };
}
