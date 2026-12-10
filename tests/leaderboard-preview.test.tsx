// @vitest-environment jsdom
import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {cleanup,render,screen} from '@testing-library/react';
import type {Account} from '@/lib/identity-contracts';
import {fantaFixture,fantaId} from './fanta-fixture';
const state=vi.hoisted(()=>({account:null as Account|null,preview:vi.fn()}));
vi.mock('@/lib/auth',()=>({currentAccount:async()=>state.account}));
vi.mock('@/lib/fanta-preview',async original=>({...await original<typeof import('@/lib/fanta-preview')>(),myFantaPreview:state.preview}));
vi.mock('@/components/MainNavbar/MainNavbar',()=>({default:()=> <nav>Menu</nav>}));
import {FANTA_PREVIEW_ACCOUNT_ID} from '@/lib/fanta-preview';
import ClassificaPage from '@/app/classifica/page';
import LeaderboardPreview from '@/app/classifica/LeaderboardPreview';
import {leaderboardExample} from '@/app/classifica/preview-data';
const account:Account={userId:FANTA_PREVIEW_ACCOUNT_ID,email:'preview@example.test',profile:{firstName:'Luca',lastName:'Garofalo',avatarId:'009'},isAdmin:true,participating:true};
beforeEach(()=>{state.account=null;state.preview.mockReset().mockResolvedValue({sim:fantaFixture(),ownerId:fantaId(1)});});
afterEach(cleanup);
it.each([null,{...account,userId:fantaId(2)},{...account,isAdmin:false}])('keeps the existing waiting page outside the personal admin preview',async value=>{
  state.account=value;render(await ClassificaPage());
  expect(screen.getByText('La classifica sarà disponibile nelle prossime fasi dell’edizione 2026.')).toBeTruthy();
  expect(screen.queryByText('Anteprima')).toBeNull();expect(state.preview).not.toHaveBeenCalled();
});
it('shows a ranked podium, the remaining rows and the caller with the same demo total as the profile',async()=>{
  state.account=account;render(await ClassificaPage());
  const podium=screen.getByRole('list',{name:'Podio'});
  expect(podium.children).toHaveLength(3);
  expect(podium.children[0].getAttribute('aria-label')).toBe('1° posto, Elena Rossi, 135,5 punti');
  expect(screen.getByText('Luca Garofalo').closest('li')?.getAttribute('aria-current')).toBe('true');
  expect(screen.getByText('Luca Garofalo').closest('li')?.textContent).toContain('39,5');
  expect(screen.getByRole('link',{name:'Torna al profilo'}).getAttribute('href')).toBe('/profilo');
  expect(screen.getByText('Francesca Della Rovere')).toBeTruthy();
});
it('keeps negative and fractional totals readable without a positive sign',()=>{
  const people=leaderboardExample({...account.profile!,points:-7.5});
  render(<LeaderboardPreview people={people}/>);
  const own=screen.getByText('Luca Garofalo').closest('li');
  expect(own?.textContent).toContain('-7,5');
  expect(people.findIndex(person=>person.isMe)).toBe(4);
});
