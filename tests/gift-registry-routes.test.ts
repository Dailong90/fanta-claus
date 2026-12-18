import { beforeEach, expect, it, vi } from 'vitest';
const state=vi.hoisted(()=>({admin:true,rpc:vi.fn()}));
vi.mock('@/lib/auth',async()=>{const {ApiError}=await import('@/lib/api');return {requireAdmin:async()=>{if(!state.admin)throw new ApiError(403,'Admin required');return {};}};});
vi.mock('@/lib/fanta-official',()=>({officialFantaRpc:state.rpc}));
import { GET, PUT } from '@/app/api/admin/gift-registry/route';
import { GET as GET_RULES } from '@/app/api/admin/gift-rules/route';

const id='81000000-0000-0000-0000-000000000001';
const raw=()=>({revision:1,published:false,exchangeStarted:false,participants:[{id,firstName:'Anna',lastName:'Rossi',avatarId:'elf'}],gifts:[],rules:[
  {key:'culture',kind:'category',label:'Fatti una cultura',description:'Cultura e musica.',points:9,threshold:null,active:true,order:1},
  {key:'price-tag',kind:'malus',label:'Quanto mi costi!',description:'Prezzo attaccato.',points:-5,threshold:null,active:true,order:1},
  {key:'greeting-card',kind:'special',label:'Tanti auguri!',description:'Biglietto.',points:3,threshold:null,active:true,order:1},
  {key:'reciprocal-love',kind:'special',label:'Amore reciproco',description:'Scambio reciproco.',points:6,threshold:null,active:true,order:2}]});
const req=(body:unknown)=>new Request('https://game.test/api/admin/gift-registry',{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
beforeEach(()=>{state.admin=true;state.rpc.mockReset().mockResolvedValue(raw());});

it('returns no points or scoring data to the gift registration client',async()=>{
  const data=raw();data.rules[0].description='Classificazione +4 punti';state.rpc.mockResolvedValue(data);
  const response=await GET(new Request('https://game.test/api/admin/gift-registry'));
  expect(response.status).toBe(200);
  const body=await response.json();
  expect(JSON.stringify(body)).not.toMatch(/\b(points|threshold|classifica|scores)\b/i);
  expect(body.rules.some((rule:Record<string,unknown>)=>rule.key==='reciprocal-love')).toBe(true);
  expect(JSON.stringify(body)).not.toMatch(/[+]4/);
});

it('returns recipient facts without forwarding an unexpected giver field',async()=>{
  const data={...raw(),gifts:[{recipientId:id,giverId:'81000000-0000-0000-0000-000000000002',delivery:'delivered',categoryKey:'culture',notes:'Libro',malusKeys:[],manualSpecialKeys:[],revision:1}]};
  state.rpc.mockResolvedValue(data);
  const response=await GET(new Request('https://game.test/api/admin/gift-registry'));
  const body=await response.json();
  expect(response.status).toBe(200);
  expect(body.gifts[0].recipientId).toBe(id);
  expect(body.gifts[0]).not.toHaveProperty('giverId');
});

it('keeps the rule editor payload separate from participant and gift facts',async()=>{
  const response=await GET_RULES(new Request('https://game.test/api/admin/gift-rules'));
  expect(response.status).toBe(200);
  const body=await response.json();
  expect(state.rpc).toHaveBeenCalledWith('fanta_official_rules_admin');
  expect(Object.keys(body).sort()).toEqual(['exchangeStarted','published','revision','rules']);
});

it('validates and delegates a participant fact with optimistic revision',async()=>{
  const response=await PUT(req({recipientId:id,delivery:'delivered',categoryKey:'culture',notes:'Libro',malusKeys:['price-tag'],manualSpecialKeys:['greeting-card'],revision:4}));
  expect(response.status).toBe(200);
  expect(state.rpc).toHaveBeenCalledWith('fanta_official_gift_save',{p_recipient:id,p_delivery:'delivered',p_category:'culture',p_notes:'Libro',p_malus:['price-tag'],p_specials:['greeting-card'],p_revision:4});
});

it('rejects duplicate selections, extra fields and non-admin callers',async()=>{
  expect((await PUT(req({recipientId:id,delivery:'delivered',categoryKey:'culture',notes:'',malusKeys:['price-tag','price-tag'],manualSpecialKeys:[],revision:null}))).status).toBe(400);
  expect((await PUT(req({recipientId:id,delivery:'delivered',categoryKey:'culture',notes:'',malusKeys:[],manualSpecialKeys:[],revision:null,ownerId:id}))).status).toBe(400);
  expect((await PUT(req({recipientId:id,giverId:id,delivery:'delivered',categoryKey:'culture',notes:'',malusKeys:[],manualSpecialKeys:[],revision:null}))).status).toBe(400);
  state.admin=false;
  expect((await GET(new Request('https://game.test/api/admin/gift-registry'))).status).toBe(403);
  expect(state.rpc).not.toHaveBeenCalled();
});
