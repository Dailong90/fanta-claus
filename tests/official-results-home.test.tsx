import type {ReactNode} from 'react';
import {beforeEach,expect,it,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';

const state=vi.hoisted(()=>({published:false}));
vi.mock('server-only',()=>({}));
vi.mock('@/lib/auth',()=>({currentAccount:async()=>({userId:'user',participating:true})}));
vi.mock('@/lib/edition',()=>({currentEdition:async()=>({})}));
vi.mock('next/headers',()=>({cookies:async()=>({get:()=>undefined})}));
vi.mock('@/lib/simulations',()=>({simulationRpc:async()=>[]}));
vi.mock('@/lib/simulation-contracts',()=>({parseSimulations:()=>[]}));
vi.mock('@/lib/invitations',()=>({GAME_COOKIE:'game',invitationContext:async()=>null}));
vi.mock('@/lib/official-publication',()=>({resultsPublished:async()=>state.published}));
vi.mock('@/lib/fanta-official',()=>({availableOfficialFanta:async()=>({id:'game'})}));
vi.mock('@/lib/gift-delivery',()=>({giftDeliveryStatus:async()=>null}));
vi.mock('@/components/EditionFrame',()=>({default:({children}:{children:ReactNode})=><main>{children}</main>}));
vi.mock('@/components/FantaHomeOfficial',()=>({default:()=>null}));
vi.mock('@/components/RulesAnnouncement',()=>({default:()=>null}));
import HomePage from '@/app/page';

beforeEach(()=>{state.published=false;});
it('shows the home card only after publication',async()=>{
  expect(renderToStaticMarkup(await HomePage())).not.toContain('Vai alla classifica');
  state.published=true;const html=renderToStaticMarkup(await HomePage());
  expect(html).toContain('Vai alla classifica');expect(html).toContain('href="/classifica"');
});
