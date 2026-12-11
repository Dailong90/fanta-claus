// @vitest-environment jsdom
import type {ReactNode} from 'react';
import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen} from '@testing-library/react';
import type {Account} from '@/lib/identity-contracts';
import type {Fanta} from '@/lib/fanta-contracts';
import {FANTA_PHASES} from '@/lib/fanta-contracts';
import {fantaFixture,fantaId} from './fanta-fixture';
const state=vi.hoisted(()=>({account:null as Account|null,sim:null as Fanta|null,rpc:vi.fn()}));
vi.mock('@/lib/auth',()=>({currentAccount:async()=>state.account}));
vi.mock('next/headers',()=>({cookies:async()=>({get:()=>undefined})}));
vi.mock('@/lib/edition',()=>({currentEdition:async()=>({editionId:2026,active:false,registrationsOpen:false})}));
vi.mock('@/lib/simulations',()=>({simulationRpc:async()=>[]}));
vi.mock('@/lib/invitations',()=>({invitationContext:async()=>null,GAME_COOKIE:'game'}));
vi.mock('@/lib/gift-delivery',()=>({giftDeliveryStatus:vi.fn()}));
vi.mock('@/lib/fanta',()=>({fantaRpc:state.rpc}));
vi.mock('@/lib/secret-santa',()=>({secretRpc:async()=>({id:fantaId(95),name:'Secret Santa',phase:'ready',revealed:false})}));
vi.mock('next/navigation',()=>({redirect:(url:string)=>{throw new Error('redirect:'+url);},useRouter:()=>({refresh:vi.fn(),replace:vi.fn()})}));
vi.mock('@/components/MainNavbar/MainNavbar',()=>({default:()=>null}));
vi.mock('@/components/EditionFrame',()=>({default:({children}:{children:ReactNode})=><main>{children}</main>}));
vi.mock('@/app/profilo/ProfileRulesView',()=>({default:({children}:{children:ReactNode})=><>{children}</>}));
vi.mock('@/app/profilo/regole/RulesContent',()=>({default:()=>null}));
vi.mock('@/components/secret-santa/RecipientReveal',()=>({default:()=>null}));
vi.mock('@/components/secret-santa/GiftAnimation',()=>({default:()=>null}));
import HomePage from '@/app/page';
import ProfiloPage from '@/app/profilo/page';
import SharedGamePage from '@/app/partite/[id]/page';
import {FANTA_PREVIEW_ACCOUNT_ID} from '@/lib/fanta-preview';
beforeEach(()=>{
  state.account={userId:FANTA_PREVIEW_ACCOUNT_ID,email:'preview@example.test',profile:{firstName:'Luca',lastName:'Garofalo',avatarId:'elf'},isAdmin:true,participating:false};
  state.sim=fantaFixture();state.sim.participants[0]={...state.sim.participants[0],firstName:'Luca',lastName:'Garofalo'};
  state.sim.teams=[{ownerId:fantaId(1),members:Array.from({length:7},(_,i)=>fantaId(i+2)),captainId:fantaId(2)}];
  state.rpc.mockReset().mockImplementation(async(name:string)=>name==='fanta_list'?[{id:state.sim!.id,name:state.sim!.name,createdAt:state.sim!.createdAt}]:state.sim);
});
afterEach(cleanup);
it.each(Object.keys(FANTA_PHASES) as Fanta['phase'][])('home and profile follow %s with the corresponding actions',async phase=>{
  state.sim!.phase=phase;state.sim!.votingUnlocked=phase==='votes';
  render(await HomePage());
  expect(screen.getByText(FANTA_PHASES[phase])).toBeTruthy();
  expect(screen.queryByRole('link',{name:'Modifica squadra'})!==null).toBe(phase==='teams');
  expect(screen.queryByRole('link',{name:'Votazioni da fare'})!==null).toBe(phase==='votes');
  expect(screen.queryByRole('link',{name:'Scopri punteggio'})!==null).toBe(phase==='published');
  cleanup();render(await ProfiloPage());
  expect(screen.queryByText(FANTA_PHASES[phase])).toBeNull();
  expect(screen.queryByRole('button',{name:'Scopri punteggio'})!==null).toBe(phase==='published');
  expect(screen.queryByText('Modificabile fino a')!==null).toBe(phase==='teams');
  if(phase!=='published')expect(screen.getByRole('link',{name:'Modifica squadra'}).getAttribute('aria-disabled')==='true').toBe(phase!=='teams');
  expect(screen.queryByRole('link',{name:'Votazioni da fare'})!==null).toBe(phase==='votes');
});
it('reopening teams restores empty slots and the create action instead of an invented formation',async()=>{
  state.sim!.teams=[];render(await ProfiloPage());
  expect(document.querySelectorAll('[data-profile-formation] [data-empty="true"]')).toHaveLength(7);
  expect(screen.getByRole('link',{name:'Crea squadra'}).getAttribute('aria-disabled')).toBeNull();
});
it('refreshing a published profile back to teams removes revealed points and restores editing',async()=>{
  state.sim!.phase='published';const view=render(await ProfiloPage());
  fireEvent.click(screen.getByRole('button',{name:'Scopri punteggio'}));expect(screen.getByLabelText('Punteggio totale')).toBeTruthy();
  state.sim!.phase='teams';view.rerender(await ProfiloPage());
  expect(screen.queryByLabelText('Punteggio totale')).toBeNull();
  expect(screen.getByRole('link',{name:'Modifica squadra'}).getAttribute('aria-disabled')).toBeNull();
});
it('shows Fanta alongside both official and shared Secret Santa home without the obsolete teaser',async()=>{
  state.account!.participating=true;render(await HomePage());
  expect(screen.getByText(FANTA_PHASES.teams)).toBeTruthy();expect(screen.queryByText('Il Fanta Claus sta arrivando!')).toBeNull();
  cleanup();render(await SharedGamePage({params:Promise.resolve({id:fantaId(95)})}));
  expect(screen.getByText(FANTA_PHASES.teams)).toBeTruthy();expect(screen.queryByText('Il Fanta Claus sta arrivando!')).toBeNull();
});
it.each(['other-admin','participant','anonymous'])('does not read or show the Fanta preview for %s',async role=>{
  state.account=role==='anonymous'?null:{...state.account!,userId:fantaId(80),isAdmin:role==='other-admin'};
  render(await HomePage());expect(screen.queryByText(FANTA_PHASES.teams)).toBeNull();expect(state.rpc).not.toHaveBeenCalled();
});
it('omits the home vote action once the personal ballot is confirmed',async()=>{
  state.sim!.phase='votes';state.sim!.ballots=[{voterId:fantaId(1),confirmedAt:state.sim!.now}];
  render(await HomePage());expect(screen.queryByRole('link',{name:'Votazioni da fare'})).toBeNull();
});
