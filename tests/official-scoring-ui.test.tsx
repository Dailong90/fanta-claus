// @vitest-environment jsdom
import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen} from '@testing-library/react';
import OfficialScoreAdmin from '@/app/admin/OfficialScoreAdmin';
afterEach(()=>{cleanup();vi.unstubAllGlobals();});
it('confirms a saved calculation without showing scores',async()=>{
  vi.stubGlobal('fetch',vi.fn().mockResolvedValue(new Response(JSON.stringify({calculated:true,current:true}))));
  render(<OfficialScoreAdmin initial={{calculated:false,current:false}} canPreview={false}/>);
  fireEvent.click(screen.getByRole('button',{name:'Calcola punteggi'}));
  await screen.findByText('Calcolo completato');
  expect(screen.getByRole('button',{name:'Ricalcola punteggi'})).toBeTruthy();
  expect(screen.queryByText(/punti:/i)).toBeNull();
});
it('reports when saved results no longer match the source data',()=>{
  render(<OfficialScoreAdmin initial={{calculated:true,current:false}} canPreview={false}/>);
  expect(screen.getByText('Da ricalcolare')).toBeTruthy();
});
it('offers the preview only to the authorized administrator',()=>{
  const {rerender}=render(<OfficialScoreAdmin initial={{calculated:true,current:true}} canPreview={false}/>);
  expect(screen.queryByRole('link',{name:'Anteprima risultati'})).toBeNull();
  rerender(<OfficialScoreAdmin initial={{calculated:true,current:true}} canPreview={true}/>);
  expect(screen.getByRole('link',{name:'Anteprima risultati'}).getAttribute('href')).toBe('/admin/fanta/anteprima');
});
