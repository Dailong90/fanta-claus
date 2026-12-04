// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }) }));
import PasswordLoginForm from '@/app/login/PasswordLoginForm';
import PasswordRecoveryForm from '@/app/login/PasswordRecoveryForm';
import PasswordForm from '@/app/auth/password/PasswordForm';
vi.setConfig({ testTimeout: 15000 });
afterEach(cleanup);
it('offers password manager fields, optional Magic Link and recovery without reopening registration', () => {
  render(<PasswordLoginForm registrationsOpen={false}/>);
  expect(screen.getByLabelText(/^Email/).getAttribute('autocomplete')).toBe('username');
  expect(screen.getByLabelText(/^Password/).getAttribute('autocomplete')).toBe('current-password');
  expect((screen.getByLabelText('Crea un nuovo account') as HTMLInputElement).disabled).toBe(true);
  expect(screen.getByRole('link', {name:'Password dimenticata?'}).getAttribute('href')).toBe('/login?mode=recovery');
  expect(screen.getByRole('link', {name:'Accedi con un link via email'}).getAttribute('href')).toBe('/login?method=link');
});
it('shows login failures, releases the form and permits retry', async () => {
  const fetcher=vi.fn().mockResolvedValue(new Response(JSON.stringify({error:'Email o password non valide.'}),{status:401})); vi.stubGlobal('fetch',fetcher);
  render(<PasswordLoginForm registrationsOpen={false}/>);
  fireEvent.change(screen.getByLabelText(/^Email/),{target:{value:'a@example.test'}}); fireEvent.change(screen.getByLabelText(/^Password/),{target:{value:'fixture-only-value'}});
  fireEvent.click(screen.getByRole('button',{name:'Accedi'})); await screen.findByText('Email o password non valide.');
  expect((screen.getByRole('button',{name:'Accedi'}) as HTMLButtonElement).disabled).toBe(false);
  fireEvent.click(screen.getByRole('button',{name:'Accedi'})); await waitFor(()=>expect(fetcher).toHaveBeenCalledTimes(2));
});
it('signup success asks for email verification only after persistence', async () => {
  const fetcher=vi.fn().mockResolvedValue(new Response(JSON.stringify({ok:true,checkEmail:true})));vi.stubGlobal('fetch',fetcher);
  render(<PasswordLoginForm registrationsOpen register/>);
  expect(screen.getByLabelText(/^Password/).getAttribute('autocomplete')).toBe('new-password');
  fireEvent.change(screen.getByLabelText(/^Email/),{target:{value:'a@example.test'}}); fireEvent.change(screen.getByLabelText(/^Password/),{target:{value:'fixture-only-value'}});
  fireEvent.click(screen.getByRole('button',{name:'Crea account'})); await screen.findByText('Controlla l’email per confermare il tuo account.');
  expect(JSON.parse(fetcher.mock.calls[0][1].body).intent).toBe('register');
});
it('does not send mismatching passwords or claim success before the update completes', async () => {
  let finish:(response:Response)=>void=()=>undefined;
  const fetcher=vi.fn().mockImplementation(()=>new Promise<Response>(resolve=>{finish=resolve;}));vi.stubGlobal('fetch',fetcher);
  render(<PasswordForm email="a@example.test"/>);
  fireEvent.change(screen.getByLabelText(/^Nuova password/),{target:{value:'fixture-only-value'}});fireEvent.change(screen.getByLabelText(/^Conferma password/),{target:{value:'other-fixture-value'}});
  fireEvent.click(screen.getByRole('button',{name:'Salva password'}));await screen.findByText('Le password non coincidono.');expect(fetcher).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText(/^Conferma password/),{target:{value:'fixture-only-value'}});fireEvent.click(screen.getByRole('button',{name:'Salva password'}));
  expect(screen.queryByText('Password salvata.')).toBeNull();
  await act(async()=>finish(new Response(JSON.stringify({ok:true}))));await screen.findByText('Password salvata.');expect(fetcher).toHaveBeenCalledTimes(1);
});
it('recovery sends only the email and offers a return to login', async () => {
  const fetcher=vi.fn().mockResolvedValue(new Response(JSON.stringify({ok:true,message:'Se l’indirizzo è abilitato, riceverai un link per impostare la password.'})));vi.stubGlobal('fetch',fetcher);
  render(<PasswordRecoveryForm/>);fireEvent.change(screen.getByLabelText(/^Email/),{target:{value:'a@example.test'}});fireEvent.click(screen.getByRole('button',{name:'Invia link per la password'}));
  await screen.findByRole('status');expect(fetcher.mock.calls[0][0]).toBe('/api/auth/password-reset');expect(JSON.parse(fetcher.mock.calls[0][1].body)).toEqual({email:'a@example.test'});
  expect(screen.getByRole('link',{name:'Torna all’accesso'}).getAttribute('href')).toBe('/login');
});
