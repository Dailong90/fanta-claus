import {beforeEach,expect,it,vi} from 'vitest';
const state=vi.hoisted(()=>({logged:false,admin:false,userId:'c673253e-8eff-47da-a031-f24dfc976202',rpc:vi.fn()}));
vi.mock('@/lib/auth',()=>({requireAccount:async()=>{const{ApiError}=await import('@/lib/api');if(!state.logged)throw new ApiError(401,'Accesso richiesto.');return{userId:state.userId,isAdmin:state.admin};},requireAdmin:async()=>{const{ApiError}=await import('@/lib/api');if(!state.logged)throw new ApiError(401,'Accesso richiesto.');if(!state.admin)throw new ApiError(403,'Admin richiesto.');return{userId:state.userId,isAdmin:state.admin};}}));
vi.mock('@/lib/supabase/server',()=>({userClient:async()=>({rpc:state.rpc})}));
import *as official from '@/app/api/admin/secret-santa/delivery/route';
import *as participant from '@/app/api/profile/secret-santa/delivery/route';
import *as simulated from '@/app/api/admin/simulations/[id]/secret-santa/delivery/route';
const id='90000000-0000-0000-0000-000000000001',context={params:Promise.resolve({id})};
const status={gameId:id,revision:0,deadline:null,now:'2026-12-10T12:00:00Z',frozen:false},command={revision:0,requestId:id,deadline:'2026-12-24T15:00:00Z'};
const req=(body?:unknown,query='',origin='https://game.test')=>new Request('https://game.test/api/admin/secret-santa/delivery'+query,{method:body===undefined?'GET':'POST',headers:{origin,'content-type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})});
beforeEach(()=>{state.logged=state.admin=false;state.userId='c673253e-8eff-47da-a031-f24dfc976202';state.rpc.mockReset().mockResolvedValue({data:status,error:null});});
it.each(['anonymous','user-a','user-b','other-admin'])('blocks %s before any database access',async who=>{
  state.logged=who!=='anonymous';state.admin=who==='other-admin';state.userId=who;
  const responses=await Promise.all([official.GET(req()),official.POST(req(command)),simulated.GET(req(),context),simulated.POST(req(command),context)]);expect(responses.map(r=>r.status)).toEqual(Array(4).fill(state.logged?403:401));expect(state.rpc).not.toHaveBeenCalled();expect(responses.every(r=>r.headers.get('cache-control')==='no-store')).toBe(true);
});
it('reads only the official game or the validated simulation route scope',async()=>{
  state.logged=state.admin=true;expect((await official.GET(req())).status).toBe(200);expect(state.rpc).toHaveBeenLastCalledWith('gift_delivery_status',{p_game_id:null});
  expect((await simulated.GET(req(),context)).status).toBe(200);expect(state.rpc).toHaveBeenLastCalledWith('gift_delivery_status',{p_game_id:id});
});
it('passes the setting, revision and retry identity without accepting a body game identity',async()=>{
  state.logged=state.admin=true;expect((await official.POST(req(command))).status).toBe(200);expect(state.rpc).toHaveBeenLastCalledWith('set_gift_delivery',{p_game_id:null,p_revision:0,p_request_id:id,p_deadline:command.deadline});
  expect((await simulated.POST(req({...command,deadline:null}),context)).status).toBe(200);expect(state.rpc).toHaveBeenLastCalledWith('set_gift_delivery',{p_game_id:id,p_revision:0,p_request_id:id,p_deadline:null});
});
it.each([{...command,userId:id},{...command,gameId:id},{...command,revision:-1},{...command,revision:'0'},{...command,requestId:'bad'},{...command,deadline:'infinity'},{...command,deadline:undefined}])('rejects invalid command %j',async body=>{
  state.logged=state.admin=true;expect((await official.POST(req(body))).status).toBe(400);expect(state.rpc).not.toHaveBeenCalled();
});
it('rejects query identities, malformed route IDs and cross-origin updates',async()=>{
  state.logged=state.admin=true;expect((await official.GET(req(undefined,'?gameId='+id))).status).toBe(400);expect((await official.POST(req(command,'','https://evil.test'))).status).toBe(403);expect((await simulated.GET(req(),{params:Promise.resolve({id:'bad'})})).status).toBe(400);expect(state.rpc).not.toHaveBeenCalled();
});
it.each([['PT409',409],['40001',409],['42501',403],['PT503',503]])('maps database refusal %s to %s without SQL details',async(code,http)=>{
  state.logged=state.admin=true;state.rpc.mockResolvedValue({data:null,error:{code,details:'private SQL'}});const response=await official.POST(req(command));expect(response.status).toBe(http);expect(await response.text()).not.toContain('private SQL');
});
it('rejects a malformed database response without returning its data',async()=>{state.logged=state.admin=true;state.rpc.mockResolvedValue({data:{...status,deadline:'infinity',secret:'private'},error:null});const response=await official.GET(req());expect(response.status).toBe(500);expect(await response.text()).not.toContain('private');});
it('requires a session and fixes participant reads to the official game',async()=>{
  expect((await participant.GET(req())).status).toBe(401);expect(state.rpc).not.toHaveBeenCalled();
  state.logged=true;state.userId='ordinary-participant';
  const response=await participant.GET(req());expect(response.status).toBe(200);expect(response.headers.get('cache-control')).toBe('no-store');
  expect(state.rpc).toHaveBeenLastCalledWith('gift_delivery_status',{p_game_id:null});
  state.rpc.mockClear();expect((await participant.GET(req(undefined,'?gameId='+id))).status).toBe(400);expect(state.rpc).not.toHaveBeenCalled();
});
it('preserves database membership checks for participant reads',async()=>{
  state.logged=true;state.rpc.mockResolvedValue({data:null,error:{code:'42501'}});
  expect((await participant.GET(req())).status).toBe(403);
});
