// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
const navigation = vi.hoisted(() => ({ replace: vi.fn(), refresh: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => navigation }));
import UserDirectory from '@/app/admin/utenti/UserDirectory';
import type { UserDirectory as Directory } from '@/lib/admin-user-contracts';
const id = '81000000-0000-0000-0000-000000000001', other = '81000000-0000-0000-0000-000000000002', game = '81000000-0000-0000-0000-000000000003';
const fixture = (): Directory => ({ total: 1, page: 1, pageSize: 25,
  users: [{ id: other, email: 'anna@example.test', emailConfirmed: true, profile: { firstName: 'Anna', lastName: 'Neve', avatarId: '001' }, isAdmin: false, createdAt: null, lastSignInAt: null, deletionBlock: null, gameIds: [], officialLetterOpened: null }],
  games: [{ id: game, name: 'Ufficiale 2026', kind: 'official', locked: false }] });
beforeEach(() => { vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(fixture())))); });
afterEach(() => { cleanup(); vi.clearAllMocks(); vi.unstubAllGlobals(); });
it('shows identity, status and actions without requesting or displaying a recipient', () => {
  render(<UserDirectory initial={fixture()} currentUserId={id}/>);
  expect(screen.getByText('anna@example.test')).toBeTruthy(); expect(screen.getByText('Email confermata')).toBeTruthy(); expect(screen.getByText('Profilo completo')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Password di Anna Neve' })).toBeTruthy(); expect(fetch).not.toHaveBeenCalled(); expect(document.body.textContent).not.toMatch(/destinatario|pescato/);
});
it('formats last access in the same Rome timezone on server and browser', () => {
  const data = fixture(); data.users[0].lastSignInAt = '2026-12-01T10:00:00Z';
  render(<UserDirectory initial={data} currentUserId={id}/>);
  expect(screen.getByText('Ultimo accesso: 01/12/26, 11:00')).toBeTruthy();
});
it('requires exact email confirmation before deletion and waits for persistence', async () => {
  let resolve!: (response: Response) => void;
  const fetcher = vi.fn().mockImplementationOnce(() => new Promise<Response>(r => { resolve = r; })).mockImplementation(async () => new Response(JSON.stringify({ ...fixture(), users: [], total: 0 })));
  vi.stubGlobal('fetch', fetcher); render(<UserDirectory initial={fixture()} currentUserId={id}/>);
  fireEvent.click(screen.getByRole('button', { name: 'Elimina Anna Neve' })); const dialog = screen.getByRole('dialog');
  const submit = within(dialog).getByRole('button', { name: 'Elimina utente' }) as HTMLButtonElement;
  expect(submit.disabled).toBe(true); fireEvent.change(within(dialog).getByLabelText(/Riscrivi/), { target: { value: 'anna@example.test' } });
  fireEvent.click(submit); expect(screen.queryByText('Utente eliminato.')).toBeNull();
  resolve(new Response(JSON.stringify({ ok: true }))); await screen.findByText('Utente eliminato.');
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull()); expect(fetcher.mock.calls[0][1].method).toBe('DELETE');
});
it('keeps the editor and error on failure, without a false success', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ error: 'Le partite già sorteggiate sono bloccate.' }), { status: 409 })));
  render(<UserDirectory initial={fixture()} currentUserId={id}/>); fireEvent.click(screen.getByRole('button', { name: 'Partite di Anna Neve' }));
  fireEvent.click(screen.getByRole('checkbox', { name: 'Ufficiale 2026' })); fireEvent.click(screen.getByRole('button', { name: 'Salva' }));
  await screen.findByText('Le partite già sorteggiate sono bloccate.'); expect(screen.getByRole('dialog')).toBeTruthy(); expect(screen.queryByText('Partecipazioni aggiornate.')).toBeNull();
});
it('keeps drawn checkboxes fixed while allowing another game to change', () => {
  const data = fixture(); data.games.push({ id: other, name: 'Simulazione estratta', kind: 'simulation', locked: true }); data.users[0].gameIds = [other]; data.users[0].deletionBlock = 'drawn';
  render(<UserDirectory initial={data} currentUserId={id}/>);
  expect((screen.getByRole('button', { name: 'Elimina Anna Neve' }) as HTMLButtonElement).disabled).toBe(true);
  fireEvent.click(screen.getByRole('button', { name: 'Partite di Anna Neve' }));
  const locked = screen.getByRole('checkbox', { name: 'Simulazione estratta' }) as HTMLInputElement;
  expect(locked.checked).toBe(true); expect(locked.disabled).toBe(true); expect((screen.getByRole('checkbox', { name: 'Ufficiale 2026' }) as HTMLInputElement).disabled).toBe(false);
});
it('checks password confirmation before submitting and clears secrets on cancel', async () => {
  render(<UserDirectory initial={fixture()} currentUserId={id}/>); fireEvent.click(screen.getByRole('button', { name: 'Password di Anna Neve' }));
  fireEvent.change(screen.getByLabelText(/^Nuova password/), { target: { value: 'fixture-only-123' } }); fireEvent.change(screen.getByLabelText(/^Conferma password/), { target: { value: 'different' } });
  fireEvent.click(screen.getByRole('button', { name: 'Salva' })); await screen.findByText('Le password non coincidono.'); expect(fetch).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Annulla' })); await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  fireEvent.click(screen.getByRole('button', { name: 'Password di Anna Neve' })); expect((screen.getByLabelText(/^Nuova password/) as HTMLInputElement).value).toBe('');
});
it('submits search and page to the server', async () => {
  const fetcher = vi.fn(async (url: string) => { expect(url).toContain('/api/admin/users'); return new Response(JSON.stringify({ ...fixture(), users: [], total: 0 })); }); vi.stubGlobal('fetch', fetcher);
  render(<UserDirectory initial={fixture()} currentUserId={id}/>); fireEvent.change(screen.getByLabelText('Cerca per nome o email'), { target: { value: 'nonexistent' } });
  fireEvent.click(screen.getByRole('button', { name: 'Cerca' })); await screen.findByText('Nessun utente trovato.'); expect(fetcher.mock.calls[0][0]).toContain('search=nonexistent&page=1');
});
it('returns to login after the administrator changes their own password', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ ok: true }))));
  render(<UserDirectory initial={fixture()} currentUserId={other}/>); fireEvent.click(screen.getByRole('button', { name: 'Password di Anna Neve' }));
  fireEvent.change(screen.getByLabelText(/^Nuova password/), { target: { value: 'fixture-only-123' } }); fireEvent.change(screen.getByLabelText(/^Conferma password/), { target: { value: 'fixture-only-123' } });
  fireEvent.click(screen.getByRole('button', { name: 'Salva' })); await waitFor(() => expect(navigation.replace).toHaveBeenCalledWith('/login'));
});
