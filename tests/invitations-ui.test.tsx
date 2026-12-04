// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
const navigation = vi.hoisted(() => ({ replace: vi.fn(), refresh: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => navigation }));
vi.mock('@/components/secret-santa/RecipientReveal', () => ({ default: ({ endpoint }: { endpoint: string }) => <div data-testid="personal-reveal">{endpoint}</div> }));
import GameHome from '@/app/partite/[id]/GameHome';
import InvitationJoin from '@/app/invito/[token]/InvitationJoin';
import SecretSantaWelcome from '@/components/secret-santa/SecretSantaWelcome';
const id = '70000000-0000-0000-0000-000000000001';
beforeEach(() => { vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {}))); });
afterEach(() => { cleanup(); vi.clearAllMocks(); vi.unstubAllGlobals(); });
it('shows only waiting and profile access before the draw', () => {
  render(<GameHome initial={{ id, name: 'Colleagues', phase: 'waiting_draw', revealed: false }}/>);
  expect(screen.getByRole('status').textContent).toContain('In attesa dell’estrazione');
  expect(screen.getByRole('link', { name: 'Vai al profilo' }).getAttribute('href')).toBe(`/profilo#simulazione-${id}`);
  expect(screen.queryByTestId('personal-reveal')).toBeNull();
});
it('distinguishes draw and unlock while keeping the letter exclusively in the profile', () => {
  const view = render(<GameHome initial={{ id, name: 'Colleagues', phase: 'waiting_unlock', revealed: false }}/>);
  expect(screen.getByRole('status').textContent).toContain('In attesa dello sblocco'); expect(screen.queryByTestId('personal-reveal')).toBeNull();
  view.unmount(); render(<GameHome initial={{ id, name: 'Colleagues', phase: 'ready', revealed: false }}/>);
  expect(screen.queryByTestId('personal-reveal')).toBeNull();
  expect(screen.getByRole('link', { name: 'Scopri nel profilo' }).getAttribute('href')).toBe(`/profilo#simulazione-${id}`);
});
it('shows preparation after persisted reveal without a recipient or automatic reveal request', async () => {
  const fetcher = vi.fn(async (_url: string) => new Response(JSON.stringify({ id, name: 'Colleagues', phase: 'ready', revealed: true })));
  vi.stubGlobal('fetch', fetcher);
  render(<GameHome initial={{ id, name: 'Colleagues', phase: 'ready', revealed: true }}/>);
  expect(screen.getByRole('status').textContent).toBe('Prepara il regalo con cura. A breve partirà il Fanta Claus.');
  await waitFor(() => expect(fetcher).toHaveBeenCalled());
  expect(fetcher.mock.calls.every(([url]) => url === `/api/partite/${id}`)).toBe(true);
  expect(screen.queryByTestId('personal-reveal')).toBeNull();
});
it('welcomes a new participant with signup and no participant roster', () => {
  render(<SecretSantaWelcome><InvitationJoin token={'a'.repeat(64)} resume={false}/></SecretSantaWelcome>);
  expect(screen.getByRole('heading', { name: 'Benvenuto al Secret Santa' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Iscriviti' })).toBeTruthy();
  expect(screen.queryByRole('list')).toBeNull();
});
it('refreshes game state when returning to the window', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ id, name: 'Colleagues', phase: 'waiting_unlock', revealed: false }), { headers: { 'content-type': 'application/json' } })));
  render(<GameHome initial={{ id, name: 'Colleagues', phase: 'waiting_draw', revealed: false }}/>);
  fireEvent(window, new Event('focus'));
  await waitFor(() => expect(screen.getByRole('status').textContent).toContain('In attesa dello sblocco'));
});
it('updates the welcome-back message when returning from the revealed profile', async () => {
  let revealed = false;
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ id, name: 'Colleagues', phase: 'ready', revealed }))));
  render(<GameHome initial={{ id, name: 'Colleagues', phase: 'ready', revealed: false }}/>);
  await waitFor(() => expect(fetch).toHaveBeenCalled());
  revealed = true; fireEvent(window, new Event('focus'));
  await screen.findByText('Prepara il regalo con cura. A breve partirà il Fanta Claus.');
});
it('requests signup explicitly and only accepts a validated local destination', async () => {
  const fetcher = vi.fn(async () => new Response(JSON.stringify({ next: '/login?mode=register' }), { headers: { 'content-type': 'application/json' } }));
  vi.stubGlobal('fetch', fetcher);
  render(<InvitationJoin token={'a'.repeat(64)} resume={false}/>);
  await waitFor(() => expect((screen.getByRole('button', { name: 'Iscriviti' }) as HTMLButtonElement).disabled).toBe(false));
  expect(fetcher).not.toHaveBeenCalled(); fireEvent.click(screen.getByRole('button', { name: 'Iscriviti' }));
  await waitFor(() => expect(navigation.replace).toHaveBeenCalledWith('/login?mode=register'));
});
it('resumes confirmed signup and exposes a retry on persistence failure', async () => {
  const fetcher = vi.fn(async () => new Response(JSON.stringify({ error: 'Iscrizioni chiuse.' }), { status: 409, headers: { 'content-type': 'application/json' } }));
  vi.stubGlobal('fetch', fetcher);
  render(<InvitationJoin token={'a'.repeat(64)} resume/>);
  await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('Iscrizioni chiuse.'));
  expect(fetcher).toHaveBeenCalledTimes(1); expect(navigation.replace).not.toHaveBeenCalled();
  expect((screen.getByRole('button', { name: 'Iscriviti' }) as HTMLButtonElement).disabled).toBe(false);
});
it('refuses an external redirect in a malformed signup response', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ next: 'https://evil.test' }), { headers: { 'content-type': 'application/json' } })));
  render(<InvitationJoin token={'a'.repeat(64)} resume={false}/>);
  await waitFor(() => expect((screen.getByRole('button', { name: 'Iscriviti' }) as HTMLButtonElement).disabled).toBe(false)); fireEvent.click(screen.getByRole('button', { name: 'Iscriviti' }));
  await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('Iscrizione non riuscita.'));
  expect(navigation.replace).not.toHaveBeenCalled();
});
