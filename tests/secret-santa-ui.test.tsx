// @vitest-environment jsdom
import { act,cleanup,fireEvent,render,screen,waitFor } from '@testing-library/react';
import { afterEach,expect,it,vi } from 'vitest';
vi.mock('lottie-web/build/player/lottie_light',()=>({default:{loadAnimation:()=>({addEventListener:vi.fn(),destroy:vi.fn(),goToAndStop:vi.fn(),play:vi.fn()})}}));
import RecipientReveal from '@/components/secret-santa/RecipientReveal';
import SecretSantaAdmin from '@/components/secret-santa/SecretSantaAdmin';
const waiting={phase:'waiting',recipient:null,scheduledAt:null};const ready={...waiting,phase:'ready'};const revealed={...waiting,phase:'revealed',recipient:{firstName:'Bruno',lastName:'Natale',avatarId:'elf'}};
const adminStatus={gameId:'00000000-0000-0000-0000-000000000111',revision:0,generation:0,scheduledAt:null,drawnAt:null,unlockedAt:null,closesAt:null,now:'2026-12-03T00:00:00Z',registrationOpen:false,enrollmentLocked:false,participantCount:30,assignmentCount:0,distinctRecipientCount:0,selfAssignmentCount:0,scheduleError:null};
afterEach(()=>{cleanup();vi.useRealTimers();vi.unstubAllGlobals();});
it('waits without revealing a name or making a POST',async()=>{const fetcher=vi.fn().mockResolvedValue(new Response(JSON.stringify(waiting)));vi.stubGlobal('fetch',fetcher);render(<RecipientReveal/>);await screen.findByText('Gli elfi stanno preparando il sorteggio… ancora un po’ di pazienza!');expect(screen.queryByText('Bruno')).toBeNull();expect(screen.queryByRole('button',{name:'Scopri il destinatario'})).toBeNull();expect(fetcher.mock.calls.every(c=>!c[1].method)).toBe(true);});
it('replaces waiting with the reveal button after unlock without automatically revealing',async()=>{const fetcher=vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({...waiting,scheduledAt:'2026-12-24T11:00:00Z'}))).mockImplementation(()=>Promise.resolve(new Response(JSON.stringify(ready))));vi.stubGlobal('fetch',fetcher);render(<RecipientReveal/>);await screen.findByText('Gli elfi stanno preparando il sorteggio… ancora un po’ di pazienza!');expect(document.querySelector('time')?.dateTime).toBe('2026-12-24T11:00:00Z');fireEvent.click(screen.getByRole('button',{name:'Aggiorna'}));await screen.findByRole('button',{name:'Scopri il destinatario'});expect(screen.queryByText(/Gli elfi stanno preparando/)).toBeNull();expect(fetcher.mock.calls.every(c=>!c[1].method)).toBe(true);});
it('keeps the not-enrolled state distinct from waiting for the draw',async()=>{vi.stubGlobal('fetch',vi.fn().mockResolvedValue(new Response(JSON.stringify({...waiting,phase:'not_enrolled'}))));render(<RecipientReveal/>);await screen.findByText('Iscrizione non confermata');expect(screen.queryByText(/Gli elfi stanno preparando/)).toBeNull();expect(screen.queryByRole('button',{name:'Scopri il destinatario'})).toBeNull();});
it('does not animate or show a name until persistence succeeds',async()=>{let finish:(r:Response)=>void=()=>{};const fetcher=vi.fn().mockImplementation((_url:string,init:RequestInit)=>init?.method==='POST'?new Promise<Response>(resolve=>{finish=resolve;}):Promise.resolve(new Response(JSON.stringify(ready))));vi.stubGlobal('fetch',fetcher);render(<RecipientReveal/>);fireEvent.click(await screen.findByRole('button',{name:'Scopri il destinatario'}));expect(screen.queryByText('Mostra subito')).toBeNull();expect(screen.queryByRole('heading',{name:/Bruno/})).toBeNull();expect(screen.queryByText(/Prepara il regalo con cura:/)).toBeNull();await act(async()=>finish(new Response(JSON.stringify(revealed))));expect(screen.getByText('Mostra subito')).toBeTruthy();expect(screen.queryByRole('heading',{name:/Bruno/})).toBeNull();expect(screen.queryByText(/Prepara il regalo con cura:/)).toBeNull();fireEvent.click(screen.getByText('Mostra subito'));expect(await screen.findByRole('heading',{name:/Bruno Natale/})).toBeTruthy();expect(screen.getByText((_,element)=>element?.tagName==='P'&&element.textContent==='Prepara il regalo con cura: il nome resta un segreto tra te e gli elfi!')).toBeTruthy();});
it('retains the ready state on persistence failure and allows retry',async()=>{const fetcher=vi.fn().mockImplementation((_u:string,init:RequestInit)=>Promise.resolve(new Response(JSON.stringify(init?.method==='POST'?{error:'Riprova più tardi.'}:ready),{status:init?.method==='POST'?503:200})));vi.stubGlobal('fetch',fetcher);render(<RecipientReveal/>);fireEvent.click(await screen.findByRole('button',{name:'Scopri il destinatario'}));await screen.findByText('Riprova più tardi.');expect(screen.queryByText('Mostra subito')).toBeNull();expect((screen.getByRole('button',{name:'Scopri il destinatario'})as HTMLButtonElement).disabled).toBe(false);});
it('returns immediately to an already persisted recipient without replay',async()=>{vi.stubGlobal('fetch',vi.fn().mockResolvedValue(new Response(JSON.stringify(revealed))));render(<RecipientReveal/>);await screen.findByRole('heading',{name:/Bruno Natale/});expect(screen.getByText((_,element)=>element?.tagName==='P'&&element.textContent==='Prepara il regalo con cura: il nome resta un segreto tra te e gli elfi!')).toBeTruthy();expect(screen.queryByText('Mostra subito')).toBeNull();expect(screen.queryByRole('button',{name:'Scopri il destinatario'})).toBeNull();});
it('closes and reopens the persisted letter locally without another reveal request',async()=>{
  const fetcher=vi.fn().mockImplementation((_url:string,init:RequestInit)=>Promise.resolve(new Response(JSON.stringify(init?.method==='POST'?revealed:ready))));
  vi.stubGlobal('fetch',fetcher);render(<RecipientReveal/>);
  fireEvent.click(await screen.findByRole('button',{name:'Scopri il destinatario'}));
  fireEvent.click(await screen.findByRole('button',{name:'Mostra subito'}));
  expect(await screen.findByRole('heading',{name:'Bruno Natale'})).toBe(document.activeElement);
  const close=screen.getByRole('button',{name:'Chiudi lettera'});expect(close.getAttribute('aria-expanded')).toBe('true');
  const content=document.getElementById(close.getAttribute('aria-controls')!);expect(content?.contains(screen.getByRole('heading',{name:'Bruno Natale'}))).toBe(true);
  const giftMessage=screen.getByText(/Prepara il regalo con cura:/);
  fireEvent.click(close);
  expect(screen.queryByRole('heading',{name:'Bruno Natale'})).toBeNull();expect(screen.getByText(/Prepara il regalo con cura:/)).toBe(giftMessage);
  expect(screen.getByRole('button',{name:'Apri lettera'}).getAttribute('aria-expanded')).toBe('false');
  fireEvent.click(screen.getByRole('button',{name:'Apri lettera'}));
  expect(screen.getByRole('heading',{name:'Bruno Natale'})).toBeTruthy();expect(screen.getByRole('button',{name:'Chiudi lettera'}).getAttribute('aria-expanded')).toBe('true');
  expect(screen.getByText(/Prepara il regalo con cura:/)).toBe(giftMessage);
  expect(fetcher.mock.calls.filter(c=>c[1].method==='POST')).toHaveLength(1);
  expect(fetcher).toHaveBeenCalledTimes(2);
});
it('keeps a closed letter closed after background refresh and opens it on a new visit',async()=>{
  const fetcher=vi.fn<(url:string,init?:RequestInit)=>Promise<Response>>(async()=>new Response(JSON.stringify(revealed)));vi.stubGlobal('fetch',fetcher);
  const view=render(<RecipientReveal/>);fireEvent.click(await screen.findByRole('button',{name:'Chiudi lettera'}));
  fireEvent(window,new Event('focus'));await waitFor(()=>expect(fetcher).toHaveBeenCalledTimes(2));
  expect(screen.queryByRole('heading',{name:'Bruno Natale'})).toBeNull();expect(screen.getByRole('button',{name:'Apri lettera'})).toBeTruthy();
  view.unmount();render(<RecipientReveal/>);await screen.findByRole('heading',{name:'Bruno Natale'});
  expect(fetcher.mock.calls.every(c=>!c[1]?.method)).toBe(true);
});
it('closes and reopens the letter with reduced motion and no mutation',async()=>{
  vi.stubGlobal('matchMedia',vi.fn().mockImplementation(()=>({matches:true,addEventListener:vi.fn(),removeEventListener:vi.fn()})));
  const fetcher=vi.fn().mockResolvedValue(new Response(JSON.stringify(revealed)));vi.stubGlobal('fetch',fetcher);render(<RecipientReveal/>);
  fireEvent.click(await screen.findByRole('button',{name:'Chiudi lettera'}));fireEvent.click(screen.getByRole('button',{name:'Apri lettera'}));
  expect(screen.getByRole('heading',{name:'Bruno Natale'})).toBeTruthy();expect(screen.queryByText('Mostra subito')).toBeNull();expect(fetcher).toHaveBeenCalledTimes(1);
});
it('reduced motion bypasses animation while keeping the same server mutation',async()=>{vi.stubGlobal('matchMedia',vi.fn().mockImplementation(()=>({matches:true,addEventListener:vi.fn(),removeEventListener:vi.fn()})));const fetcher=vi.fn().mockImplementation((_u:string,i:RequestInit)=>Promise.resolve(new Response(JSON.stringify(i?.method==='POST'?revealed:ready))));vi.stubGlobal('fetch',fetcher);render(<RecipientReveal/>);fireEvent.click(await screen.findByRole('button',{name:'Scopri il destinatario'}));await screen.findByRole('heading',{name:/Bruno Natale/});expect(screen.queryByText('Mostra subito')).toBeNull();expect(fetcher.mock.calls.filter(c=>c[1].method==='POST')).toHaveLength(1);});
it('cleans up subscriptions and in-flight fetch when unmounted',async()=>{const fetcher=vi.fn().mockImplementation(()=>new Promise(()=>{}));vi.stubGlobal('fetch',fetcher);const view=render(<RecipientReveal/>);await waitFor(()=>expect(fetcher).toHaveBeenCalled());const signal=fetcher.mock.calls[0][1].signal as AbortSignal;view.unmount();expect(signal.aborted).toBe(true);});
it('does not present a confirmed waiting state after an initial read failure',async()=>{vi.stubGlobal('fetch',vi.fn().mockResolvedValue(new Response(JSON.stringify({error:'Servizio non disponibile.'}),{status:503})));render(<RecipientReveal/>);await screen.findByText('Servizio non disponibile.');expect(screen.queryByText('Gli elfi stanno preparando il sorteggio… ancora un po’ di pazienza!')).toBeNull();});
it('late polling cannot overwrite a completed admin command',async()=>{
  let release:(response:Response)=>void=()=>{};
  const fetcher=vi.fn().mockImplementation((_url:string,init:RequestInit)=>init?.method==='POST'?Promise.resolve(new Response(JSON.stringify({...adminStatus,revision:1,generation:1,drawnAt:'2026-12-03T00:01:00Z',assignmentCount:30,distinctRecipientCount:30,enrollmentLocked:true}))):new Promise<Response>(resolve=>{release=resolve;}));
  vi.stubGlobal('fetch',fetcher);render(<SecretSantaAdmin initial={adminStatus}/>);await waitFor(()=>expect(fetcher).toHaveBeenCalled());
  fireEvent.click(screen.getByRole('button',{name:'Avvia sorteggio'}));fireEvent.click(screen.getByRole('button',{name:/^Conferma$/}));await screen.findByRole('button',{name:'Sblocca risultati'});
  await act(async()=>release(new Response(JSON.stringify(adminStatus))));expect(screen.queryByRole('button',{name:'Avvia sorteggio'})).toBeNull();expect(screen.getByRole('button',{name:'Sblocca risultati'})).toBeTruthy();
});
it('keeps unsaved schedule input across status refresh and displays the persisted schedule on a clean form',async()=>{
  const scheduledAt='2026-12-24T11:00:00Z';let calls=0;
  vi.stubGlobal('fetch',vi.fn().mockImplementation(()=>{calls++;return Promise.resolve(new Response(JSON.stringify({...adminStatus,scheduledAt})));}));render(<SecretSantaAdmin initial={adminStatus}/>);
  const input=screen.getByLabelText('Data e ora del sorteggio (ora del dispositivo)') as HTMLInputElement;
  await waitFor(()=>expect(input.value).not.toBe(''));fireEvent.change(input,{target:{value:'2026-12-25T18:30'}});fireEvent.click(screen.getByRole('button',{name:'Aggiorna stato'}));await waitFor(()=>expect(calls).toBe(2));expect(input.value).toBe('2026-12-25T18:30');
});
it('disables draw while the enclosing simulation is saving its configuration',()=>{render(<SecretSantaAdmin initial={adminStatus} disabled/>);expect((screen.getByRole('button',{name:'Avvia sorteggio'}) as HTMLButtonElement).disabled).toBe(true);});
it('admin requires an explicit confirmation before drawing',async()=>{const s={gameId:'00000000-0000-0000-0000-000000000111',revision:0,generation:0,scheduledAt:null,drawnAt:null,unlockedAt:null,closesAt:null,now:'2026-12-03T00:00:00Z',registrationOpen:false,enrollmentLocked:false,participantCount:30,assignmentCount:0,distinctRecipientCount:0,selfAssignmentCount:0,scheduleError:null};const fetcher=vi.fn().mockImplementation(()=>Promise.resolve(new Response(JSON.stringify(s))));vi.stubGlobal('fetch',fetcher);render(<SecretSantaAdmin initial={s}/>);fireEvent.click(screen.getByRole('button',{name:'Avvia sorteggio'}));expect(screen.getByRole('dialog')).toBeTruthy();expect(fetcher.mock.calls.filter(c=>c[1]?.method==='POST')).toHaveLength(0);fireEvent.click(screen.getByRole('button',{name:/^Conferma$/}));await waitFor(()=>expect(fetcher.mock.calls.filter(c=>c[1]?.method==='POST')).toHaveLength(1));});
