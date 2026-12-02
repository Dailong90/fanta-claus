import { describe, expect, it, vi } from 'vitest';
import { checkSupabase } from '../scripts/check-supabase.mjs';

function fixture(overrides: Record<string, { status?: number; data?: unknown }> = {}) {
  vi.stubEnv('SUPABASE_URL', 'https://project.supabase.co');
  vi.stubEnv('SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_fixture');
  const defaults: Record<string, { status?: number; data: unknown }> = {
    '/auth/v1/settings': { data: { external: { email: true }, mailer_autoconfirm: false } },
    '/rest/v1/rpc/edition_status': { data: { editionId: 2026, active: false, registrationsOpen: false } },
    '/rest/v1/rpc/my_account': { status: 401, data: { code: '42501' } },
    '/rest/v1/rpc/list_simulations': { status: 401, data: { code: '42501' } },
  };
  const fetchImpl = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
    expect(init?.method).toBe('GET');
    expect(init?.body).toBeUndefined();
    expect(init?.redirect).toBe('error');
    const path = new URL(String(input)).pathname;
    const result = overrides[path] ?? defaults[path];
    if (!result) throw new Error('Unexpected endpoint');
    return new Response(JSON.stringify(result.data), { status: result.status ?? 200 });
  });
  const write = vi.fn();
  return { fetchImpl, write };
}

describe('read-only Supabase connection check', () => {
  it('accepts the cloud API without login, email or writes and omits the key from output', async () => {
    const options = fixture();
    await expect(checkSupabase(options)).resolves.toMatchObject({ editionId: 2026, active: false });
    expect(options.fetchImpl).toHaveBeenCalledTimes(4);
    const [, request] = options.fetchImpl.mock.calls[1];
    expect(request?.headers).toMatchObject({ apikey: 'sb_publishable_fixture', 'Accept-Profile': 'fc_api' });
    expect(JSON.stringify(options.write.mock.calls)).not.toContain('sb_publishable_fixture');
  });
  it.each(['', 'sb_secret_fixture', 'replace-with-project-publishable-key'])('refuses missing, privileged or placeholder keys before network: %s', async key => {
    const options = fixture(); vi.stubEnv('SUPABASE_PUBLISHABLE_KEY', key);
    await expect(checkSupabase(options)).rejects.toThrow();
    expect(options.fetchImpl).not.toHaveBeenCalled();
  });
  it.each([
    { status: 401, data: { code: 'invalid_key' }, message: /chiave pubblica rifiutata/ },
    { status: 406, data: { code: 'PGRST106' }, message: /fc_api non esposto/ },
    { status: 404, data: { code: 'PGRST202' }, message: /API 2026 assente/ },
  ])('distinguishes invalid credentials, unexposed schema and missing migrations: $status', async ({ status, data, message }) => {
    const options = fixture({ '/rest/v1/rpc/edition_status': { status, data } });
    await expect(checkSupabase(options)).rejects.toThrow(message);
  });
  it('rejects an incompatible edition and a local fixture on the cloud', async () => {
    for (const data of [{ editionId: 2025 }, { editionId: 2026, active: false, registrationsOpen: true, localRehearsal: true }]) {
      await expect(checkSupabase(fixture({ '/rest/v1/rpc/edition_status': { data } }))).rejects.toThrow();
    }
  });
  it.each(['my_account', 'list_simulations'])('reports anonymous access to %s without printing private data', async rpc => {
    const options = fixture({ [`/rest/v1/rpc/${rpc}`]: { data: { private: 'must-not-be-printed' } } });
    await expect(checkSupabase(options)).rejects.toThrow(/Accesso anonimo inatteso/);
    expect(JSON.stringify(options.write.mock.calls)).not.toContain('must-not-be-printed');
  });
  it('does not treat a missing protected RPC as a successful access denial', async () => {
    const options = fixture({ '/rest/v1/rpc/list_simulations': { status: 404, data: { code: 'PGRST202' } } });
    await expect(checkSupabase(options)).rejects.toThrow(/API 2026 assente/);
  });
  it('requires verified email authentication', async () => {
    const options = fixture({ '/auth/v1/settings': { data: { external: { email: true }, mailer_autoconfirm: true } } });
    await expect(checkSupabase(options)).rejects.toThrow(/conferma email/);
    expect(options.fetchImpl).toHaveBeenCalledTimes(1);
  });
  it('redacts raw network errors', async () => {
    const options = fixture();
    options.fetchImpl.mockRejectedValue(new Error('sensitive-error-with-token'));
    await expect(checkSupabase(options)).rejects.toThrow(/^Connessione Supabase non riuscita:/);
    expect(JSON.stringify(options.write.mock.calls)).not.toContain('sensitive-error-with-token');
  });
});
