// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import { currentAccount } from '@/lib/auth';
import { FANTA_PREVIEW_ACCOUNT_ID, myFantaPreview } from '@/lib/fanta-preview';
import { ApiError } from '@/lib/api';
import type { Account } from '@/lib/identity-contracts';
import RulesPage from '@/app/profilo/regole/page';
import { giftCategories, classicPenalties, specialBonuses, specialPenalties } from '@/app/profilo/regole/rulebook';
import { fantaFixture, fantaId } from './fanta-fixture';
import { rulesRegistryFixture, votingRegistryFixture } from './rules-registry-fixture';

vi.mock('@/lib/auth', () => ({ currentAccount: vi.fn() }));
vi.mock('@/lib/fanta-official', () => ({ availableOfficialFanta: async () => null }));
vi.mock('@/lib/fanta-preview', async importOriginal => ({
  ...await importOriginal<typeof import('@/lib/fanta-preview')>(), myFantaPreview: vi.fn(),
}));
vi.mock('next/navigation', () => ({ redirect: (url: string) => { throw new Error(`redirect:${url}`); } }));
vi.mock('@/components/MainNavbar/MainNavbar', () => ({ default: () => <nav>Menu</nav> }));

const admin: Account = { userId: FANTA_PREVIEW_ACCOUNT_ID, email: 'admin@example.test', profile: { firstName: 'Luca', lastName: 'Garofalo', avatarId: 'elf' }, isAdmin: true, participating: true };
beforeEach(() => {
  vi.mocked(currentAccount).mockResolvedValue(admin);
  vi.mocked(myFantaPreview).mockResolvedValue({ sim: fantaFixture(), ownerId: fantaId(1) });
  vi.stubGlobal('fetch', vi.fn(async (url: string) => ({ ok: true, json: async () => url.includes('voting') ? votingRegistryFixture() : rulesRegistryFixture() })));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it.each([
  { account: null, target: '/login' },
  { account: { ...admin, isAdmin: false }, target: '/profilo' },
  { account: { ...admin, userId: fantaId(1) }, target: '/profilo' },
])('redirects an unauthorized account before reading rules: $target', async ({ account, target }) => {
  vi.mocked(currentAccount).mockResolvedValue(account);
  await expect(RulesPage()).rejects.toThrow(`redirect:${target}`);
  expect(myFantaPreview).not.toHaveBeenCalled();
});

it('shows the detailed rulebook in the personal preview', async () => {
  const sim = fantaFixture();
  sim.categories = [{ id: fantaId(70), label: 'Categoria aggiornata', points: -7 }];
  sim.awards[0] = { code: 'best_wrapping', label: 'Premio aggiornato', points: 12 };
  vi.mocked(myFantaPreview).mockResolvedValue({ sim, ownerId: fantaId(1) });
  render(await RulesPage());
  await screen.findByText('Vietato ai minori');
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('RegoleFanta Claus');
  const gifts = document.getElementById('regali')!;
  expect(within(gifts).getAllByRole('listitem')).toHaveLength(26);
  for (const rule of [...giftCategories, ...classicPenalties, ...specialBonuses, ...specialPenalties]) {
    expect(within(gifts).getByText(rule.label)).not.toBeNull();
    if ('detail' in rule) expect(gifts.textContent).toContain(rule.detail);
    else expect(within(gifts).getByText(rule.description)).not.toBeNull();
  }
  expect(screen.getByText('Non dà segni di vita')).not.toBeNull();
  expect(screen.getByText('Patatrac!')).not.toBeNull();
  expect(screen.getByText("Ce l'ho già!")).not.toBeNull();
  expect(screen.queryByText('Categoria aggiornata')).toBeNull();
  expect(screen.getByRole('link', { name: 'Torna al profilo' }).getAttribute('href')).toBe('/profilo');
  expect(screen.getByRole('heading', { name: /Nomina il capitano/ }).textContent).toContain('×1,5');
  expect(screen.getByRole('img', { name: /Sette colleghi preparano insieme/ })).not.toBeNull();
  expect(document.body.textContent).not.toContain('20 €');
  expect(screen.getByText(/una sola categoria/)).not.toBeNull();
  expect(screen.queryByText(/il malus più pesante/)).toBeNull();
  expect(document.body.textContent).not.toContain('admin@example.test');
  expect(document.body.textContent).not.toContain('Persona 1');
});

it('returns to the profile when the personal preview is unavailable', async () => {
  vi.mocked(myFantaPreview).mockRejectedValue(new ApiError(404, 'Simulazione non disponibile.'));
  await expect(RulesPage()).rejects.toThrow('redirect:/profilo');
});
