// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
const animation = vi.hoisted(() => ({ load: vi.fn(), play: vi.fn(), stop: vi.fn(), destroy: vi.fn() }));
vi.mock('lottie-web/build/player/lottie_light', () => ({ default: { loadAnimation: animation.load } }));
import SecretSantaHome from '@/components/secret-santa/SecretSantaHome';
import GiftAnimation from '@/components/secret-santa/GiftAnimation';
import type { SharedGame } from '@/lib/invitation-contracts';
const id = '85000000-0000-0000-0000-000000000001';
const initial: SharedGame = { id, name: 'Secret Santa 2026', phase: 'ready', revealed: false };
const endpoint = '/api/profile/secret-santa-home', profileHref = '/profilo#secret-santa';
let reduced = false;
const motion = { get matches() { return reduced; }, addEventListener: vi.fn(), removeEventListener: vi.fn() };
beforeEach(() => {
  reduced = false; vi.clearAllMocks();
  vi.stubGlobal('matchMedia', vi.fn(() => motion));
  vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})));
  animation.load.mockImplementation(() => ({
    totalFrames: 38,
    addEventListener: (name: string, callback: () => void) => { if (name === 'DOMLoaded') callback(); },
    play: animation.play, goToAndStop: animation.stop, destroy: animation.destroy,
  }));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
it.each(['waiting_draw', 'waiting_unlock'] as const)('preserves %s without Gift or a premature game announcement', async phase => {
  render(<SecretSantaHome initial={{ ...initial, phase }} endpoint={endpoint} profileHref={profileHref}/>);
  expect(screen.getByRole('status').textContent).toContain(phase === 'waiting_draw' ? 'In attesa dell’estrazione' : 'In attesa dello sblocco');
  expect(screen.queryByText('Il Fanta Claus sta arrivando!')).toBeNull();
  expect(screen.getByRole('link', { name: 'Vai al profilo' }).getAttribute('href')).toBe(profileHref);
  expect(animation.load).not.toHaveBeenCalled();
});
it('shows Gift and approved copy only after unlock, with the existing personal profile link', async () => {
  render(<SecretSantaHome initial={initial} endpoint={endpoint} profileHref={profileHref}/>);
  expect(screen.getByRole('heading', { name: 'L’estrazione è fatta!' })).toBeTruthy();
  expect(screen.getByText('Scopri a chi farai il regalo e custodisci il segreto.')).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Scopri nel profilo' }).getAttribute('href')).toBe(profileHref);
  expect(screen.getByText(/regali che faranno/)).toBeTruthy(); expect(document.body.textContent).not.toMatch(/riceveranno|7 colleghi|capitano/);
  await waitFor(() => expect(animation.load).toHaveBeenCalledOnce());
  expect(animation.load.mock.calls[0][0]).toMatchObject({ path: '/assets/animation/Gift.json', loop: true, autoplay: false });
  expect(animation.load.mock.calls[0][0].container.getAttribute('aria-hidden')).toBe('true');
});
it('keeps the same Gift mounted when a persisted personal reveal changes the welcome message', async () => {
  let revealed = false;
  const fetcher = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(async () => new Response(JSON.stringify({ ...initial, revealed })));
  vi.stubGlobal('fetch', fetcher);
  render(<SecretSantaHome initial={initial} endpoint={endpoint} profileHref={profileHref}/>);
  await waitFor(() => expect(animation.load).toHaveBeenCalledOnce());
  await waitFor(() => expect(fetcher).toHaveBeenCalled()); const container = animation.load.mock.calls[0][0].container;
  revealed = true; fireEvent(window, new Event('focus'));
  await screen.findByRole('heading', { name: 'Ora tocca a te!' });
  expect(screen.getByText('Prepara il regalo con cura e tieni il nome per te.')).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Vai al profilo' }).getAttribute('href')).toBe(profileHref);
  expect(document.body.contains(container)).toBe(true); expect(animation.load).toHaveBeenCalledOnce(); expect(animation.destroy).not.toHaveBeenCalled();
  expect(fetcher.mock.calls.every(([url, init]) => url === endpoint && !init?.method)).toBe(true);
  expect(screen.getByText(/regali che faranno/)).toBeTruthy();
});
it('does not unlock the home when refresh fails', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ error: 'Caricamento non riuscito.' }), { status: 503 })));
  render(<SecretSantaHome initial={{ ...initial, phase: 'waiting_unlock' }} endpoint={endpoint} profileHref={profileHref}/>);
  await screen.findByRole('alert'); expect(animation.load).not.toHaveBeenCalled();
  expect(screen.queryByRole('link', { name: 'Scopri nel profilo' })).toBeNull();
});
it('respects reduced motion, reacts to a changed preference and cleans up the player', async () => {
  reduced = true;
  const view = render(<GiftAnimation variant="home"/>);
  await waitFor(() => expect(animation.stop).toHaveBeenCalledWith(37, true)); expect(animation.play).not.toHaveBeenCalled();
  const listener = motion.addEventListener.mock.calls[0][1] as () => void;
  reduced = false; act(listener); expect(animation.play).toHaveBeenCalledOnce();
  view.unmount(); expect(animation.destroy).toHaveBeenCalledOnce();
  expect(motion.removeEventListener).toHaveBeenCalledWith('change', listener);
});
it('keeps the existing Groovy animation in the profile', async () => {
  render(<GiftAnimation/>); await waitFor(() => expect(animation.load).toHaveBeenCalledOnce());
  expect(animation.load.mock.calls[0][0].path).toBe('/assets/animation/Groovy%20gift.json');
});
it('keeps approved text and navigation usable when the decorative player fails', async () => {
  animation.load.mockImplementation(() => { throw new Error('Unavailable decoration'); });
  render(<SecretSantaHome initial={{ ...initial, revealed: true }} endpoint={endpoint} profileHref={profileHref}/>);
  await waitFor(() => expect(animation.load).toHaveBeenCalled());
  expect(screen.getByRole('link', { name: 'Vai al profilo' }).getAttribute('href')).toBe(profileHref);
  expect(screen.getByRole('heading', { name: 'Ora tocca a te!' })).toBeTruthy();
});
it('uses the original lettering above the official participant delivery countdown', () => {
  const delivery={gameId:id,revision:1,deadline:'2026-12-24T15:00:00Z',now:'2026-12-11T12:00:00Z',frozen:false};
  render(<SecretSantaHome initial={{...initial,revealed:true}} endpoint={endpoint} profileHref={profileHref} delivery={delivery}/>);
  const title=screen.getByRole('heading',{name:'Secret Santa'});
  const countdown=screen.getByRole('heading',{name:'Regalo sotto l’albero entro'});
  expect(title.compareDocumentPosition(countdown)&Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(screen.getByRole('link',{name:'Vai al profilo'})).toBeTruthy();
  expect(screen.queryByRole('heading',{name:'Secret Santa 2026'})).toBeNull();
  expect(screen.queryByRole('heading',{name:'Ora tocca a te!'})).toBeNull();
  expect(screen.queryByText('Prepara il regalo con cura e tieni il nome per te.')).toBeNull();
  expect(screen.getByRole('heading',{name:'Il Fanta Claus sta arrivando!'})).toBeTruthy();
  expect(document.querySelector('img[src*="home-cards.webp"]')).not.toBeNull();
});
