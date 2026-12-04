// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import RegistrationWelcome from '@/components/secret-santa/RegistrationWelcome';
import { parseEdition, type EditionStatus } from '@/lib/identity-contracts';

const now = Date.parse('2026-12-04T15:00:00Z');
const edition: EditionStatus = { editionId: 2026, active: true, registrationsOpen: true, closesAt: '2026-12-05T17:30:45Z' };
let current: EditionStatus;
beforeEach(() => {
  vi.useFakeTimers(); vi.setSystemTime(now); current = { ...edition };
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(current))));
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });
async function advance(ms: number) { await act(async () => { await vi.advanceTimersByTimeAsync(ms); }); }
function show(initial = edition, signedIn = false, isAdmin = false) { return render(<RegistrationWelcome initialEdition={initial} initialNow={now} signedIn={signedIn} isAdmin={isAdmin}/>); }

it('shows the saved Italian date and time and updates a multi-day countdown', async () => {
  show();
  expect(screen.getByText('5 dicembre 2026 alle 18:30').closest('time')?.dateTime).toBe(edition.closesAt);
  const timer = screen.getByRole('timer');
  expect(timer.textContent).toBe('01Giorni02Ore30Minuti45Secondi');
  expect(timer.getAttribute('aria-live')).toBe('off');
  await advance(1000);
  expect(timer.textContent).toBe('01Giorni02Ore30Minuti44Secondi');
  expect(screen.getByRole('link', { name: 'Iscriviti' }).getAttribute('href')).toBe('/login?mode=register');
  expect(screen.queryByRole('link', { name: 'Amministrazione 2026' })).toBeNull();
});
it('closes at the exact deadline, removes signup, and never shows negative numbers', async () => {
  current = { ...edition, closesAt: new Date(now + 1000).toISOString() };
  show(current);
  await advance(1000);
  expect(screen.getByText('Iscrizioni chiuse')).toBeTruthy();
  expect(screen.queryByRole('timer')).toBeNull();
  expect(screen.queryByRole('link', { name: 'Iscriviti' })).toBeNull();
  expect(screen.getByRole('link', { name: 'Accedi con la tua email' })).toBeTruthy();
});
it('uses polling for changed deadlines and early closure while keeping role-aware links', async () => {
  show(edition, true, true); await advance(1);
  expect(screen.getByRole('link', { name: 'Iscriviti' }).getAttribute('href')).toBe('/profilo');
  expect(screen.getByRole('link', { name: 'Amministrazione 2026' }).getAttribute('href')).toBe('/admin');
  current = { ...edition, closesAt: '2026-12-10T20:00:00Z' }; await advance(15000);
  expect(screen.getByText('10 dicembre 2026 alle 21:00')).toBeTruthy();
  current = { ...current, registrationsOpen: false }; await advance(15000);
  expect(screen.getByText('Iscrizioni chiuse')).toBeTruthy();
  expect(screen.queryByRole('timer')).toBeNull();
  expect(screen.queryByRole('link', { name: 'Iscriviti' })).toBeNull();
});
it('can show reopened registrations without reloading the page', async () => {
  current = { ...edition, registrationsOpen: false }; show(current); await advance(1);
  current = { ...edition }; await advance(15000);
  expect(screen.getByRole('timer')).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Iscriviti' })).toBeTruthy();
});
it('still expires locally when the public status request fails', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
  show({ ...edition, closesAt: new Date(now + 1000).toISOString() });
  await advance(1000);
  expect(screen.getByText('Iscrizioni chiuse')).toBeTruthy();
  expect(screen.queryByRole('link', { name: 'Iscriviti' })).toBeNull();
});
it('keeps SSR deterministic using the supplied clock and the Rome timezone', () => {
  const html = renderToString(<RegistrationWelcome initialEdition={edition} initialNow={now} signedIn={false} isAdmin={false}/>);
  expect(html).toContain('dateTime="2026-12-05T17:30:45Z"');
  expect(html).toContain('5 dicembre 2026');
  expect(html).toContain('18:30');
  expect(html).toContain('role="timer"');
  expect(html).not.toContain('Iscrizioni chiuse');
});
it.each([null, 'invalid', 42, true])('validates external deadline metadata: %s', closesAt => {
  if (closesAt === null) expect(parseEdition({ ...edition, closesAt }).closesAt).toBeNull();
  else expect(() => parseEdition({ ...edition, closesAt })).toThrow();
});
it('accepts a previous API response during rollout and drops private extra fields', () => {
  expect(parseEdition({ editionId: 2026, active: false, registrationsOpen: false })).toEqual({ editionId: 2026, active: false, registrationsOpen: false });
  expect(parseEdition({ ...edition, assignments: ['private'], locked: true })).toEqual(edition);
});
