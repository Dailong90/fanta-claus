// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn(), replace: vi.fn() }) }));
import UserDirectory from '@/app/admin/utenti/UserDirectory';
import type { UserDirectory as Directory } from '@/lib/admin-user-contracts';
const id = '82000000-0000-0000-0000-000000000001', other = '82000000-0000-0000-0000-000000000002';
const fixture = (): Directory => ({ total: 1, page: 1, pageSize: 25, games: [], users: [{ id: other, email: 'anna@example.test', emailConfirmed: true, profile: null, isAdmin: false, createdAt: null, lastSignInAt: null, deletionBlock: null, gameIds: [], officialLetterOpened: null }] });
const response = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status });
beforeEach(() => vi.stubGlobal('fetch', vi.fn(async () => response(['004', '005']))));
afterEach(() => { cleanup(); vi.clearAllMocks(); vi.unstubAllGlobals(); });
const open = () => fireEvent.click(screen.getByRole('button', { name: 'Completa profilo di anna@example.test' }));
async function fill() {
  await waitFor(() => expect((screen.getByRole('radio', { name: 'Avatar 004' }) as HTMLInputElement).disabled).toBe(false));
  fireEvent.change(screen.getByLabelText(/^Nome/), { target: { value: 'Anna' } });
  fireEvent.change(screen.getByLabelText(/^Cognome/), { target: { value: 'Neve' } });
  fireEvent.click(screen.getByRole('radio', { name: 'Avatar 004' }));
}
it('offers completion only for missing profiles and disables it before email confirmation', () => {
  const data = fixture(); data.users[0].emailConfirmed = false;
  data.users.push({ ...data.users[0], id, email: 'complete@example.test', profile: { firstName: 'Completo', lastName: 'Fixture', avatarId: '001' } });
  render(<UserDirectory initial={data} currentUserId={id}/>);
  expect((screen.getByRole('button', { name: 'Completa profilo di anna@example.test' }) as HTMLButtonElement).disabled).toBe(true);
  expect(screen.queryByRole('button', { name: 'Completa profilo di complete@example.test' })).toBeNull();
});
it('waits for persistence, then reloads the account without enrolling it or changing its identity', async () => {
  let resolve!: (value: Response) => void; const updated = fixture(); updated.users[0].profile = { firstName: 'Anna', lastName: 'Neve', avatarId: '004' };
  const fetcher = vi.fn().mockResolvedValueOnce(response(['004', '005']))
    .mockImplementationOnce(() => new Promise<Response>(r => { resolve = r; }))
    .mockResolvedValueOnce(response(updated)); vi.stubGlobal('fetch', fetcher);
  render(<UserDirectory initial={fixture()} currentUserId={id}/>); open(); await fill();
  fireEvent.click(screen.getByRole('button', { name: 'Salva profilo' }));
  expect(screen.queryByText('Profilo salvato.')).toBeNull();
  expect((screen.getByRole('button', { name: 'Annulla' }) as HTMLButtonElement).disabled).toBe(true);
  resolve(response({ ok: true })); await screen.findByText('Profilo salvato.'); await screen.findByText('Profilo completo');
  expect(fetcher.mock.calls[1][0]).toBe(`/api/admin/users/${other}/profile`);
  expect(JSON.parse(fetcher.mock.calls[1][1].body)).toEqual({ firstName: 'Anna', lastName: 'Neve', avatarId: '004' });
  expect(fetcher.mock.calls.map(call => call[0])).toHaveLength(3);
  expect(screen.getByText('Nessuna partita')).toBeTruthy();
}, 15000);
it('keeps entered names after an avatar conflict and refreshes occupied choices', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(response(['004', '005']))
    .mockResolvedValueOnce(response({ error: 'Avatar occupato. Scegline un altro.' }, 409))
    .mockResolvedValueOnce(response(['005'])));
  render(<UserDirectory initial={fixture()} currentUserId={id}/>); open(); await fill(); fireEvent.click(screen.getByRole('button', { name: 'Salva profilo' }));
  await screen.findByText('Avatar occupato. Scegline un altro.');
  await waitFor(() => expect((screen.getByRole('radio', { name: 'Avatar 004, occupato' }) as HTMLInputElement).disabled).toBe(true));
  expect((screen.getByLabelText(/^Nome/) as HTMLInputElement).value).toBe('Anna');
  expect((screen.getByRole('button', { name: 'Salva profilo' }) as HTMLButtonElement).disabled).toBe(true);
  expect(screen.queryByText('Profilo salvato.')).toBeNull();
}, 15000);
it('shows a loading error and allows an explicit retry', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValueOnce(new Error('Caricamento non riuscito.')).mockResolvedValueOnce(response(['004'])));
  render(<UserDirectory initial={fixture()} currentUserId={id}/>); open(); await screen.findByText('Caricamento non riuscito.');
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Aggiorna' }));
  await waitFor(() => expect((screen.getByRole('radio', { name: 'Avatar 004' }) as HTMLInputElement).disabled).toBe(false));
});
it('uses distinct accessible icons for opened/unopened official letters, with no recipient', () => {
  const data = fixture(); data.users[0].officialLetterOpened = true;
  data.users.push({ ...data.users[0], id, email: 'other@example.test', officialLetterOpened: false });
  render(<UserDirectory initial={data} currentUserId={id}/>);
  expect(screen.getByRole('img', { name: 'Lettera aperta' })).toBeTruthy(); expect(screen.getByRole('img', { name: 'Lettera non ancora aperta' })).toBeTruthy();
  expect(document.body.textContent).not.toMatch(/destinatario|recipient/); expect(fetch).not.toHaveBeenCalled();
});
it('does not imply an unread letter for an account outside the official draw', () => {
  render(<UserDirectory initial={fixture()} currentUserId={id}/>);
  expect(screen.queryByRole('img', { name: /Lettera/ })).toBeNull();
});
