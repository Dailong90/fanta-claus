// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
// Rendering/querying all 50 MUI choices in jsdom is slower than a browser, especially on shared Windows hosts.
vi.setConfig({ testTimeout: 15_000 });
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
vi.mock('next/navigation',()=>({useRouter:()=>({replace:vi.fn(),refresh:vi.fn()}),usePathname:()=>'/profilo'}));
vi.mock('@/lib/useAuth',()=>({useAuth:()=>({player:null,loading:false})}));
import ProfileEditor from '@/app/profilo/ProfileEditor';
import type { Account } from '@/lib/identity-contracts';
const account:Account={userId:'a',email:'a@example.test',profile:{firstName:'A',lastName:'Fixture',avatarId:'009'},isAdmin:false,participating:false};
const edition={editionId:2026 as const,active:false,registrationsOpen:false};
const response=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status});
afterEach(cleanup);
it('opens current avatar selected, disables occupied choices and cancels without writing',async()=>{
  const fetcher=vi.fn().mockImplementation(()=>Promise.resolve(response(['001','009'])));vi.stubGlobal('fetch',fetcher);
  render(<ProfileEditor initialAccount={account} edition={edition}/>);
  expect(screen.getByAltText('Avatar attuale').getAttribute('src')).toContain('009-santa-claus.png');expect(fetcher).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button',{name:'Cambia avatar'}));
  expect((await screen.findByRole('radio',{name:'Avatar 009'}) as HTMLInputElement).checked).toBe(true);
  expect((screen.getByRole('radio',{name:'Avatar 002, occupato'}) as HTMLInputElement).disabled).toBe(true);
  expect(screen.getAllByRole('radio')).toHaveLength(50);expect(screen.queryByRole('textbox')).toBeNull();
  fireEvent.click(screen.getByRole('radio',{name:'Avatar 001'}));fireEvent.click(screen.getByRole('button',{name:'Annulla'}));
  expect(fetcher.mock.calls.every(([,init])=>!init.method)).toBe(true);
});
it('updates the visible profile only after confirmed persistence',async()=>{
  let finish:(value:Response)=>void=()=>undefined;const pending=new Promise<Response>(resolve=>{finish=resolve;});
  const fetcher=vi.fn().mockImplementation((url:string)=>url.endsWith('/avatars')?Promise.resolve(response(['001','009'])):pending);vi.stubGlobal('fetch',fetcher);
  render(<ProfileEditor initialAccount={account} edition={edition}/>);fireEvent.click(screen.getByRole('button',{name:'Cambia avatar'}));
  fireEvent.click(await screen.findByRole('radio',{name:'Avatar 001'}));fireEvent.click(screen.getByRole('button',{name:'Salva avatar'}));
  expect(screen.getByAltText('Avatar attuale').getAttribute('src')).toContain('009-santa-claus.png');
  expect((screen.getByRole('button',{name:'Salvataggio…'}) as HTMLButtonElement).disabled).toBe(true);
  await act(async()=>finish(response({...account,profile:{...account.profile,avatarId:'001'}})));
  await screen.findByText('Profilo salvato.');expect(screen.getByAltText('Avatar attuale').getAttribute('src')).toContain('001-grandmother.png');
  expect(JSON.parse(fetcher.mock.calls.find(([,init])=>init.method==='PATCH')![1].body)).toEqual({avatarId:'001'});
});
it('retains the saved avatar on conflict and refreshes choices without silently switching',async()=>{
  let loads=0;const fetcher=vi.fn().mockImplementation((url:string)=>Promise.resolve(url.endsWith('/avatars')?response(++loads===1?['001','009']:['009']):response({error:'Avatar occupato. Scegline un altro.'},409)));vi.stubGlobal('fetch',fetcher);
  render(<ProfileEditor initialAccount={account} edition={edition}/>);fireEvent.click(screen.getByRole('button',{name:'Cambia avatar'}));
  fireEvent.click(await screen.findByRole('radio',{name:'Avatar 001'}));fireEvent.click(screen.getByRole('button',{name:'Salva avatar'}));
  await screen.findByText('Avatar occupato. Scegline un altro.');
  const occupied=await screen.findByRole('radio',{name:'Avatar 001, occupato'});expect((occupied as HTMLInputElement).disabled).toBe(true);
  expect((screen.getByRole('button',{name:'Salva avatar'}) as HTMLButtonElement).disabled).toBe(true);
  expect(screen.getByAltText('Avatar attuale').getAttribute('src')).toContain('009-santa-claus.png');expect(screen.queryByText('Profilo salvato.')).toBeNull();
});
it('allows optional automatic allocation and explicit selection during registration',async()=>{
  const fetcher=vi.fn().mockImplementation((url:string)=>Promise.resolve(response(url.endsWith('/avatars')?['001','009']:account)));vi.stubGlobal('fetch',fetcher);
  render(<ProfileEditor initialAccount={{...account,profile:null}} edition={edition}/>);
  expect((await screen.findByRole('radio',{name:'Automatico'}) as HTMLInputElement).checked).toBe(true);
  fireEvent.change(screen.getByRole('textbox',{name:/^Nome/}),{target:{value:'A'}});fireEvent.change(screen.getByRole('textbox',{name:/^Cognome/}),{target:{value:'Fixture'}});
  fireEvent.click(screen.getByRole('radio',{name:'Avatar 009'}));fireEvent.click(screen.getByRole('button',{name:'Salva profilo'}));
  await screen.findByText('Profilo salvato.');expect(JSON.parse(fetcher.mock.calls.find(([,init])=>init.method==='POST')![1].body).avatarId).toBe('009');
});
it('blocks exhausted allocation, distinguishes load failure, and supports retry',async()=>{
  const fetcher=vi.fn().mockImplementation(()=>Promise.resolve(response([],200)));vi.stubGlobal('fetch',fetcher);
  render(<ProfileEditor initialAccount={{...account,profile:null}} edition={edition}/>);
  await screen.findByText('Tutti gli avatar sono occupati.');expect((screen.getByRole('button',{name:'Salva profilo'}) as HTMLButtonElement).disabled).toBe(true);
  fetcher.mockImplementation(()=>Promise.resolve(response({error:'Disponibilità non disponibile.'},503)));fireEvent.click(screen.getByRole('button',{name:'Aggiorna'}));
  await screen.findByText('Disponibilità non disponibile.');expect(screen.queryByText('Tutti gli avatar sono occupati.')).toBeNull();
  fetcher.mockImplementation(()=>Promise.resolve(response(['001'])));fireEvent.click(screen.getByRole('button',{name:'Riprova'}));
  await waitFor(()=>expect((screen.getByRole('button',{name:'Salva profilo'}) as HTMLButtonElement).disabled).toBe(false));
});
