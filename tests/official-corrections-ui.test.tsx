// @vitest-environment jsdom
import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
import StartCorrections from '@/app/admin/StartCorrections';

const state=vi.hoisted(()=>({request:vi.fn(),refresh:vi.fn()}));
vi.mock('@/lib/clientApi',()=>({requestJson:state.request}));
vi.mock('next/navigation',()=>({useRouter:()=>({refresh:state.refresh})}));
afterEach(()=>{cleanup();state.request.mockReset();state.refresh.mockReset();});

it('confirms hiding the results before starting corrections',async()=>{
  state.request.mockResolvedValue({corrections:true});render(<StartCorrections/>);
  fireEvent.click(screen.getByRole('button',{name:'Avvia correzioni'}));
  expect(state.request).not.toHaveBeenCalled();expect(screen.getByRole('dialog')).toBeTruthy();
  fireEvent.click(screen.getAllByRole('button',{name:'Avvia correzioni'}).at(-1)!);
  await waitFor(()=>expect(state.refresh).toHaveBeenCalledOnce());expect(state.request).toHaveBeenCalledOnce();
});
