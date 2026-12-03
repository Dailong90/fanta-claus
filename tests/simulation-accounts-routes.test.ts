import { beforeEach,expect,it,vi } from 'vitest';
const state=vi.hoisted(()=>({logged:false,rpc:vi.fn()}));
vi.mock('@/lib/auth',()=>({requireAccount:async()=>{if(!state.logged){const{ApiError}=await import('@/lib/api');throw new ApiError(401,'Accesso richiesto.');}}}));
vi.mock('@/lib/supabase/server',()=>({userClient:async()=>({rpc:state.rpc})}));
import * as personal from '@/app/api/profile/simulations/[id]/secret-santa/route';
const id='00000000-0000-0000-0000-000000000111';
const context={params:Promise.resolve({id})};
const req=(body?:unknown,query='',origin='https://game.test')=>new Request('https://game.test/api/profile/simulations/'+id+'/secret-santa'+query,{method:body===undefined?'GET':'POST',headers:{'content-type':'application/json',origin},...(body===undefined?{}:{body:JSON.stringify(body)})});
beforeEach(()=>{state.logged=false;state.rpc.mockReset().mockResolvedValue({data:{phase:'waiting',recipient:null,scheduledAt:null},error:null});});
it('rejects anonymous reads and reveals before database access',async()=>{
 expect((await personal.GET(req(),context)).status).toBe(401);expect((await personal.POST(req({}),context)).status).toBe(401);expect(state.rpc).not.toHaveBeenCalled();
});
it('reads the session participant only, with no shared cache',async()=>{
 state.logged=true;const response=await personal.GET(req(),context);expect(response.status).toBe(200);expect(response.headers.get('cache-control')).toBe('no-store');
 expect(state.rpc).toHaveBeenCalledWith('my_simulation_secret',{p_game_id:id,p_reveal:false});
});
it('reveals only the session participant and explicit game',async()=>{
 state.logged=true;expect((await personal.POST(req({}),context)).status).toBe(200);
 expect(state.rpc).toHaveBeenCalledWith('my_simulation_secret',{p_game_id:id,p_reveal:true});
});
it.each(['userId','participantId','receiverId','editionId'])('rejects caller identity field %s in query and body',async key=>{
 state.logged=true;expect((await personal.GET(req(undefined,'?'+key+'='+id),context)).status).toBe(400);expect((await personal.POST(req({[key]:id}),context)).status).toBe(400);expect(state.rpc).not.toHaveBeenCalled();
});
it('denies access to another simulation through database ownership',async()=>{
 state.logged=true;state.rpc.mockResolvedValue({data:null,error:{code:'42501'}});expect((await personal.GET(req(),context)).status).toBe(403);
});
it('rejects invalid game and cross-origin reveal',async()=>{
 state.logged=true;expect((await personal.GET(req(),{params:Promise.resolve({id:'invalid'})})).status).toBe(400);expect((await personal.POST(req({},'','https://evil.test'),context)).status).toBe(403);expect(state.rpc).not.toHaveBeenCalled();
});
