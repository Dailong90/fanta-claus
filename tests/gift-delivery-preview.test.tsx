// @vitest-environment jsdom
import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {act,cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
import GiftDeliveryPreview from '@/components/secret-santa/GiftDeliveryPreview';
import GiftDeliveryDeadlineForm from '@/components/secret-santa/GiftDeliveryDeadlineForm';
import {parseGiftDelivery,type GiftDeliveryStatus} from '@/lib/gift-delivery-contracts';
const id='90000000-0000-0000-0000-000000000001',other='90000000-0000-0000-0000-000000000002',endpoint='/api/admin/secret-santa/delivery';
const initial:GiftDeliveryStatus={gameId:id,revision:0,deadline:null,now:'2026-12-10T12:00:00Z',frozen:false};
const field=()=>screen.getByLabelText('Termine consegna regalo (ora del dispositivo)') as HTMLInputElement;
beforeEach(()=>localStorage.clear());afterEach(()=>{cleanup();vi.unstubAllGlobals();vi.useRealTimers();});
it('waits for the server acknowledgement, persists the date, reloads it and allows clearing',async()=>{
  let saved=initial,finish:(r:Response)=>void=()=>{};
  const fetcher=vi.fn<(url:string,init?:RequestInit)=>Promise<Response>>((_url,request)=>request?.method==='POST'?new Promise(resolve=>{finish=resolve;}):Promise.resolve(new Response(JSON.stringify(saved))));vi.stubGlobal('fetch',fetcher);
  let view=render(<GiftDeliveryDeadlineForm gameId={id} endpoint={endpoint}/>);await waitFor(()=>expect(field().disabled).toBe(false));
  fireEvent.change(field(),{target:{value:'2026-12-24T15:00'}});fireEvent.click(screen.getByRole('button',{name:'Salva scadenza'}));
  expect(screen.queryByText('Scadenza salvata.')).toBeNull();expect(field().disabled).toBe(true);
  const payload=JSON.parse(fetcher.mock.calls.find(c=>c[1]?.method==='POST')![1]!.body as string);expect(payload).toMatchObject({revision:0,deadline:new Date('2026-12-24T15:00').toISOString()});expect(payload.requestId).toMatch(/^[a-f0-9-]{36}$/);
  saved={...initial,revision:1,deadline:payload.deadline};await act(async()=>finish(new Response(JSON.stringify(saved))));await screen.findByText('Scadenza salvata.');expect(localStorage.length).toBe(0);
  view.unmount();view=render(<GiftDeliveryDeadlineForm gameId={id} endpoint={endpoint}/>);await waitFor(()=>expect(field().value).toBe('2026-12-24T15:00'));
  fireEvent.change(field(),{target:{value:''}});fireEvent.click(screen.getByRole('button',{name:'Salva scadenza'}));expect(JSON.parse(fetcher.mock.calls.at(-1)![1]!.body as string)).toMatchObject({revision:1,deadline:null});
  await act(async()=>finish(new Response(JSON.stringify({...initial,revision:2}))));await screen.findByText('Scadenza salvata.');expect(field().value).toBe('');view.unmount();
});
it('requires explicit reload after a conflict and recovers the confirmed server date',async()=>{
  let current=initial;const fetcher=vi.fn<(url:string,init?:RequestInit)=>Promise<Response>>((_url,req)=>Promise.resolve(req?.method==='POST'?new Response(JSON.stringify({error:'Lo stato è cambiato. Aggiorna e riprova.'}),{status:409}):new Response(JSON.stringify(current))));vi.stubGlobal('fetch',fetcher);
  render(<GiftDeliveryDeadlineForm gameId={id} endpoint={endpoint}/>);await waitFor(()=>expect(field().disabled).toBe(false));fireEvent.change(field(),{target:{value:'2026-12-24T15:00'}});fireEvent.click(screen.getByRole('button',{name:'Salva scadenza'}));await screen.findByText('Lo stato è cambiato. Aggiorna e riprova.');expect(field().disabled).toBe(true);expect(screen.queryByText('Scadenza salvata.')).toBeNull();
  current={...initial,revision:2,deadline:'2026-12-23T12:00:00Z'};fireEvent.click(screen.getByRole('button',{name:'Aggiorna'}));await waitFor(()=>expect(field().disabled).toBe(false));expect(new Date(field().value).toISOString()).toBe(new Date(current.deadline!).toISOString());
});
it('shows a loading failure and can retry without writing a date',async()=>{
  const fetcher=vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({error:'Caricamento non riuscito.'}),{status:503})).mockImplementation(()=>Promise.resolve(new Response(JSON.stringify(initial))));vi.stubGlobal('fetch',fetcher);
  render(<GiftDeliveryDeadlineForm gameId={id} endpoint={endpoint}/>);await screen.findByText('Caricamento non riuscito.');expect(field().disabled).toBe(true);fireEvent.click(screen.getByRole('button',{name:'Aggiorna'}));await waitFor(()=>expect(field().disabled).toBe(false));expect(fetcher.mock.calls.every((call:unknown[])=>!(call[1]as RequestInit)?.method)).toBe(true);
});
it('uses server data instead of old local preview values and refreshes on focus',async()=>{
  localStorage.setItem('fc-gift-delivery-preview-v1:'+id,'2026-12-24T15:00:00Z');let current=initial;
  vi.stubGlobal('fetch',vi.fn().mockImplementation(()=>Promise.resolve(new Response(JSON.stringify(current)))));
  render(<GiftDeliveryPreview initial={initial} endpoint={endpoint}/>);expect(screen.getByLabelText('Scadenza non impostata')).not.toBeNull();
  current={...initial,revision:1,deadline:'2026-12-23T12:00:00Z'};fireEvent(window,new Event('focus'));await waitFor(()=>expect(document.querySelector('time')?.dateTime).toBe(new Date(current.deadline!).toISOString()));
});
it('rejects a response for a different game and ignores late older responses',async()=>{
  const pending:Array<(r:Response)=>void>=[];vi.stubGlobal('fetch',vi.fn().mockImplementation(()=>new Promise<Response>(resolve=>pending.push(resolve))));
  render(<GiftDeliveryPreview initial={initial} endpoint={endpoint}/>);await waitFor(()=>expect(pending).toHaveLength(1));fireEvent(window,new Event('focus'));expect(pending).toHaveLength(2);
  await act(async()=>pending[1](new Response(JSON.stringify({...initial,revision:2,deadline:'2026-12-22T12:00:00Z'}))));
  await act(async()=>pending[0](new Response(JSON.stringify({...initial,revision:1,deadline:'2026-12-23T12:00:00Z'}))));expect(document.querySelector('time')?.dateTime).toBe('2026-12-22T12:00:00.000Z');
  fireEvent(window,new Event('focus'));await act(async()=>pending[2](new Response(JSON.stringify({...initial,gameId:other,revision:3}))));await screen.findByText('Scadenza regalo non disponibile.');expect(document.querySelector('time')?.dateTime).toBe('2026-12-22T12:00:00.000Z');
});
it('validates external deadline contracts before display',()=>{
  for(const value of [{...initial,deadline:'infinity'},{...initial,revision:-1},{...initial,gameId:'bad'},{...initial,frozen:'false'},{...initial,now:null}])expect(()=>parseGiftDelivery(value)).toThrow();
});
