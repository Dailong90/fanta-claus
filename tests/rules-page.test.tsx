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

it('shows the approved 2026 rulebook and the current voting awards', async () => {
  const sim = fantaFixture();
  sim.categories = [{ id: fantaId(70), label: 'Categoria aggiornata', points: -7 }];
  sim.awards[0] = { code: 'best_wrapping', label: 'Premio aggiornato', points: 12 };
  vi.mocked(myFantaPreview).mockResolvedValue({ sim, ownerId: fantaId(1) });
  render(await RulesPage());
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('RegoleFanta Claus');
  const categories = screen.getByRole('table', { name: 'Categorie dei regali e relativi punti' });
  const penalties = screen.getByRole('table', { name: 'Malus classici e relativi punti' });
  expect(within(categories).getAllByRole('row')).toHaveLength(13);
  expect(within(penalties).getAllByRole('row')).toHaveLength(9);
  expect(within(screen.getByRole('row', { name: /Vietato ai minori/ })).getByRole('cell').textContent).toBe('+15punti');
  expect(within(screen.getByRole('row', { name: /È il pensiero che conta/ })).getByRole('cell').textContent).toBe('+5punti');
  expect(within(screen.getByRole('row', { name: /Quanto mi costi!/ })).getByRole('cell').textContent).toBe('-5punti');
  expect(screen.queryByText('Categoria aggiornata')).toBeNull();
  expect(screen.getByText('Premio aggiornato').parentElement?.textContent).toContain('+12punti');
  expect(screen.getByRole('link', { name: 'Torna al profilo' }).getAttribute('href')).toBe('/profilo');
  expect(screen.getByRole('heading', { name: /Nomina il capitano/ }).textContent).toContain('×1,5');
  expect(screen.getByRole('img', { name: /Sette colleghi preparano insieme/ })).not.toBeNull();
  expect(screen.getByText('20 €').tagName).toBe('STRONG');
  expect(screen.getByText(/una sola categoria/)).not.toBeNull();
  expect(screen.getByText(/il punteggio personale può diventare negativo/)).not.toBeNull();
  expect(screen.queryByText(/il malus più pesante/)).toBeNull();
  const specials = screen.getByRole('region', { name: 'Gli speciali' });
  expect(within(specials).getAllByRole('term')).toHaveLength(6);
  expect(screen.getByText('Tanti auguri!').textContent).toBe('Tanti auguri!+3punti');
  expect(screen.getByText('Amore reciproco').textContent).toBe('Amore reciproco+6punti');
  expect(screen.getByText('Tombola!').textContent).toBe('Tombola!+10punti');
  expect(screen.getByText('Attacco dei cloni').textContent).toBe('Attacco dei cloni-2punti');
  expect(screen.getByText('Il Grinch').textContent).toBe('Il Grinch-12punti');
  expect(screen.getByText(/Massimo una volta per squadra, anche con più regali rotti/)).not.toBeNull();
  expect(screen.getByText(/una consegna ancora da registrare o l’assenza del donatore non bastano/)).not.toBeNull();
  expect(screen.getByText(/tutti i partecipanti a pari merito/)).not.toBeNull();
  expect(document.body.textContent).not.toContain('admin@example.test');
  expect(document.body.textContent).not.toContain('Persona 1');
});

it('returns to the profile when the personal preview is unavailable', async () => {
  vi.mocked(myFantaPreview).mockRejectedValue(new ApiError(404, 'Simulazione non disponibile.'));
  await expect(RulesPage()).rejects.toThrow('redirect:/profilo');
});
