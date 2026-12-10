// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import { currentAccount } from '@/lib/auth';
import { FANTA_PREVIEW_ACCOUNT_ID, myFantaPreview } from '@/lib/fanta-preview';
import { ApiError } from '@/lib/api';
import type { Account } from '@/lib/identity-contracts';
import RulesPage from '@/app/profilo/regole/page';
import { fantaFixture, fantaId } from './fanta-fixture';

vi.mock('@/lib/auth', () => ({ currentAccount: vi.fn() }));
vi.mock('@/lib/fanta-preview', async importOriginal => ({
  ...await importOriginal<typeof import('@/lib/fanta-preview')>(), myFantaPreview: vi.fn(),
}));
vi.mock('next/navigation', () => ({ redirect: (url: string) => { throw new Error(`redirect:${url}`); } }));
vi.mock('@/components/MainNavbar/MainNavbar', () => ({ default: () => <nav>Menu</nav> }));

const admin: Account = { userId: FANTA_PREVIEW_ACCOUNT_ID, email: 'admin@example.test', profile: { firstName: 'Luca', lastName: 'Garofalo', avatarId: 'elf' }, isAdmin: true, participating: true };
beforeEach(() => {
  vi.mocked(currentAccount).mockResolvedValue(admin);
  vi.mocked(myFantaPreview).mockResolvedValue({ sim: fantaFixture(), ownerId: fantaId(1) });
});
afterEach(cleanup);

it.each([
  { account: null, target: '/login' },
  { account: { ...admin, isAdmin: false }, target: '/profilo' },
  { account: { ...admin, userId: fantaId(1) }, target: '/profilo' },
])('redirects an unauthorized account before reading rules: $target', async ({ account, target }) => {
  vi.mocked(currentAccount).mockResolvedValue(account);
  await expect(RulesPage()).rejects.toThrow(`redirect:${target}`);
  expect(myFantaPreview).not.toHaveBeenCalled();
});

it('shows current configured categories and awards, including negative points', async () => {
  const sim = fantaFixture();
  sim.categories = [{ id: fantaId(70), label: 'Categoria aggiornata', points: -7 }];
  sim.awards[0] = { code: 'best_wrapping', label: 'Premio aggiornato', points: 12 };
  vi.mocked(myFantaPreview).mockResolvedValue({ sim, ownerId: fantaId(1) });
  render(await RulesPage());
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('RegoleFanta Claus');
  expect(within(screen.getByRole('row', { name: /Categoria aggiornata/ })).getByRole('cell').textContent).toBe('-7punti');
  expect(screen.getByText('Premio aggiornato').parentElement?.textContent).toContain('+12punti');
  expect(screen.getByRole('link', { name: 'Torna al profilo' }).getAttribute('href')).toBe('/profilo');
  expect(screen.getByRole('heading', { name: /Nomina il capitano/ }).textContent).toContain('×1,5');
  expect(screen.getByRole('img', { name: /Sette colleghi preparano insieme/ })).not.toBeNull();
  expect(screen.getByText('+8 punti').tagName).toBe('STRONG');
  expect(screen.getByText(/il malus viene sottratto al bonus/)).not.toBeNull();
  expect(screen.getByText(/tutti i partecipanti a pari merito/)).not.toBeNull();
  expect(document.body.textContent).not.toContain('admin@example.test');
  expect(document.body.textContent).not.toContain('Persona 1');
});

it('returns to the profile when the personal preview is unavailable', async () => {
  vi.mocked(myFantaPreview).mockRejectedValue(new ApiError(404, 'Simulazione non disponibile.'));
  await expect(RulesPage()).rejects.toThrow('redirect:/profilo');
});
