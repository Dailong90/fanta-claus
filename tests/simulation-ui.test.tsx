// @vitest-environment jsdom
import { cleanup,fireEvent,render,screen,waitFor } from '@testing-library/react';
import { afterEach,beforeEach,expect,it,vi } from 'vitest';
const state=vi.hoisted(()=>({ push:vi.fn(),request:vi.fn() }));
vi.mock('next/navigation',()=>({ useRouter:()=>({ push:state.push }) }));
vi.mock('@/lib/clientApi',()=>({ requestJson:(...args:unknown[])=>state.request(...args) }));
import SimulationList from '@/app/admin/simulazioni/SimulationList';
beforeEach(()=>{ state.push.mockReset();state.request.mockReset(); });
afterEach(cleanup);
it('allows another creation after confirmed persistence even when navigation preserves the list',async()=>{
  state.request.mockResolvedValue({ id:'fixture-id',name:'First',createdAt:'2026-11-20T12:00:00Z' });
  render(<SimulationList initial={[]} />);fireEvent.change(screen.getByLabelText(/^Nome simulazione/),{target:{value:'First'}});
  fireEvent.click(screen.getByRole('button',{name:'Crea simulazione'}));
  await waitFor(()=>expect(state.push).toHaveBeenCalledWith('/admin/simulazioni/fixture-id'));
  expect(JSON.parse(state.request.mock.calls[0][2].body)).toEqual({name:'First',participate:true});
  expect(screen.getByRole('link',{name:'First'})).toBeTruthy();
  fireEvent.change(screen.getByLabelText(/^Nome simulazione/),{target:{value:'Second'}});
  expect((screen.getByRole('button',{name:'Crea simulazione'}) as HTMLButtonElement).disabled).toBe(false);
});
it('keeps the existing fictional-only creation available',async()=>{
  state.request.mockResolvedValue({id:'fixture-id',name:'Fictional',createdAt:'2026-11-20T12:00:00Z'});
  render(<SimulationList initial={[]}/>);
  fireEvent.change(screen.getByLabelText(/^Nome simulazione/),{target:{value:'Fictional'}});
  fireEvent.click(screen.getByLabelText('Partecipo anch’io'));
  fireEvent.click(screen.getByRole('button',{name:'Crea simulazione'}));
  await waitFor(()=>expect(state.push).toHaveBeenCalled());
  expect(JSON.parse(state.request.mock.calls[0][2].body)).toEqual({name:'Fictional',participate:false});
});
it('keeps a failed creation editable without showing a persisted simulation',async()=>{
  state.request.mockRejectedValue(new Error('Salvataggio rifiutato'));
  render(<SimulationList initial={[]} />);fireEvent.change(screen.getByLabelText(/^Nome simulazione/),{target:{value:'Failed'}});
  fireEvent.click(screen.getByRole('button',{name:'Crea simulazione'}));
  await screen.findByText('Salvataggio rifiutato');expect(state.push).not.toHaveBeenCalled();expect(screen.queryByRole('link',{name:'Failed'})).toBeNull();
  expect((screen.getByRole('button',{name:'Crea simulazione'}) as HTMLButtonElement).disabled).toBe(false);
});
