// @vitest-environment jsdom
import type { ReactNode } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import type { Account } from '@/lib/identity-contracts';
import { FANTA_PREVIEW_ACCOUNT_ID } from '@/lib/fanta-preview';
import RulesPage from '@/app/profilo/regole/page';
import ProfiloPage from '@/app/profilo/page';
import { rulesRegistryFixture } from './rules-registry-fixture';

const state = vi.hoisted(() => ({ account: null as Account | null }));
vi.mock('@/lib/auth', () => ({ currentAccount: async () => state.account }));
vi.mock('@/lib/fanta-official', () => ({
  availableOfficialFanta: async () => ({ id: 'game', participants: [], team: null, now: '', teamClosesAt: '', phase: 'teams' }),
  officialFantaRpc: async () => ({}),
}));
vi.mock('@/lib/official-voting-contracts', () => ({ parseOfficialVoting: () => ({ open: false }) }));
vi.mock('@/lib/edition', () => ({ currentEdition: async () => ({}) }));
vi.mock('@/lib/simulations', () => ({ simulationRpc: async () => [] }));
vi.mock('@/lib/invitations', () => ({ invitationContext: async () => null }));
vi.mock('@/lib/gift-delivery', () => ({ giftDeliveryStatus: async () => null }));
vi.mock('next/navigation', () => ({ redirect: (url: string) => { throw new Error(`redirect:${url}`); } }));
vi.mock('@/components/MainNavbar/MainNavbar', () => ({ default: () => null }));
vi.mock('@/app/profilo/ProfileEditor', () => ({ default: () => null }));
vi.mock('@/app/profilo/ProfileRulesView', () => ({ default: ({ rules }: { rules: ReactNode }) => <>{rules}</> }));

const admin: Account = { userId: FANTA_PREVIEW_ACCOUNT_ID, email: 'preview@example.test', profile: null, isAdmin: true, participating: false };
beforeEach(() => {
  state.account = admin;
  const fixture = rulesRegistryFixture();
  fixture.rules.find(rule => rule.key === 'culture')!.points = 10;
  fixture.rules.find(rule => rule.key === 'greeting-card')!.points = 7;
  fixture.rules.find(rule => rule.key === 'greeting-card')!.description = 'Il regalo è accompagnato da un biglietto di auguri.';
  fixture.rules.find(rule => rule.key === 'clones')!.threshold = 5;
  fixture.rules.find(rule => rule.key === 'office')!.active = false;
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => fixture })));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it.each([['regole', RulesPage], ['profilo', ProfiloPage]])('shows the detailed list to the personal admin from %s', async (_path, page) => {
  render(await page());
  await screen.findByText('Fatti una cultura');
  const headings = screen.getAllByRole('heading', { level: 3 }).map(h => h.textContent);
  expect(headings.slice(-3)).toEqual(['Bonus', 'Malus', 'Speciali']);
  const gifts = document.getElementById('regali')!;
  expect(within(gifts).getAllByRole('listitem')).toHaveLength(25);
  expect(within(gifts).getByText("Il destinatario ha ricevuto lo stesso regalo l'anno scorso.")).toBeTruthy();
  expect(within(gifts).getByText('Quanto mi costi!').parentElement?.textContent).toContain('−4 punti');
  expect(within(gifts).getByText('Fatti una cultura').parentElement?.textContent).toContain('+10 punti');
  expect(within(gifts).getByText('Tanti auguri!').parentElement?.textContent).toContain('+7 punti');
  expect(within(gifts).getByText('Almeno 5 membri della squadra hanno consegnato regali della stessa categoria.')).toBeTruthy();
  expect(within(gifts).queryByText('Sopravvivenza in ufficio')).toBeNull();
  expect(within(gifts).getByText('Patatrac!')).toBeTruthy();
  expect(within(gifts).queryByText(/sveleremo più avanti/)).toBeNull();
});

it('shows an error instead of stale values when the rules cannot be loaded', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false })));
  render(await RulesPage());
  expect((await screen.findByRole('alert')).textContent).toContain('Impossibile caricare il regolamento.');
  expect(screen.queryByText('Fatti una cultura')).toBeNull();
});

it('reads fresh rules when the list is reopened', async () => {
  const fixture = rulesRegistryFixture();
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => fixture })));
  const first = render(await RulesPage());
  expect((await screen.findByText('Fatti una cultura')).parentElement?.textContent).toContain('+9 punti');
  first.unmount();
  fixture.rules.find(rule => rule.key === 'culture')!.points = 10;
  render(await RulesPage());
  expect((await screen.findByText('Fatti una cultura')).parentElement?.textContent).toContain('+10 punti');
});

it('orders gift categories by descending points and uses admin order for ties', async () => {
  const fixture = rulesRegistryFixture();
  fixture.rules.find(rule => rule.key === 'culture')!.points = 16;
  fixture.rules.find(rule => rule.key === 'office')!.points = 16;
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => fixture })));
  render(await RulesPage());
  const first = await screen.findByText('Fatti una cultura');
  const list = first.closest('ul')!;
  const titles = within(list).getAllByRole('heading', { level: 4 }).map(item => item.textContent);
  expect(titles.slice(0, 3)).toEqual(['Fatti una cultura', 'Sopravvivenza in ufficio', 'Vietato ai minori']);
});

it.each([
  ['participant', { ...admin, isAdmin: false }],
  ['another admin', { ...admin, userId: '00000000-0000-0000-0000-000000000001' }],
])('keeps details hidden from %s in both entry points', async (_role, account) => {
  state.account = account;
  for (const page of [RulesPage, ProfiloPage]) {
    render(await page());
    expect(screen.getByRole('list', { name: 'Bonus, malus e speciali' })).toBeTruthy();
    expect(screen.queryByText("Il destinatario ha ricevuto lo stesso regalo l'anno scorso.")).toBeNull();
    expect(screen.queryByText('Prezzo ancora attaccato.')).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
    cleanup();
  }
});
