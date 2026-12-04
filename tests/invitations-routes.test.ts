import { beforeEach, expect, it, vi } from 'vitest';
const state = vi.hoisted(() => ({ logged: false, admin: false, profile: true, open: true, joined: false, exists: true, error: null as string | null, rpc: vi.fn(), signup: vi.fn(), otp: vi.fn(), cookies: new Map<string,string>(), set: vi.fn() }));
const gameId = '70000000-0000-0000-0000-000000000001';
const userId = '70000000-0000-0000-0000-000000000002';
const token = 'a'.repeat(64);
vi.mock('next/headers', () => ({ cookies: async () => ({ get: (name: string) => state.cookies.has(name) ? { value: state.cookies.get(name) } : undefined, set: state.set }) }));
vi.mock('@/lib/supabase/server', () => ({ userClient: async () => ({
  auth: { getUser: async () => ({ data: { user: state.logged ? { id: userId, email: 'a@example.test', email_confirmed_at: '2026-12-03' } : null }, error: null }), signUp: state.signup, signInWithOtp: state.otp }, rpc: state.rpc,
}) }));
import * as invitation from '@/app/api/invitations/[token]/route';
import * as home from '@/app/api/partite/[id]/route';
import * as officialHome from '@/app/api/profile/secret-santa-home/route';
import * as adminInvitation from '@/app/api/admin/simulations/[id]/invitation/route';
import * as password from '@/app/api/auth/password/route';
import * as magic from '@/app/api/auth/magic-link/route';
import { invitationContext } from '@/lib/invitations';
import { parseSharedGame } from '@/lib/invitation-contracts';
const context = { params: Promise.resolve({ token }) };
it('rejects non-string phase payloads instead of coercing arrays or objects', () => {
  for (const phase of [['ready'], { value: 'ready' }, null, 2]) expect(() => parseSharedGame({ id: gameId, name: 'Colleagues', phase })).toThrow('Partita non valida.');
});
const req = (body: unknown = {}, origin = 'https://game.test') => new Request('https://game.test/api/invitations/value', { method: 'POST', headers: { origin, 'content-type': 'application/json' }, body: JSON.stringify(body) });
beforeEach(() => {
  state.logged = false; state.admin = false; state.profile = true; state.open = true; state.joined = false; state.exists = true; state.error = null; state.cookies.clear(); state.set.mockReset();
  state.signup.mockReset().mockResolvedValue({ data: { session: null }, error: null }); state.otp.mockReset().mockResolvedValue({ error: null });
  state.rpc.mockReset().mockImplementation(async (name: string) => {
    if (name === 'simulation_invitation') return { data: state.exists ? { id: gameId, name: 'Colleagues', registrationsOpen: state.open, participating: state.joined } : null, error: null };
    if (name === 'my_pending_simulation_invitation') return { data: null, error: null };
    if (name === 'edition_status') return { data: { editionId: 2026, active: false, registrationsOpen: false }, error: null };
    if (name === 'my_account') return { data: { userId, email: 'a@example.test', profile: state.profile ? { firstName: 'A', lastName: 'Fixture', avatarId: '001' } : null, isAdmin: state.admin, participating: false }, error: null };
    return { data: { id: gameId, name: 'Colleagues', phase: 'waiting_draw', revealed: false }, error: state.error ? { code: state.error } : null };
  });
});
it('records explicit anonymous signup intent in an HttpOnly cookie', async () => {
  const response = await invitation.POST(req(), context);
  expect(response.status).toBe(200); expect(await response.json()).toEqual({ next: '/login?mode=register' });
  expect(state.set).toHaveBeenCalledWith('fc_invitation', token, expect.objectContaining({ httpOnly: true, sameSite: 'lax', path: '/' }));
  expect(state.rpc).not.toHaveBeenCalledWith('join_simulation_invitation', expect.anything());
});
it.each([{ userId: 'other' }, { isAdmin: true }, { next: 'https://evil.test' }])('refuses manipulated invitation bodies', async body => {
  expect((await invitation.POST(req(body), context)).status).toBe(400); expect(state.rpc).not.toHaveBeenCalled();
});
it('requires same-origin POST and valid token, without writes', async () => {
  expect((await invitation.POST(req({}, 'https://evil.test'), context)).status).toBe(403);
  expect((await invitation.POST(req(), { params: Promise.resolve({ token: 'bad' }) })).status).toBe(404);
  expect(state.set).not.toHaveBeenCalled();
});
it('rejects missing and closed invitations', async () => {
  state.exists = false; expect((await invitation.POST(req(), context)).status).toBe(404);
  state.exists = true; state.open = false; state.logged = true; expect((await invitation.POST(req(), context)).status).toBe(409); expect(state.set).not.toHaveBeenCalled();
});
it('allows existing accounts to log in through an old link after closure', async () => {
  state.open = false;
  expect(await (await invitation.POST(req(), context)).json()).toEqual({ next: '/login' });
  expect(state.set).toHaveBeenCalledWith('fc_invitation', token, expect.objectContaining({ httpOnly: true }));
  expect(state.signup).not.toHaveBeenCalled();
});
it('completes profile before requesting membership', async () => {
  state.logged = true; state.profile = false;
  expect(await (await invitation.POST(req(), context)).json()).toEqual({ next: '/profilo' });
  expect(state.rpc).not.toHaveBeenCalledWith('join_simulation_invitation', expect.anything());
});
it('joins using the verified session and clears invitation state only after persistence', async () => {
  state.logged = true;
  expect(await (await invitation.POST(req(), context)).json()).toEqual({ next: `/partite/${gameId}` });
  expect(state.rpc).toHaveBeenCalledWith('join_simulation_invitation', { p_token: token });
  expect(state.set).toHaveBeenCalledWith('fc_invitation', '', expect.objectContaining({ maxAge: 0 }));
  expect(state.set).toHaveBeenCalledWith('fc_game', gameId, expect.objectContaining({ httpOnly: true }));
});
it('keeps already joined users able to return after closure', async () => {
  state.logged = true; state.joined = true; state.open = false;
  expect((await invitation.POST(req(), context)).status).toBe(200);
  expect(state.rpc).not.toHaveBeenCalledWith('join_simulation_invitation', expect.anything());
});
it('does not report success or clear context when membership persistence fails', async () => {
  state.logged = true; state.error = 'PT423';
  expect((await invitation.POST(req(), context)).status).toBe(409); expect(state.set).not.toHaveBeenCalled();
});
it('requires authentication and checks database membership for the home', async () => {
  const context = { params: Promise.resolve({ id: gameId }) };
  expect((await home.GET(new Request('https://game.test'), context)).status).toBe(401);
  state.logged = true; state.error = '42501'; expect((await home.GET(new Request('https://game.test'), context)).status).toBe(403);
  state.error = null; const response = await home.GET(new Request('https://game.test'), context);
  expect(response.headers.get('cache-control')).toContain('no-store'); expect(await response.json()).toEqual({ id: gameId, name: 'Colleagues', phase: 'waiting_draw', revealed: false });
});
it.each([undefined, null, 'true', 1])('rejects invalid reveal state metadata: %s', revealed => {
  expect(() => parseSharedGame({ id: gameId, name: 'Colleagues', phase: 'ready', revealed })).toThrow();
});
it('rejects a reveal before unlock and strips unexpected recipient data', () => {
  expect(() => parseSharedGame({ id: gameId, name: 'Colleagues', phase: 'waiting_unlock', revealed: true })).toThrow();
  expect(parseSharedGame({ id: gameId, name: 'Colleagues', phase: 'ready', revealed: true, recipient: { firstName: 'Private' } })).toEqual({ id: gameId, name: 'Colleagues', phase: 'ready', revealed: true });
});
it('protects official home metadata and rejects caller-supplied identity', async () => {
  const request = (query = '') => new Request(`https://game.test/api/profile/secret-santa-home${query}`);
  expect((await officialHome.GET(request())).status).toBe(401);
  state.logged = true; state.error = '42501'; expect((await officialHome.GET(request())).status).toBe(403);
  state.rpc.mockClear(); expect((await officialHome.GET(request('?userId=other'))).status).toBe(400);
  expect(state.rpc).not.toHaveBeenCalledWith('my_secret_home', undefined);
  state.error = null;
  const response = await officialHome.GET(request());
  expect(response.headers.get('cache-control')).toContain('no-store');
  expect(await response.json()).toEqual({ id: gameId, name: 'Colleagues', phase: 'waiting_draw', revealed: false });
});
it('requires admin and rejects manipulated revision when creating a link', async () => {
  const context = { params: Promise.resolve({ id: gameId }) };
  expect((await adminInvitation.POST(req({ revision: 0 }), context)).status).toBe(401);
  state.logged = true; expect((await adminInvitation.POST(req({ revision: 0 }), context)).status).toBe(403);
  state.admin = true; expect((await adminInvitation.POST(req({ revision: -1 }), context)).status).toBe(400);
});
it('allows signup while the official is closed only with a validated invitation cookie', async () => {
  const credentials = { email: 'new@example.test', password: 'a-test-password', intent: 'register' };
  expect((await password.POST(req(credentials))).status).toBe(403);
  state.cookies.set('fc_invitation', token);
  expect((await password.POST(req(credentials))).status).toBe(200);
  expect(state.signup).toHaveBeenCalledWith(expect.objectContaining({ options: { emailRedirectTo: 'https://game.test/auth/confirm', data: { fc_simulation_invite: token } } }));
  expect((await magic.POST(req({ email: credentials.email, intent: 'register' }))).status).toBe(200);
  expect(state.otp).toHaveBeenCalledWith(expect.objectContaining({ options: { shouldCreateUser: true, emailRedirectTo: 'https://game.test/auth/confirm', data: { fc_simulation_invite: token } } }));
  state.open = false; expect((await password.POST(req(credentials))).status).toBe(403);
});
it('resumes an authenticated signup in another browser from its server-owned intent', async () => {
  state.logged = true;
  state.rpc.mockImplementation(async (name: string) => ({ data: name === 'my_pending_simulation_invitation' ? token : { id: gameId, name: 'Colleagues', registrationsOpen: true, participating: false }, error: null }));
  expect((await invitationContext(true))?.token).toBe(token);
});
