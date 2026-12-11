// @vitest-environment jsdom
import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
import FantaEditor from '@/app/admin/fanta/[id]/FantaEditor';
import {FANTA_PHASES} from '@/lib/fanta-contracts';
import {fantaFixture} from './fanta-fixture';
vi.mock('next/navigation',()=>({useRouter:()=>({replace:vi.fn(),refresh:vi.fn()})}));
beforeEach(()=>vi.clearAllMocks());
afterEach(()=>{cleanup();vi.unstubAllGlobals();});

it.each(['closed','published'] as const)('can reopen a %s trial, acknowledges persistence and blocks edits while saving',async phase=>{
  const sim={...fantaFixture(),phase};let finish:(response:Response)=>void=()=>{};
  const fetcher=vi.fn().mockImplementation(()=>new Promise<Response>(resolve=>{finish=resolve}));vi.stubGlobal('fetch',fetcher);
  render(<FantaEditor initial={sim} votingPreview/>);
  const field=screen.getByRole('combobox',{name:'Fase'});
  expect(field.getAttribute('aria-disabled')).not.toBe('true');
  fireEvent.mouseDown(field);fireEvent.click(screen.getByRole('option',{name:FANTA_PHASES.votes}));
  await waitFor(()=>expect(fetcher).toHaveBeenCalledTimes(1));
  expect(JSON.parse(fetcher.mock.calls[0][1].body)).toEqual({revision:0,action:'phase',payload:{phase:'votes'}});
  expect(field.textContent).toContain(FANTA_PHASES[phase]);
  expect(field.getAttribute('aria-disabled')).toBe('true');
  finish(new Response(JSON.stringify({...sim,revision:1,phase:'votes',votingUnlocked:true})));
  await screen.findByText('Salvato.');expect(field.textContent).toContain(FANTA_PHASES.votes);
  expect(field.getAttribute('aria-disabled')).not.toBe('true');
});
it('preserves the published edit lock while allowing the personal phase selector',()=>{
  render(<FantaEditor initial={{...fantaFixture(),phase:'published'}} votingPreview/>);
  expect((screen.getByRole('button',{name:'Genera squadre'}) as HTMLButtonElement).disabled).toBe(true);
  expect(screen.getByRole('combobox',{name:'Fase'}).getAttribute('aria-disabled')).not.toBe('true');
});
it('freezes the phase selector after a conflict until the actual state is reloaded',async()=>{
  const sim=fantaFixture();const fetcher=vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({error:'Stato cambiato.'}),{status:409})).mockResolvedValueOnce(new Response(JSON.stringify({...sim,revision:2,phase:'closed'})));vi.stubGlobal('fetch',fetcher);
  render(<FantaEditor initial={sim} votingPreview/>);
  const field=screen.getByRole('combobox',{name:'Fase'});
  fireEvent.mouseDown(field);fireEvent.click(screen.getByRole('option',{name:FANTA_PHASES.votes}));
  await screen.findByText('Stato cambiato.');expect(field.getAttribute('aria-disabled')).toBe('true');
  fireEvent.click(screen.getAllByRole('button',{name:'Aggiorna'})[0]);
  await screen.findByText('Stato aggiornato.');expect(field.getAttribute('aria-disabled')).not.toBe('true');
  expect(field.textContent).toContain(FANTA_PHASES.closed);expect(fetcher).toHaveBeenCalledTimes(2);
});
it('preserves the controls for other admins',()=>{
  render(<FantaEditor initial={fantaFixture()}/>);
  expect(screen.queryByRole('combobox',{name:'Fase'})).toBeNull();
  expect(screen.getByRole('button',{name:'Chiudi squadre'})).toBeTruthy();
  expect(screen.getByRole('button',{name:'Chiudi votazioni'})).toBeTruthy();
});
