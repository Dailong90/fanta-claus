import { beforeEach, expect, it, vi } from 'vitest';
const state=vi.hoisted(()=>({ admin:false, logged:false, rpc:vi.fn() }));
vi.mock('@/lib/auth',()=>({ requireAdmin:async()=>{ const { ApiError }=await import('@/lib/api'); if (!state.logged) throw new ApiError(401,'Accesso'); if (!state.admin) throw new ApiError(403,'Admin'); } }));
vi.mock('@/lib/supabase/server',()=>({ userClient:async()=>({ rpc:state.rpc }) }));
import * as list from '@/app/api/admin/simulations/route';
import * as detail from '@/app/api/admin/simulations/[id]/route';
import * as participants from '@/app/api/admin/simulations/[id]/participants/route';
const id='00000000-0000-0000-0000-000000000111';
const sim={ id,name:'Test',createdAt:'2026-11-20T12:00:00Z',revision:0,now:'2026-11-20T12:00:00Z',frozenAt:null,closesAt:null,registrationsOpen:false,locked:false,phase:'setup',participants:[],personalParticipant:null,participating:false };
const context={ params:Promise.resolve({ id }) };
const req=(body:unknown,method='POST',origin='https://game.test')=>new Request('https://game.test/api/admin/simulations/'+id,{ method,headers:{ 'content-type':'application/json',origin },body:JSON.stringify(body) });
beforeEach(()=>{ state.admin=false;state.logged=false;state.rpc.mockReset().mockImplementation(async(name:string)=>({ data:name==='list_simulations'?[sim]:sim,error:null })); });
it.each([false,true])('protects every method before database access, logged=%s',async logged=>{
  state.logged=logged;
  const responses=await Promise.all([list.GET(),list.POST(req({ name:'Test' })),detail.GET(req({}),context),detail.PATCH(req({}),context),detail.DELETE(req({}),context),participants.POST(req({}),context),participants.PATCH(req({}),context),participants.DELETE(req({}),context)]);
  expect(responses.map(r=>r.status)).toEqual(Array(8).fill(logged?403:401));expect(state.rpc).not.toHaveBeenCalled();
});
it('creates and reads persisted simulations',async()=>{
  state.logged=state.admin=true;expect((await list.POST(req({ name:'Test' }))).status).toBe(201);expect(state.rpc).toHaveBeenCalledWith('create_simulation',{ p_name:'Test' });
  expect((await detail.GET(req({}),context)).status).toBe(200);expect((await list.GET()).status).toBe(200);
});
it('creates personal participation only through the session-bound constructor',async()=>{
  state.logged=state.admin=true;
  expect((await list.POST(req({name:'Test',participate:true}))).status).toBe(201);
  expect(state.rpc).toHaveBeenCalledWith('create_personal_simulation',{p_name:'Test'});
});
it.each([{name:'Test',participate:'true'},{name:'Test',participate:null},{name:'Test',participate:true,userId:id}])('rejects manipulated personal participation %j',async body=>{
  state.logged=state.admin=true;expect((await list.POST(req(body))).status).toBe(400);expect(state.rpc).not.toHaveBeenCalled();
});
it.each([{ name:'Test',editionId:2027 },{ name:'Test',isAdmin:true },{ name:'\u0000' },{ name:23 }])('rejects untrusted creation %j',async body=>{
  state.logged=state.admin=true;expect((await list.POST(req(body))).status).toBe(400);expect(state.rpc).not.toHaveBeenCalled();
});
it('requires a valid version and explicit scope for configuration',async()=>{
  state.logged=state.admin=true;
  const body={ revision:0,name:'Test',registrationsOpen:true,closesAt:'2026-12-20T12:00:00Z',frozenAt:null };
  expect((await detail.PATCH(req(body,'PATCH'),context)).status).toBe(200);
  expect((await detail.PATCH(req({ ...body,revision:-1 },'PATCH'),context)).status).toBe(400);
  expect((await detail.PATCH(req({ ...body,closesAt:'infinity' },'PATCH'),context)).status).toBe(400);
  expect((await detail.GET(req({}),{ params:Promise.resolve({ id:'invalid' }) })).status).toBe(400);
});
it.each(['40001','PT409'])('reports database version conflict %s without a success response',async code=>{
  state.logged=state.admin=true;state.rpc.mockResolvedValue({ data:null,error:{ code } });
  expect((await detail.DELETE(req({ revision:0,confirmation:'Test' },'DELETE'),context)).status).toBe(409);
});
it('rejects fabricated Auth identity and participant ownership fields',async()=>{
  state.logged=state.admin=true;
  expect((await participants.POST(req({ revision:0,firstName:'A',lastName:'B',avatarId:'elf',userId:id }),context)).status).toBe(400);
  expect((await participants.POST(req({ revision:0,firstName:'A',lastName:'B',avatarId:'elf' }),context)).status).toBe(200);
  expect(state.rpc).toHaveBeenCalledWith('simulation_participant',expect.objectContaining({ p_game_id:id,p_participant_id:null,p_action:'create' }));
});
it('checks Origin before mutation and demands deletion confirmation',async()=>{
  state.logged=state.admin=true;expect((await list.POST(req({ name:'Test' },'POST','https://evil.test'))).status).toBe(403);
  expect((await detail.DELETE(req({ revision:0 },'DELETE'),context)).status).toBe(400);expect(state.rpc).not.toHaveBeenCalled();
});
