import {beforeEach,expect,it,vi} from 'vitest';
const state=vi.hoisted(()=>({admin:true,rpc:vi.fn()}));
vi.mock('@/lib/auth',async()=>{const {ApiError}=await import('@/lib/api');return {requireAdmin:async()=>{if(!state.admin)throw new ApiError(403,'Admin required');return {};}};});
vi.mock('@/lib/fanta-official',()=>({officialFantaRpc:state.rpc}));
import {GET,POST} from '@/app/api/admin/fanta-official/score/route';

const request=(body:unknown)=>new Request('https://game.test/api/admin/fanta-official/score',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
beforeEach(()=>{state.admin=true;state.rpc.mockReset().mockResolvedValue({calculated:true,current:true,results:[{owner:'secret',points:99}]});});
it('returns only calculation status, never scores or identities',async()=>{
  const response=await POST(request({}));expect(response.status).toBe(200);
  expect(await response.json()).toEqual({calculated:true,current:true});
  expect(state.rpc).toHaveBeenCalledWith('fanta_official_score_calculate');
});
it('rejects non-admin users and client-supplied calculation inputs',async()=>{
  expect((await POST(request({votes:{}}))).status).toBe(400);expect(state.rpc).not.toHaveBeenCalled();
  state.admin=false;expect((await GET(new Request('https://game.test/api/admin/fanta-official/score'))).status).toBe(403);
  expect((await POST(request({}))).status).toBe(403);expect(state.rpc).not.toHaveBeenCalled();
});
