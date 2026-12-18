import {beforeEach,expect,it,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {ApiError} from '@/lib/api';

const state=vi.hoisted(()=>({account:null as null|{userId:string;profile:null|{firstName:string;lastName:string;avatarId:'elf'}},published:false,preview:false,rpc:vi.fn()}));
vi.mock('server-only',()=>({}));
vi.mock('@/lib/auth',()=>({currentAccount:async()=>state.account}));
vi.mock('@/lib/fanta-official',()=>({officialFantaRpc:state.rpc}));
vi.mock('@/lib/official-publication',()=>({resultsPublished:async()=>state.published,parsePublishedResults:(value:unknown)=>value}));
vi.mock('@/lib/fanta-preview',()=>({canPreviewFanta:()=>state.preview,myFantaPreview:async()=>{throw new ApiError(404,'Assente');},demoFantaTeam:vi.fn()}));
vi.mock('next/navigation',()=>({redirect:(url:string)=>{throw new Error(`redirect:${url}`);},usePathname:()=>'/classifica',useRouter:()=>({refresh:vi.fn()})}));
import ClassificaPage from '@/app/classifica/page';
import OfficialResultsCard from '@/components/OfficialResultsCard';

const person=(n:number)=>({id:`a3000000-0000-0000-0000-${String(n).padStart(12,'0')}`,firstName:`Persona ${n}`,lastName:'Prova',avatarId:'elf'});
const members=Array.from({length:7},(_,i)=>({...person(i+1),individualPoints:5,clonePoints:0,captain:i===0,patatrac:0,contribution:i===0?7.5:5}));
const result={results:{cloneLabel:'Cloni',patatracLabel:'Patatrac!',teams:[{ownerId:person(8).id,firstName:'Persona 8',lastName:'Prova',avatarId:'elf',points:37.5,members,bonuses:[]}],participants:[{...person(1),points:5,mvp:true,details:[{label:'Categoria',points:8},{label:'Malus',points:-3}]}]},secretSantas:[{giver:{firstName:'Persona 1',lastName:'Prova'},recipient:{firstName:'Persona 2',lastName:'Prova'}}]};
beforeEach(()=>{state.account={userId:person(8).id,profile:null};state.published=false;state.preview=false;state.rpc.mockReset();});
it('requires a login and never reads the results for anonymous visitors',async()=>{
  state.account=null;await expect(ClassificaPage()).rejects.toThrow('redirect:/login');expect(state.rpc).not.toHaveBeenCalled();
});
it('does not request the official results before publication',async()=>{
  const html=renderToStaticMarkup(await ClassificaPage());expect(html).toContain('Classifica non ancora pubblicata');expect(state.rpc).not.toHaveBeenCalled();
});
it('shows published standings, expandable details, MVP and secret santa',async()=>{
  state.published=true;state.rpc.mockResolvedValue(result);const html=renderToStaticMarkup(await ClassificaPage());
  for(const label of ['La classifica','Partecipanti','MVP','Secret Santa','Malus','Moltiplicatore capitano','Persona 8'])expect(html).toContain(label);
  expect(html).toContain('<details>');expect(state.rpc).toHaveBeenCalledWith('fanta_official_published_results');
});
it('links the results card to the official standings',()=>{
  const html=renderToStaticMarkup(<OfficialResultsCard/>);
  expect(html).toContain('Vai alla classifica');expect(html).toContain('href="/classifica"');
});
it('shows expandable example teams and MVP to the authorized preview account without reading official results',async()=>{
  state.account={userId:person(8).id,profile:{firstName:'Luca',lastName:'Prova',avatarId:'elf'}};state.preview=true;
  const html=renderToStaticMarkup(await ClassificaPage());
  for(const label of ['Anteprima','MVP','Partecipanti','Moltiplicatore capitano','Punti individuali'])expect(html).toContain(label);
  expect(html).toContain('<details>');expect(state.rpc).not.toHaveBeenCalled();
});
