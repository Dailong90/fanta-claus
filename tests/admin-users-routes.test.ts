import { beforeEach, expect, it, vi } from 'vitest';
import { randomBytes } from 'node:crypto';
const state = vi.hoisted(() => ({ role: 'anon', rpc: vi.fn() }));
vi.mock('@/lib/auth', () => ({ requireAdmin: async () => { const { ApiError } = await import('@/lib/api'); if (state.role !== 'admin') throw new ApiError(state.role === 'anon' ? 401 : 403, 'Accesso negato.'); } }));
vi.mock('@/lib/supabase/server', () => ({ userClient: async () => ({ rpc: state.rpc }) }));
import * as users from '@/app/api/admin/users/route';
import * as deletion from '@/app/api/admin/users/[id]/route';
import * as games from '@/app/api/admin/users/[id]/games/route';
import * as password from '@/app/api/admin/users/[id]/password/route';
import { parseUserDirectory } from '@/lib/admin-user-contracts';
const id = '81000000-0000-0000-0000-000000000001';
const ctx = { params: Promise.resolve({ id }) };
const req = (body?: unknown, method = 'PATCH', suffix = '', origin = 'https://game.test') => new Request('https://game.test/api/admin/users' + suffix, { method: body === undefined ? 'GET' : method, headers: { origin, 'content-type': 'application/json' }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
beforeEach(() => { state.role = 'admin'; state.rpc.mockReset().mockResolvedValue({ data: { ok: true }, error: null }); });
it.each(['anon','A','B'])('denies %s on every operation before database access', async role => {
  state.role = role; const status = role === 'anon' ? 401 : 403;
  expect((await users.GET(req())).status).toBe(status);
  expect((await deletion.DELETE(req({ confirmation: 'a@example.test' }, 'DELETE'), ctx)).status).toBe(status);
  expect((await games.PATCH(req({ gameIds: [], expectedGameIds: [] }), ctx)).status).toBe(status);
  expect((await password.PATCH(req({ password: randomBytes(24).toString('hex') }), ctx)).status).toBe(status);
  expect(state.rpc).not.toHaveBeenCalled();
});
it('projects only agreed directory fields and disables shared caching', async () => {
  state.rpc.mockResolvedValue({ data: { total: 0, page: 1, pageSize: 25, users: [], games: [], assignments: 'never-forward' }, error: null });
  const response = await users.GET(req(undefined, 'GET', '?search=anna&page=1'));
  expect(response.status).toBe(200); expect(response.headers.get('cache-control')).toBe('no-store');
  expect(await response.json()).toEqual({ total: 0, page: 1, pageSize: 25, users: [], games: [] });
  expect(state.rpc).toHaveBeenCalledWith('admin_users', { p_search: 'anna', p_page: 1 });
});
it.each(['?userId=x','?page=-1','?page=1&page=2','?search=a&search=b','?page=1.5','?page=100001'])('validates directory query %s', async query => {
  expect((await users.GET(req(undefined, 'GET', query))).status).toBe(400); expect(state.rpc).not.toHaveBeenCalled();
});
it('persists an explicit password without trimming or returning it', async () => {
  const secret = ' ' + randomBytes(24).toString('base64url') + ' ';
  const response = await password.PATCH(req({ password: secret }), ctx);
  expect(await response.json()).toEqual({ ok: true });
  expect(state.rpc).toHaveBeenCalledWith('admin_set_user_password', { p_user_id: id, p_password: secret });
});
it.each(['short','é'.repeat(37),null,{},''])('rejects invalid password', async value => {
  expect((await password.PATCH(req({ password: value }), ctx)).status).toBe(400); expect(state.rpc).not.toHaveBeenCalled();
});
it('uses the expected membership snapshot and supports removal of every game', async () => {
  expect((await games.PATCH(req({ gameIds: [], expectedGameIds: [id] }), ctx)).status).toBe(200);
  expect(state.rpc).toHaveBeenCalledWith('admin_set_user_games', { p_user_id: id, p_game_ids: [], p_expected_game_ids: [id] });
});
it.each([{ gameIds: [id,id], expectedGameIds: [] },{ gameIds: ['bad'], expectedGameIds: [] },{ gameIds: [] },{ gameIds: null, expectedGameIds: [] },{ gameIds: [], expectedGameIds: [], receiverId: id }])('rejects malformed or extra game fields', async body => {
  expect((await games.PATCH(req(body), ctx)).status).toBe(400); expect(state.rpc).not.toHaveBeenCalled();
});
it('requires confirmation and rejects identity/role injection and cross-origin changes', async () => {
  expect((await deletion.DELETE(req({ confirmation: '' }, 'DELETE'), ctx)).status).toBe(400);
  expect((await password.PATCH(req({ password: randomBytes(24).toString('hex'), isAdmin: true }), ctx)).status).toBe(400);
  expect((await games.PATCH(req({ gameIds: [], expectedGameIds: [] }, 'PATCH', '', 'https://evil.test'), ctx)).status).toBe(403);
  expect((await games.PATCH(req({ gameIds: [], expectedGameIds: [] }, 'PATCH', '?receiverId=x'), ctx)).status).toBe(400);
  expect((await deletion.DELETE(req({ confirmation: 'a@example.test' }, 'DELETE'), { params: Promise.resolve({ id: 'bad' }) })).status).toBe(400);
  expect(state.rpc).not.toHaveBeenCalled();
});
it.each([['PUM01',409],['PUM02',409],['PUM03',409],['PT409',409],['40P01',409],['PT404',404],['42501',403],['23503',409],['unknown',503]])('reports database refusal %s without success or raw error leakage', async (code,status) => {
  state.rpc.mockResolvedValue({ data: null, error: { code, message: 'private database information' } });
  const response = await deletion.DELETE(req({ confirmation: 'a@example.test' }, 'DELETE'), ctx);
  expect(response.status).toBe(status); expect(await response.text()).not.toContain('private database information');
});
it('rejects malformed response payloads', () => {
  expect(() => parseUserDirectory({ total: 1, page: 1, pageSize: 25, users: [{}], games: [] })).toThrow();
});
