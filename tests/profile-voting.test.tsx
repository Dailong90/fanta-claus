// @vitest-environment jsdom
import type {ReactNode} from 'react';
import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {cleanup,render,screen,within} from '@testing-library/react';
import type {Account} from '@/lib/identity-contracts';
import type {Fanta} from '@/lib/fanta-contracts';
import {fantaFixture,fantaId} from './fanta-fixture';

const state=vi.hoisted(()=>({account:null as Account|null,sim:null as Fanta|null,rpc:vi.fn(),published:false}));
vi.mock('@/lib/auth',()=>({currentAccount:async()=>state.account}));
vi.mock('next/headers',()=>({cookies:async()=>({get:()=>undefined})}));
vi.mock('@/lib/edition',()=>({currentEdition:async()=>({editionId:2026,active:false,registrationsOpen:false})}));
vi.mock('@/lib/simulations',()=>({simulationRpc:async()=>[]}));
vi.mock('@/lib/invitations',()=>({invitationContext:async()=>null}));
vi.mock('@/lib/gift-delivery',()=>({giftDeliveryStatus:vi.fn()}));
vi.mock('@/lib/fanta',()=>({fantaRpc:state.rpc}));
vi.mock('@/lib/official-publication',()=>({resultsPublished:async()=>state.published}));
vi.mock('next/navigation',()=>({redirect:(url:string)=>{throw new Error('redirect:'+url);},useRouter:()=>({refresh:vi.fn(),replace:vi.fn()})}));
vi.mock('@/components/MainNavbar/MainNavbar',()=>({default:()=>null}));
vi.mock('@/components/EditionFrame',()=>({default:({children}:{children:ReactNode})=><main>{children}</main>}));
vi.mock('@/app/profilo/ProfileTeamHeader',()=>({default:({children}:{children:ReactNode})=><>{children}</>}));
vi.mock('@/app/profilo/ProfileRulesView',()=>({default:({children}:{children:ReactNode})=><>{children}</>}));
vi.mock('@/app/profilo/regole/RulesContent',()=>({default:()=>null}));
import ProfiloPage from '@/app/profilo/page';
import {FANTA_PREVIEW_ACCOUNT_ID} from '@/lib/fanta-preview';

beforeEach(()=>{
  state.published=false;
  state.account={userId:FANTA_PREVIEW_ACCOUNT_ID,email:'preview@example.test',profile:{firstName:'Luca',lastName:'Garofalo',avatarId:'elf'},isAdmin:true,participating:false};
  state.sim={...fantaFixture(),phase:'votes',votingUnlocked:true};
  state.sim.participants[0]={...state.sim.participants[0],firstName:'Luca',lastName:'Garofalo'};
  state.rpc.mockReset().mockImplementation(async(name:string)=>name==='fanta_list'?[{id:state.sim!.id,name:state.sim!.name,createdAt:state.sim!.createdAt}]:state.sim);
  vi.stubGlobal('fetch',vi.fn());
});
it('shows the results card only after publication',async()=>{
  render(await ProfiloPage());expect(screen.queryByRole('link',{name:'Vai alla classifica'})).toBeNull();
  cleanup();state.published=true;render(await ProfiloPage());expect(screen.getByRole('link',{name:'Vai alla classifica'}).getAttribute('href')).toBe('/classifica');
});
afterEach(()=>{cleanup();vi.unstubAllGlobals();});

it('shows a single keyboard-focusable voting card with the current awards and exact trial link',async()=>{
  state.sim!.awards[0].label='Premio personalizzato';
  render(await ProfiloPage());
  const card=screen.getByRole('link',{name:'Votazioni'});
  expect(card.getAttribute('href')).toBe(`/profilo/votazioni?prova=${state.sim!.id}`);
  expect(within(card).getAllByRole('listitem')).toHaveLength(state.sim!.awards.length);
  for(const award of state.sim!.awards)expect(within(card).getByText(award.label)).toBeTruthy();
  expect(within(card).queryByRole('button')).toBeNull();
  card.focus();expect(document.activeElement).toBe(card);
  expect(fetch).not.toHaveBeenCalled();
});
it.each(['setup','teams','waiting_votes','closed','published'] as const)('omits the card outside the voting window: %s',async phase=>{
  state.sim!.phase=phase;render(await ProfiloPage());
  expect(screen.queryByRole('link',{name:'Votazioni'})).toBeNull();
});
it('removes the task after the owner confirms the ballot',async()=>{
  state.sim!.ballots=[{voterId:fantaId(1),confirmedAt:state.sim!.now}];
  render(await ProfiloPage());expect(screen.queryByRole('link',{name:'Votazioni'})).toBeNull();
});
it('keeps the task when another participant has confirmed',async()=>{
  state.sim!.ballots=[{voterId:fantaId(2),confirmedAt:state.sim!.now}];
  render(await ProfiloPage());expect(screen.getByRole('link',{name:'Votazioni'})).toBeTruthy();
});
it.each(['other-admin','participant'])('keeps the preview hidden from %s without reading trial data',async role=>{
  state.account={...state.account!,userId:role==='other-admin'?fantaId(80):FANTA_PREVIEW_ACCOUNT_ID,isAdmin:role==='other-admin'};
  render(await ProfiloPage());expect(screen.queryByRole('link',{name:'Votazioni'})).toBeNull();
  expect(state.rpc).not.toHaveBeenCalled();
});
