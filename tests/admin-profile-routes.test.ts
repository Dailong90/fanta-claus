import { beforeEach, expect, it, vi } from 'vitest';
const state = vi.hoisted(() => ({ role: 'admin', rpc: vi.fn() }));
vi.mock('@/lib/auth', () => ({ requireAdmin: async () => { const { ApiError } = await import('@/lib/api'); if (state.role !== 'admin') throw new ApiError(state.role === 'anon' ? 401 : 403, 'Accesso negato.'); } }));
vi.mock('@/lib/supabase/server', () => ({ userClient: async () => ({ rpc: state.rpc }) }));
import { POST } from '@/app/api/admin/users/[id]/profile/route';
import { GET } from '@/app/api/admin/users/avatars/route';
import { parseUserDirectory } from '@/lib/admin-user-contracts';
const id = '82000000-0000-0000-0000-000000000001';
const context = { params: Promise.resolve({ id }) };
const body = { firstName: 'Anna', lastName: 'Neve', avatarId: '004' };
const req = (value: unknown = body, suffix = '', origin = 'https://game.test') => new Request('https://game.test/api/admin/users/' + id + '/profile' + suffix, { method: 'POST', headers: { origin, 'content-type': 'application/json' }, body: JSON.stringify(value) });
beforeEach(() => { state.role = 'admin'; state.rpc.mockReset().mockResolvedValue({ data: { ok: true }, error: null }); });
it.each(['anon', 'A', 'B'])('denies %s before either database operation', async role => {
  state.role = role; const status = role === 'anon' ? 401 : 403;
  expect((await POST(req(), context)).status).toBe(status);
  expect((await GET(new Request('https://game.test/api/admin/users/avatars'))).status).toBe(status);
  expect(state.rpc).not.toHaveBeenCalled();
});
it('creates only the explicitly selected profile and returns a minimal no-store confirmation', async () => {
  const response = await POST(req({ ...body, firstName: ' Anna ' }), context);
  expect(response.status).toBe(200); expect(response.headers.get('cache-control')).toBe('no-store');
  expect(await response.json()).toEqual({ ok: true });
  expect(state.rpc.mock.calls).toEqual([['admin_complete_user_profile', { p_user_id: id, p_first_name: 'Anna', p_last_name: 'Neve', p_avatar_id: '004' }]]);
});
it.each([
  { ...body, firstName: '' }, { ...body, firstName: ' ' }, { ...body, lastName: null },
  { ...body, firstName: 'a'.repeat(81) }, { ...body, lastName: 'a'.repeat(81) },
  { ...body, firstName: 'A\u0000B' }, { ...body, lastName: 'A\nB' },
  { ...body, avatarId: null }, { ...body, avatarId: 'santa' }, { ...body, avatarId: '../001' },
  { ...body, userId: id }, { ...body, isAdmin: true }, { ...body, gameIds: [id] },
  { ...body, receiverId: id }, { firstName: 'Anna', avatarId: '004' },
])('rejects invalid or injected profile fields', async value => {
  expect((await POST(req(value), context)).status).toBe(400); expect(state.rpc).not.toHaveBeenCalled();
});
it('rejects manipulated IDs, queries and cross-origin requests', async () => {
  expect((await POST(req(), { params: Promise.resolve({ id: 'invalid' }) })).status).toBe(400);
  expect((await POST(req(body, '?userId=' + id), context)).status).toBe(400);
  expect((await POST(req(body, '', 'https://evil.test'), context)).status).toBe(403);
  expect((await GET(new Request('https://game.test/api/admin/users/avatars?userId=' + id))).status).toBe(400);
  expect(state.rpc).not.toHaveBeenCalled();
});
it('uses the administrator catalog rather than the personal avatar catalog', async () => {
  state.rpc.mockResolvedValue({ data: ['004', '005'], error: null });
  const response = await GET(new Request('https://game.test/api/admin/users/avatars'));
  expect(await response.json()).toEqual(['004', '005']); expect(response.headers.get('cache-control')).toBe('no-store');
  expect(state.rpc).toHaveBeenCalledWith('admin_available_avatars', undefined);
});
it.each([['PAV01', 409], ['PUM04', 409], ['PT409', 409], ['PT404', 404], ['42501', 403], ['unknown', 503]])('reports database refusal %s without raw details', async (code, status) => {
  state.rpc.mockResolvedValue({ data: null, error: { code, message: 'private information' } });
  const response = await POST(req(), context);
  expect(response.status).toBe(status); expect(await response.text()).not.toContain('private information');
});
it('never confirms a malformed persistence response', async () => {
  state.rpc.mockResolvedValue({ data: { ok: false }, error: null }); expect((await POST(req(), context)).status).toBe(500);
});
it.each([true, false, null])('projects only the official opening flag %s from directory responses', value => {
  const result = parseUserDirectory({ total: 1, page: 1, pageSize: 25, games: [], users: [{ id, email: 'fixture@example.test', emailConfirmed: true, isAdmin: false, profile: null, createdAt: null, lastSignInAt: null, deletionBlock: null, gameIds: [], officialLetterOpened: value, receiverId: 'never-forward', recipient: { firstName: 'Secret' }, revealedAt: 'never-forward' }] });
  expect(result.users[0].officialLetterOpened).toBe(value); expect(JSON.stringify(result)).not.toMatch(/never-forward|recipient|receiverId|revealedAt|Secret/);
});
it('rejects invented opening states and safely handles the previous server contract', () => {
  const user = { id, email: 'fixture@example.test', emailConfirmed: true, isAdmin: false, profile: null, createdAt: null, lastSignInAt: null, deletionBlock: null, gameIds: [] };
  const directory = { total: 1, page: 1, pageSize: 25, games: [], users: [user] };
  expect(parseUserDirectory(directory).users[0].officialLetterOpened).toBeNull();
  expect(() => parseUserDirectory({ ...directory, users: [{ ...user, officialLetterOpened: 'true' }] })).toThrow();
});
