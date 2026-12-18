import { beforeEach, expect, it, vi } from 'vitest';
import { rulesRegistryFixture, votingRegistryFixture } from './rules-registry-fixture';

const rpc = vi.hoisted(() => vi.fn());
vi.mock('@/lib/supabase/server', () => ({ userClient: async () => ({ rpc }) }));
import { GET } from '@/app/api/rulebook/route';

beforeEach(() => rpc.mockReset());

it('returns only validated public rules and awards without authentication', async () => {
  rpc.mockResolvedValue({ data: { rules: rulesRegistryFixture().rules, awards: votingRegistryFixture().awards, privateData: 'hidden' }, error: null });
  const response = await GET();
  const body = await response.json();
  expect(response.status).toBe(200);
  expect(response.headers.get('cache-control')).toBe('no-store');
  expect(Object.keys(body).sort()).toEqual(['awards', 'rules']);
  expect(rpc).toHaveBeenCalledWith('fanta_public_rulebook');
});

it('returns an error when the public rulebook is unavailable', async () => {
  rpc.mockResolvedValue({ data: null, error: { code: 'failed' } });
  expect((await GET()).status).toBe(503);
});
