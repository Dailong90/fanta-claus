// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import RulesPage from '@/app/profilo/regole/page';
import { rulesRegistryFixture, votingRegistryFixture } from './rules-registry-fixture';

vi.mock('@/lib/auth', () => ({ currentAccount: async () => null }));
vi.mock('@/components/MainNavbar/MainNavbar', () => ({ default: () => null }));
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it('allows visitors without an account to read the public rules and return home', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({ rules: rulesRegistryFixture().rules, awards: votingRegistryFixture().awards }) })));
  render(await RulesPage());
  expect(await screen.findByText('Fatti una cultura')).toBeTruthy();
  expect(screen.getByRole('list', { name: 'Categorie delle votazioni' })).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Torna alla home' }).getAttribute('href')).toBe('/');
  expect(fetch).toHaveBeenCalledTimes(1);
});
