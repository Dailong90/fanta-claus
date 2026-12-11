// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }), usePathname: () => '/profilo' }));
vi.mock('@/lib/useAuth',()=>({useAuth:()=>({player:null,loading:false})}));
import ProfileEditor from '@/app/profilo/ProfileEditor';
import type { Account, EditionStatus } from '@/lib/identity-contracts';

const id = '70000000-0000-0000-0000-000000000001';
const endpoint = `/api/profile/simulations/${id}/secret-santa`;
const account: Account = { userId: 'fixture', email: 'fixture@example.test', profile: { firstName: 'Anna', lastName: 'Fixture', avatarId: '001' }, isAdmin: false, participating: false };
const edition: EditionStatus = { editionId: 2026, active: false, registrationsOpen: false };
const games = [{ id, name: 'Colleagues', shared: true, createdAt: '2026-12-04T00:00:00Z' }];
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
it('reveals from the shared game profile and keeps the existing letter animation', async () => {
  const fetcher = vi.fn(async (_url: string, init?: RequestInit) => new Response(JSON.stringify({
    phase: init?.method === 'POST' ? 'revealed' : 'ready', scheduledAt: null,
    recipient: init?.method === 'POST' ? { firstName: 'Bruno', lastName: 'Natale', avatarId: '002' } : null,
  })));
  vi.stubGlobal('fetch', fetcher);
  render(<ProfileEditor initialAccount={account} edition={edition} initialSimulations={games} trialMode/>);
  expect(document.getElementById(`simulazione-${id}`)).toBeTruthy();
  fireEvent.click(await screen.findByRole('button', { name: 'Scopri il destinatario' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Mostra subito' }));
  expect(await screen.findByRole('heading', { name: 'Bruno Natale' })).toBeTruthy();
  expect(screen.getByText('Devi fare il regalo a…')).toBeTruthy();
  expect(screen.queryByText('Il tuo destinatario')).toBeNull();
  expect(fetcher.mock.calls.every(([url]) => url === endpoint)).toBe(true);
  expect(fetcher.mock.calls.filter(([,init]) => init?.method === 'POST')).toHaveLength(1);
  expect(screen.getByRole('link', { name: 'Apri partita' }).getAttribute('href')).toBe(`/partite/${id}`);
});
it.each([false,true])('starts closed on every profile entry and reopens without another POST (official: %s)', async (official) => {
  const fetcher = vi.fn<(url:string,init?:RequestInit)=>Promise<Response>>(async () => new Response(JSON.stringify({ phase: 'revealed', scheduledAt: null, recipient: { firstName: 'Bruno', lastName: 'Natale', avatarId: '002' } })));
  vi.stubGlobal('fetch', fetcher);
  const props={initialAccount:{...account,participating:official},edition,initialSimulations:official?[]:games,trialMode:!official};
  const view=render(<ProfileEditor {...props}/>);
  fireEvent.click(await screen.findByRole('button',{name:'Apri lettera'}));
  await screen.findByRole('heading', { name: 'Bruno Natale' });
  await waitFor(() => expect(fetcher).toHaveBeenCalledTimes(1));
  expect(screen.queryByRole('button', { name: 'Scopri il destinatario' })).toBeNull();
  view.unmount();
  render(<ProfileEditor {...props}/>);
  await screen.findByRole('button',{name:'Apri lettera'});
  expect(screen.queryByRole('heading',{name:'Bruno Natale'})).toBeNull();
  expect(document.querySelector('[data-letter-state="closed"]')).not.toBeNull();
  expect(fetcher.mock.calls.every(([,init])=>!init?.method||init.method==='GET')).toBe(true);
});
it.each([false, true])('shows shared game navigation and gates management links by admin role (%s)', async (isAdmin) => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ phase: 'waiting', scheduledAt: null, recipient: null }))));
  render(<ProfileEditor initialAccount={{ ...account, isAdmin }} edition={edition} initialSimulations={games} trialMode/>);
  await screen.findByText('Gli elfi stanno preparando il sorteggio… ancora un po’ di pazienza!');
  expect(screen.getByRole('link', { name: 'Apri partita' }).getAttribute('href')).toBe(`/partite/${id}`);
  expect(screen.queryByRole('link', { name: 'Gestisci simulazione' }) !== null).toBe(isAdmin);
  expect(screen.queryByRole('link', { name: 'Amministrazione 2026' }) !== null).toBe(isAdmin);
});
it('uses the avatar as the edit control and omits edition and game metadata', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ phase: 'waiting', scheduledAt: null, recipient: null }))));
  render(<ProfileEditor initialAccount={account} edition={edition} initialSimulations={games}/>);
  await screen.findByText('Gli elfi stanno preparando il sorteggio… ancora un po’ di pazienza!');
  const edit = screen.getByRole('button', { name: 'Cambia avatar' });
  expect(edit.contains(screen.getByAltText('Avatar attuale'))).toBe(true);
  expect(edit.getAttribute('aria-haspopup')).toBe('dialog');
  expect(edit.textContent).toBe('');
  expect(screen.queryByText('Edizione 2026')).toBeNull();
  expect(screen.queryByText('Iscrizioni chiuse')).toBeNull();
  expect(screen.queryByText(games[0].name)).toBeNull();
});
it('keeps enrollment available when open without restoring the edition information', async () => {
  render(<ProfileEditor initialAccount={account} edition={{...edition, registrationsOpen: true}}/>);
  await waitFor(() => expect((screen.getByRole('button', { name: 'Iscriviti al 2026' }) as HTMLButtonElement).disabled).toBe(false));
  expect(screen.queryByText('Edizione 2026')).toBeNull();
  expect(screen.queryByText('Iscrizioni aperte')).toBeNull();
});
it('shows the official delivery countdown to a participant without a team hero', async () => {
  const delivery={gameId:id,revision:1,deadline:'2026-12-24T15:00:00Z',now:'2026-12-11T12:00:00Z',frozen:false};
  const fetcher=vi.fn(async (url:string)=>new Response(JSON.stringify(url.endsWith('/delivery')?delivery:{phase:'revealed',scheduledAt:null,recipient:{firstName:'Bruno',lastName:'Natale',avatarId:'002'}})));
  vi.stubGlobal('fetch',fetcher);
  render(<ProfileEditor initialAccount={{...account,participating:true}} edition={edition} deliveryPreview={{official:delivery,simulations:[]}}/>);
  await screen.findByRole('button',{name:'Apri lettera'});
  expect(screen.getByRole('heading',{name:'Regalo sotto l’albero entro'})).toBeTruthy();
  expect(document.querySelector('[data-profile-team-header]')).toBeNull();
  expect(screen.queryByRole('link',{name:'Crea squadra'})).toBeNull();
  expect(screen.queryByRole('link',{name:'Amministrazione 2026'})).toBeNull();
  expect(screen.getByAltText('Avatar attuale').closest('header')).not.toBeNull();
  await waitFor(()=>expect(fetcher.mock.calls.some(([url])=>url==='/api/profile/secret-santa/delivery')).toBe(true));
});
