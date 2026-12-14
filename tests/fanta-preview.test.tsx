import { beforeEach, expect, it, vi } from 'vitest';
import type { Account } from '@/lib/identity-contracts';
import { fantaFixture, fantaId } from './fanta-fixture';
const state=vi.hoisted(()=>({account:null as Account|null,rpc:vi.fn(),selected:undefined as string|undefined}));
vi.mock('next/headers',()=>({cookies:async()=>({get:()=>state.selected?{value:state.selected}:undefined})}));
vi.mock('@/lib/auth',()=>({currentAccount:async()=>state.account}));
vi.mock('@/lib/fanta',()=>({fantaRpc:state.rpc}));
vi.mock('@/lib/fanta-official',()=>({availableOfficialFanta:async()=>null}));
vi.mock('next/navigation',()=>({redirect:(url:string)=>{throw new Error('redirect:'+url);}}));
import { canPreviewFanta, FANTA_PREVIEW_ACCOUNT_ID, latestFantaPreviewId, myFantaPreview, demoFantaTeam, profileFantaTeam } from '@/lib/fanta-preview';
import SquadPreviewPage from '@/app/profilo/squadra/page';
const luca:Account={userId:FANTA_PREVIEW_ACCOUNT_ID,email:'preview@example.test',profile:{firstName:'Luca',lastName:'Garofalo',avatarId:'elf'},isAdmin:true,participating:true};
beforeEach(()=>{
  state.account=null;state.selected=undefined;state.rpc.mockReset().mockImplementation(async(name:string)=>{
    if(name==='fanta_list')return[{id:fantaId(90),name:'Prova Fanta',createdAt:'2026-12-09T12:00:00Z'}];
    const sim=fantaFixture();sim.participants[0]={...sim.participants[0],firstName:'Luca',lastName:'Garofalo'};return sim;
  });
});
it('authorizes only the verified account ID while the admin role is current',async()=>{
  expect(canPreviewFanta(luca)).toBe(true);
  expect(canPreviewFanta({...luca,userId:fantaId(1)})).toBe(false);
  expect(canPreviewFanta({...luca,isAdmin:false})).toBe(false);
  expect(await latestFantaPreviewId({...luca,userId:fantaId(1)})).toBeNull();expect(state.rpc).not.toHaveBeenCalled();
});
it.each([null,{...luca,userId:fantaId(1)},{...luca,isAdmin:false}])('guards the full-screen route before any trial read',async account=>{
  state.account=account;await expect(SquadPreviewPage()).rejects.toThrow('redirect:'+(account?'/profilo':'/login'));expect(state.rpc).not.toHaveBeenCalled();
});
it('resolves a unique copied participant in the latest creator-private trial',async()=>{
  const result=await myFantaPreview(luca);expect(result.ownerId).toBe(fantaId(1));expect(result.sim.id).toBe(fantaId(90));
  expect(state.rpc.mock.calls.map(args=>args[0])).toEqual(['fanta_list','fanta_detail']);
  expect(state.rpc).toHaveBeenLastCalledWith('fanta_detail',{p_game_id:fantaId(90)});
});
it('uses the selected creator-owned trial and falls back when it is absent or foreign',async()=>{
  state.rpc.mockResolvedValue([{id:fantaId(91),name:'Nuova',createdAt:'2026-12-10T12:00:00Z'},{id:fantaId(90),name:'Scelta',createdAt:'2026-12-09T12:00:00Z'}]);
  state.selected=fantaId(90);expect(await latestFantaPreviewId(luca)).toBe(fantaId(90));
  state.selected=fantaId(99);expect(await latestFantaPreviewId(luca)).toBe(fantaId(91));
});
it.each(['setup','teams','waiting_votes','votes','closed'] as const)('uses only saved players and hides result examples in %s',phase=>{
  const sim={...fantaFixture(),phase};
  expect(profileFantaTeam({sim,ownerId:fantaId(1)}).formation.members).toEqual([]);
  sim.teams=[{ownerId:fantaId(1),members:[fantaId(2),fantaId(3)],captainId:fantaId(2)}];
  const preview=profileFantaTeam({sim,ownerId:fantaId(1)});
  expect(preview.formation.members).toEqual(sim.teams[0].members);expect(preview.locked).toBe(phase!=='teams');
  expect(preview).not.toHaveProperty('result');
});
it.each(['missing','duplicate','no-trial','denied'])('does not silently select another owner: %s',async scenario=>{
  state.rpc.mockImplementation(async(name:string)=>{
    if(name==='fanta_list')return scenario==='no-trial'?[]:[{id:fantaId(90),name:'Prova',createdAt:'2026-12-09T12:00:00Z'}];
    if(scenario==='denied')throw new Error('creator denied');
    const sim=fantaFixture();if(scenario==='duplicate')for(let i=0;i<2;i++)sim.participants[i]={...sim.participants[i],firstName:'Luca',lastName:'Garofalo'};return sim;
  });
  await expect(myFantaPreview(luca)).rejects.toThrow(scenario==='denied'?'creator denied':'Simulazione non disponibile.');
});
it('builds a presentation-only result with signed examples and captain multiplier without changing trial data',()=>{
  const sim=fantaFixture(),before=JSON.stringify(sim);
  const demo=demoFantaTeam({sim,ownerId:fantaId(1)});
  expect(demo.formation.members).toHaveLength(7);
  expect(demo.formation.members).not.toContain(fantaId(1));
  expect(demo.result.members.map(m=>m.points)).toEqual([22.5,10,-7,5,-3,0,12]);
  expect(demo.result.total).toBe(39.5);expect(JSON.stringify(sim)).toBe(before);
});
