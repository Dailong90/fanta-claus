import { beforeEach, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { ApiError } from '@/lib/api';

const state = vi.hoisted(() => ({ account: null as null | { userId: string; isAdmin: boolean }, rpc: vi.fn() }));
vi.mock('server-only', () => ({}));
vi.mock('@/lib/auth', () => ({ currentAccount: async () => state.account }));
vi.mock('@/lib/fanta-official', () => ({ officialFantaRpc: state.rpc }));
vi.mock('next/navigation', () => ({ redirect: (url: string) => { throw new Error(`redirect:${url}`); } }));
import SecretSantaAdminPage from '@/app/admin/secret-santa/page';

const owner = 'c673253e-8eff-47da-a031-f24dfc976202';
beforeEach(() => { state.account = { userId: owner, isAdmin: true }; state.rpc.mockReset(); });

it('redirects anonymous users and rejects other admins before requesting any pairs', async () => {
  state.account = null;
  await expect(SecretSantaAdminPage()).rejects.toThrow('redirect:/login');
  state.account = { userId: '00000000-0000-0000-0000-000000000001', isAdmin: true };
  await expect(SecretSantaAdminPage()).rejects.toThrow('redirect:/profilo');
  state.account = { userId: owner, isAdmin: false };
  await expect(SecretSantaAdminPage()).rejects.toThrow('redirect:/profilo');
  expect(state.rpc).not.toHaveBeenCalled();
});

it('shows no pairs when registrations are incomplete', async () => {
  state.rpc.mockRejectedValue(new ApiError(409, 'Operazione non disponibile.'));
  const html = renderToStaticMarkup(await SecretSantaAdminPage());
  expect(html).toContain('Registrazioni non ancora complete.');
  expect(html).not.toContain('Donatore');
});

it('renders giver and recipient only after the protected RPC returns them', async () => {
  state.rpc.mockResolvedValue([{ giver: { firstName: 'Luca', lastName: 'Rossi' }, recipient: { firstName: 'Anna', lastName: 'Verdi' } }]);
  const html = renderToStaticMarkup(await SecretSantaAdminPage());
  expect(state.rpc).toHaveBeenCalledWith('fanta_official_secret_santa_admin_reveal');
  expect(html).toContain('Donatore'); expect(html).toContain('Luca'); expect(html).toContain('Rossi');
  expect(html).toContain('Destinatario'); expect(html).toContain('Anna'); expect(html).toContain('Verdi');
});

it('does not interpret a server failure as an incomplete registry', async () => {
  state.rpc.mockRejectedValue(new ApiError(503, 'Errore'));
  await expect(SecretSantaAdminPage()).rejects.toThrow('Errore');
});
