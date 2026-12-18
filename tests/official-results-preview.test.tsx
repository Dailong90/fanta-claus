import {beforeEach,expect,it,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {ApiError} from '@/lib/api';
const state=vi.hoisted(()=>({account:null as null|{userId:string;isAdmin:boolean},rpc:vi.fn()}));
vi.mock('server-only',()=>({}));
vi.mock('@/lib/auth',()=>({currentAccount:async()=>state.account}));
vi.mock('@/lib/fanta-official',()=>({officialFantaRpc:state.rpc}));
vi.mock('@/lib/official-publication',()=>({resultsPublished:async()=>false}));
vi.mock('next/navigation',()=>({redirect:(url:string)=>{throw new Error(`redirect:${url}`);},useRouter:()=>({refresh:vi.fn()})}));
import ResultsPreviewPage from '@/app/admin/fanta/anteprima/page';

const owner='c673253e-8eff-47da-a031-f24dfc976202';
const id=(n:number)=>`a3000000-0000-0000-0000-${String(n).padStart(12,'0')}`;
const people=Array.from({length:8},(_,i)=>({id:id(i+1),firstName:`Persona ${i+1}`,lastName:'Prova',avatarId:'elf'}));
const preview=()=>({cloneLabel:'Attacco dei cloni',patatracLabel:'Patatrac!',participants:people.map((p,i)=>({...p,points:i===0?12:5,mvp:i===0,details:[{label:'Categoria',points:i===0?15:8},{label:'Malus',points:-3}]})),teams:[{ownerId:people[7].id,firstName:people[7].firstName,lastName:'Prova',avatarId:'elf',points:50,bonuses:[{label:'Tombola!',points:10}],members:people.slice(0,7).map((p,i)=>({...p,individualPoints:i===0?12:5,clonePoints:i===0?-2:0,captain:i===0,patatrac:i===1?-5:0,contribution:i===0?15:i===1?0:5}))}]});
beforeEach(()=>{state.account={userId:owner,isAdmin:true};state.rpc.mockReset();});
it('denies anonymous users, other admins and a former admin before reading the result',async()=>{
  state.account=null;await expect(ResultsPreviewPage()).rejects.toThrow('redirect:/login');
  state.account={userId:id(1),isAdmin:true};await expect(ResultsPreviewPage()).rejects.toThrow('redirect:/profilo');
  state.account={userId:owner,isAdmin:false};await expect(ResultsPreviewPage()).rejects.toThrow('redirect:/profilo');
  expect(state.rpc).not.toHaveBeenCalled();
});
it('shows no scores when the calculation is missing or stale',async()=>{
  state.rpc.mockRejectedValue(new ApiError(409,'Non disponibile'));
  const html=renderToStaticMarkup(await ResultsPreviewPage());
  expect(html).toContain('Calcolo non disponibile o da aggiornare.');expect(html).not.toContain('Classifica squadre');
});
it('renders teams, participants, MVP and score details from the private RPC',async()=>{
  state.rpc.mockResolvedValue(preview());const html=renderToStaticMarkup(await ResultsPreviewPage());
  expect(state.rpc).toHaveBeenCalledWith('fanta_official_results_preview');
  for(const label of ['Classifica squadre','Partecipanti','MVP','Tombola!','Attacco dei cloni','Patatrac!','Moltiplicatore capitano','Malus'])expect(html).toContain(label);
  expect(html).toContain('50 punti');expect(html).toContain('Persona 8');
});
it('does not confuse a server error with a missing calculation',async()=>{
  state.rpc.mockRejectedValue(new ApiError(503,'Errore'));await expect(ResultsPreviewPage()).rejects.toThrow('Errore');
});
