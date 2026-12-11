import { beforeEach,expect,it,vi } from 'vitest';
import { fantaFixture,fantaId } from './fanta-fixture';
const state=vi.hoisted(()=>({logged:false,admin:false,userId:'',rpc:vi.fn()}));
vi.mock('@/lib/auth',()=>({requireAdmin:async()=>{const{ApiError}=await import('@/lib/api');if(!state.logged)throw new ApiError(401,'Accesso');if(!state.admin)throw new ApiError(403,'Admin');return {userId:state.userId,isAdmin:true};}}));
vi.mock('@/lib/supabase/server',()=>({userClient:async()=>({rpc:state.rpc})}));
import * as list from '@/app/api/admin/fanta/route';
import * as detail from '@/app/api/admin/fanta/[id]/route';
import { parseFanta } from '@/lib/fanta-contracts';
const ctx={params:Promise.resolve({id:fantaId(90)})};
const req=(method='GET',body?:unknown,query='')=>new Request('https://game.test/api/admin/fanta/'+fantaId(90)+query,{method,headers:body===undefined?{}:{'content-type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})});
beforeEach(()=>{state.logged=state.admin=false;state.userId='';state.rpc.mockReset().mockImplementation(async(name:string)=>({data:name==='fanta_list'?[]:fantaFixture(),error:null}));});
it('selects a trial only after a persisted personal-admin command',async()=>{
  state.logged=state.admin=true;state.userId='c673253e-8eff-47da-a031-f24dfc976202';
  const command={revision:0,action:'phase',payload:{phase:'teams'}};
  const response=await detail.PATCH(req('PATCH',command),ctx);
  expect(response.status).toBe(200);expect(response.headers.get('set-cookie')).toContain('fc_fanta_preview='+fantaId(90));
  state.userId=fantaId(80);
  expect((await detail.PATCH(req('PATCH',command),ctx)).headers.get('set-cookie')).toBeNull();
  state.userId='c673253e-8eff-47da-a031-f24dfc976202';
  state.rpc.mockResolvedValue({data:null,error:{code:'PT409'}});
  const failed=await detail.PATCH(req('PATCH',command),ctx);
  expect(failed.status).toBe(409);expect(failed.headers.get('set-cookie')).toBeNull();
});
it.each([false,true])('guards all methods before RPC, logged=%s',async logged=>{
  state.logged=logged;const result=await Promise.all([list.GET(req()),list.POST(req('POST',{name:'Prova'})),detail.GET(req(),ctx),detail.PATCH(req('PATCH',{}),ctx),detail.DELETE(req('DELETE',{}),ctx)]);
  expect(result.map(r=>r.status)).toEqual(Array(5).fill(logged?403:401));expect(state.rpc).not.toHaveBeenCalled();
});
it('creates session-owned trials and rejects caller-selected identities or rosters',async()=>{
  state.logged=state.admin=true;expect((await list.POST(req('POST',{name:'Prova'}))).status).toBe(201);expect(state.rpc).toHaveBeenLastCalledWith('fanta_create',{p_name:'Prova'});
  expect((await list.POST(req('POST',{name:'Prova',ownerId:fantaId(1)}))).status).toBe(400);
  expect((await list.POST(req('POST',{name:'Prova',participants:[fantaId(1)]}))).status).toBe(400);
});
it.each([
  ['phase',{}],['phase',{phase:'published'}],['phase',{phase:'wrong'}],['phase',{phase:['votes']}],['phase',{phase:'votes',ownerId:fantaId(1)}],
  ['team',{ownerId:fantaId(1),members:[fantaId(1)],captainId:fantaId(1)}],['team',{ownerId:fantaId(1),members:[fantaId(2),fantaId(2)],captainId:null}],
  ['team',{ownerId:fantaId(1),members:[fantaId(2)],captainId:fantaId(3)}],['team',{ownerId:fantaId(1),members:Array.from({length:8},(_,i)=>fantaId(i+2)),captainId:null}],
  ['team',{ownerId:fantaId(1),members:[fantaId(2)]}],['gift',{giverId:fantaId(1),categoryIds:[],bonus:0}],['gift',{giverId:fantaId(1),categoryIds:[fantaId(70)],bonus:'5'}],
  ['gift',{giverId:fantaId(1),categoryIds:[fantaId(70)],bonus:0,receiverId:fantaId(2)}],['category',{id:null,label:'A',points:1.5}],['award',{code:'wrong',label:'A',points:10}],
  ['open_votes',{now:'ignored'}],['ballot',{voterId:fantaId(1),votes:[]}],['ballot',{voterId:fantaId(1),votes:Array(3).fill({code:'best_wrapping',targetId:fantaId(2)})}],['ballot',{voterId:fantaId(1),votes:[{code:'best_wrapping',targetId:fantaId(1)},{code:'worst_wrapping',targetId:fantaId(2)},{code:'most_fitting',targetId:fantaId(2)}]}],
  ['vote',{voterId:fantaId(1),targetId:fantaId(1),code:'best_wrapping'}],['clock',{now:'infinity'}],['publish',{official:true}],['unknown',{}],
])('rejects invalid %s before RPC',async(action,payload)=>{state.logged=state.admin=true;expect((await detail.PATCH(req('PATCH',{revision:0,action,payload}),ctx)).status).toBe(400);expect(state.rpc).not.toHaveBeenCalled();});
it.each([
  ...(['setup','teams','waiting_votes','votes','closed'] as const).map<[string,{phase:string}]>(phase=>['phase',{phase}]),
  ['team',{ownerId:fantaId(1),members:[fantaId(2)],captainId:fantaId(2)}],['gift',{giverId:fantaId(2),categoryIds:[fantaId(70),fantaId(71)],bonus:-2}],
  ['open_votes',{}],['ballot',{voterId:fantaId(1),votes:['best_wrapping','worst_wrapping','most_fitting'].map(code=>({code,targetId:fantaId(2)}))}],
  ['category',{id:null,label:'Libro',points:10}],['award',{code:'best_wrapping',label:'Fiocco d’oro',points:7}],['vote',{voterId:fantaId(1),targetId:fantaId(2),code:'best_wrapping'}],['publish',{}],
])('passes validated %s to the transactional RPC',async(action,payload)=>{state.logged=state.admin=true;const res=await detail.PATCH(req('PATCH',{revision:0,action,payload}),ctx);expect(res.status).toBe(200);expect(res.headers.get('cache-control')).toBe('no-store');expect(state.rpc).toHaveBeenCalledWith('fanta_command',{p_game_id:fantaId(90),p_revision:0,p_action:action,p_payload:payload});});
it.each([['42501',403],['PT409',409],['PT423',409],['PT422',409],['22023',400],['XX000',503]])('sanitizes DB error %s',async(code,status)=>{
  state.logged=state.admin=true;state.rpc.mockResolvedValue({data:null,error:{code,message:'private-db-detail'}});const res=await detail.GET(req(),ctx);expect(res.status).toBe(status);expect(await res.text()).not.toContain('private-db-detail');
});
it('blocks query identity, cross-origin bodies and invalid versions',async()=>{
  state.logged=state.admin=true;expect((await detail.GET(req('GET',undefined,'?ownerId='+fantaId(1)),ctx)).status).toBe(400);
  const attack=new Request('https://game.test/api/admin/fanta',{method:'POST',headers:{origin:'https://evil.test','content-type':'application/json'},body:JSON.stringify({name:'Trial'})});expect((await list.POST(attack)).status).toBe(403);
  expect((await detail.PATCH(req('PATCH',{revision:-1,action:'publish',payload:{}}),ctx)).status).toBe(400);expect(state.rpc).not.toHaveBeenCalled();
});
it('validates external projections rather than trusting a cast',()=>{expect(parseFanta(fantaFixture()).participants).toHaveLength(9);const bad=fantaFixture();bad.teams=[{ownerId:fantaId(1),members:[fantaId(1)],captainId:null}];expect(()=>parseFanta(bad)).toThrow();});
