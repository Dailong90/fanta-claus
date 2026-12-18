// @vitest-environment jsdom
import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
import PublishResults from '@/app/admin/fanta/anteprima/PublishResults';

const state=vi.hoisted(()=>({request:vi.fn(),refresh:vi.fn()}));
vi.mock('@/lib/clientApi',()=>({requestJson:state.request}));
vi.mock('next/navigation',()=>({useRouter:()=>({refresh:state.refresh})}));
afterEach(()=>{cleanup();state.request.mockReset();state.refresh.mockReset();});

it('asks for confirmation before publishing and refreshes after success',async()=>{
  state.request.mockResolvedValue({published:true});render(<PublishResults published={false}/>);
  fireEvent.click(screen.getByRole('button',{name:'Pubblica risultati'}));
  expect(state.request).not.toHaveBeenCalled();expect(screen.getByRole('dialog')).toBeTruthy();
  fireEvent.click(screen.getByRole('button',{name:'Pubblica'}));
  await waitFor(()=>expect(state.refresh).toHaveBeenCalledOnce());
  expect(state.request).toHaveBeenCalledOnce();
});
it('does not offer publication again once published',()=>{
  render(<PublishResults published={true}/>);expect(screen.getByText('Risultati pubblicati')).toBeTruthy();
  expect(screen.queryByRole('button',{name:'Pubblica risultati'})).toBeNull();
});
