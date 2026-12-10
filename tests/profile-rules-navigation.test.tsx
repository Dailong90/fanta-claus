// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import ProfileRulesView from '@/app/profilo/ProfileRulesView';

vi.mock('next/navigation', async () => {
  const { useSyncExternalStore } = await import('react');
  return { usePathname: () => useSyncExternalStore(
    listener => { window.addEventListener('popstate', listener); return () => window.removeEventListener('popstate', listener); },
    () => window.location.pathname,
  ) };
});

beforeEach(() => {
  window.history.replaceState(null, '', '/profilo');
  const push = window.history.pushState.bind(window.history);
  vi.spyOn(window.history, 'pushState').mockImplementation((...args) => {
    push(...args);
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

function Profile() {
  const [value, setValue] = useState('');
  return <main><a href="/profilo/regole">Regole</a><a href="/profilo/squadra">Squadra</a><input aria-label="Dato del profilo" value={value} onChange={event => setValue(event.target.value)}/></main>;
}
function view() {
  return render(<ProfileRulesView rules={<main><h1 tabIndex={-1}>Regole Fanta Claus</h1><a href="/profilo">Profilo</a><a href="/profilo">Torna al profilo</a></main>}><Profile/></ProfileRulesView>);
}

it('opens and closes rules without a server navigation, preserving profile state and focus', () => {
  view();
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'conservato' } });
  expect(fireEvent.click(screen.getByRole('link', { name: 'Regole' }))).toBe(false);
  expect(window.location.pathname).toBe('/profilo/regole');
  expect(screen.getByRole('heading', { name: 'Regole Fanta Claus' })).toBe(document.activeElement);
  expect(screen.queryByRole('textbox')).toBeNull();
  expect(fireEvent.click(screen.getByRole('link', { name: 'Torna al profilo' }))).toBe(false);
  expect(window.location.pathname).toBe('/profilo');
  expect((screen.getByRole('textbox') as HTMLInputElement).value).toBe('conservato');
  expect(screen.getByRole('link', { name: 'Regole' })).toBe(document.activeElement);
});

it('also supports the top return link and browser back/forward', () => {
  view();
  fireEvent.click(screen.getByRole('link', { name: 'Regole' }));
  fireEvent.click(screen.getByRole('link', { name: 'Profilo' }));
  expect(window.location.pathname).toBe('/profilo');
  act(() => { window.history.replaceState(null, '', '/profilo/regole'); window.dispatchEvent(new PopStateEvent('popstate')); });
  expect(screen.getByRole('heading')).not.toBeNull();
  act(() => { window.history.replaceState(null, '', '/profilo'); window.dispatchEvent(new PopStateEvent('popstate')); });
  expect(screen.getByRole('textbox')).not.toBeNull();
});

it('leaves other routes and modified clicks to normal link navigation', () => {
  view();
  expect(fireEvent.click(screen.getByRole('link', { name: 'Squadra' }))).toBe(true);
  expect(fireEvent.click(screen.getByRole('link', { name: 'Regole' }), { ctrlKey: true })).toBe(true);
  expect(fireEvent.click(screen.getByRole('link', { name: 'Regole' }), { button: 1 })).toBe(true);
  expect(window.history.pushState).not.toHaveBeenCalled();
});
