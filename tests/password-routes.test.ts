import { beforeEach, expect, it, vi } from 'vitest';
import { randomBytes } from 'node:crypto';
vi.mock('next/headers', () => ({ cookies: async () => ({ get: () => undefined }) }));
const state = vi.hoisted(() => ({ user: null as { id: string; email: string; email_confirmed_at: string | null } | null, open: false, signIn: vi.fn(), signUp: vi.fn(), update: vi.fn(), reset: vi.fn(), exchange: vi.fn() }));
vi.mock('@/lib/supabase/server', () => ({ userClient: async () => ({ auth: {
  getUser: async () => ({ data: { user: state.user }, error: null }), signInWithPassword: state.signIn, signUp: state.signUp, updateUser: state.update, resetPasswordForEmail: state.reset, exchangeCodeForSession: state.exchange,
}, rpc: async () => ({ data: { editionId: 2026, active: false, registrationsOpen: state.open }, error: null }) }) }));
import * as password from '@/app/api/auth/password/route';
import * as recovery from '@/app/api/auth/password-reset/route';
import * as callback from '@/app/auth/callback/route';
const secret = () => randomBytes(18).toString('base64url');
const request = (body: unknown, method = 'POST', origin = 'https://game.test') => new Request('https://game.test/api/auth/password', { method, headers: { 'content-type': 'application/json', origin }, body: JSON.stringify(body) });
beforeEach(() => {
  state.user = null; state.open = false;
  const user = { id: 'a', email: 'a@example.test', email_confirmed_at: '2026-12-03' };
  state.signIn.mockReset().mockResolvedValue({ data: { user, session: { user } }, error: null });
  state.signUp.mockReset().mockResolvedValue({ data: { session: null }, error: null });
  state.update.mockReset().mockResolvedValue({ data: { user }, error: null });
  state.reset.mockReset().mockResolvedValue({ error: null });
  state.exchange.mockReset().mockResolvedValue({ data: { redirectType: 'recovery' }, error: null });
});
it('logs in existing accounts after closure with no signup or account mutation', async () => {
  const input = { email: 'a@example.test', password: secret(), intent: 'login' };
  const response = await password.POST(request(input));
  expect(response.status).toBe(200); expect(await response.json()).toEqual({ ok: true, checkEmail: false });
  expect(response.headers.get('cache-control')).toContain('no-store');
  expect(state.signIn).toHaveBeenCalledWith({ email: input.email, password: input.password }); expect(state.signUp).not.toHaveBeenCalled();
});
it.each(['invalid_credentials', 'email_not_confirmed', 'user_not_found'])('does not enumerate account errors: %s', async code => {
  state.signIn.mockResolvedValue({ data: {}, error: { status: 400, code } });
  const response = await password.POST(request({ email: 'unknown@example.test', password: secret(), intent: 'login' }));
  expect(response.status).toBe(401); expect(await response.json()).toEqual({ error: 'Email o password non valide.' });
});
it('refuses unconfirmed identities even if the upstream returned a session', async () => {
  state.signIn.mockResolvedValue({ data: { user: { email_confirmed_at: null }, session: {} }, error: null });
  expect((await password.POST(request({ email: 'a@example.test', password: secret(), intent: 'login' }))).status).toBe(401);
});
it('separates rate limits and service failures', async () => {
  for (const status of [429, 503]) {
    state.signIn.mockResolvedValue({ error: { status } });
    expect((await password.POST(request({ email: 'a@example.test', password: secret(), intent: 'login' }))).status).toBe(status);
  }
});
it('checks registration closure before calling signup', async () => {
  expect((await password.POST(request({ email: 'new@example.test', password: secret(), intent: 'register' }))).status).toBe(403);
  expect(state.signUp).not.toHaveBeenCalled();
  state.open = true; const input = { email: 'new@example.test', password: secret(), intent: 'register' };
  const response = await password.POST(request(input));
  expect(response.status).toBe(200); expect(await response.json()).toEqual({ ok: true, checkEmail: true });
  expect(state.signUp).toHaveBeenCalledWith({ email: input.email, password: input.password, options: { emailRedirectTo: 'https://game.test/auth/confirm' } });
});
it.each([{}, { email: 'bad', password: 'x', intent: 'login' }, { email: 'a@example.test', password: {}, intent: 'login' }, { email: 'a@example.test', password: 'short', intent: 'register' }, { email: 'a@example.test', password: 'é'.repeat(37), intent: 'register' }, { email: 'a@example.test', password: 'x', intent: 'other' }])('validates external login data: %j', async body => {
  expect((await password.POST(request(body))).status).toBe(400); expect(state.signIn).not.toHaveBeenCalled(); expect(state.signUp).not.toHaveBeenCalled();
});
it('preserves leading and trailing password spaces', async () => {
  const value = ` ${secret()} `;
  await password.POST(request({ email: 'a@example.test', password: value, intent: 'login' }));
  expect(state.signIn).toHaveBeenCalledWith({ email: 'a@example.test', password: value });
});
it.each(['userId', 'email', 'isAdmin'])('refuses another identity in password changes: %s', async field => {
  state.user = { id: 'a', email: 'a@example.test', email_confirmed_at: '2026-12-03' };
  expect((await password.PATCH(request({ password: secret(), [field]: 'b' }, 'PATCH'))).status).toBe(400); expect(state.update).not.toHaveBeenCalled();
});
it.each(['a', 'b', 'admin'])('updates only the verified account, including %s', async id => {
  state.user = { id, email: `${id}@example.test`, email_confirmed_at: '2026-12-03' };
  state.update.mockResolvedValue({ data: { user: state.user }, error: null });
  const value = secret(); expect((await password.PATCH(request({ password: value }, 'PATCH'))).status).toBe(200);
  expect(state.update).toHaveBeenCalledWith({ password: value });
});
it('requires a verified email session for password changes', async () => {
  expect((await password.PATCH(request({ password: secret() }, 'PATCH'))).status).toBe(401);
  state.user = { id: 'a', email: 'a@example.test', email_confirmed_at: null };
  expect((await password.PATCH(request({ password: secret() }, 'PATCH'))).status).toBe(401); expect(state.update).not.toHaveBeenCalled();
});
it.each(['same_password', 'weak_password', 'reauthentication_needed'])('reports change failures without confirming persistence: %s', async code => {
  state.user = { id: 'a', email: 'a@example.test', email_confirmed_at: '2026-12-03' }; state.update.mockResolvedValue({ error: { code, status: 400 } });
  expect((await password.PATCH(request({ password: secret() }, 'PATCH'))).status).toBe(code === 'reauthentication_needed' ? 401 : 400);
});
it('rejects cross-origin calls and manipulated fields before Auth', async () => {
  expect((await password.POST(request({ email: 'a@example.test', password: secret(), intent: 'login' }, 'POST', 'https://evil.test'))).status).toBe(403);
  expect((await recovery.POST(request({ email: 'a@example.test', redirectTo: 'https://evil.test' }))).status).toBe(400);
  expect(state.signIn).not.toHaveBeenCalled(); expect(state.reset).not.toHaveBeenCalled();
});
it('sends recovery to a fixed callback without creating accounts, even while closed', async () => {
  const response = await recovery.POST(request({ email: 'a@example.test' })); expect(response.status).toBe(200);
  expect(state.reset).toHaveBeenCalledWith('a@example.test', { redirectTo: 'https://game.test/auth/confirm' }); expect(state.signUp).not.toHaveBeenCalled();
  state.reset.mockResolvedValue({ error: { status: 400, code: 'user_not_found' } });
  expect(await (await recovery.POST(request({ email: 'missing@example.test' }))).json()).toEqual(await response.json());
});
it('supports the hosted default recovery email via the SDK PKCE recovery marker', async () => {
  const response = await callback.GET(new Request('https://game.test/auth/callback?code=fixture'));
  expect(response.headers.get('location')).toBe('https://game.test/auth/password');
});
