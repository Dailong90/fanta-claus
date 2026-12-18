// @vitest-environment jsdom
import {afterEach,expect,it} from 'vitest';
import {cleanup,fireEvent,render,screen,within} from '@testing-library/react';
import LeaderboardPreview from '@/app/classifica/LeaderboardPreview';

afterEach(cleanup);
it('opens an example team row to reveal its members',()=>{
  render(<LeaderboardPreview preview people={[{id:'sample',firstName:'Sara',lastName:'Prova',avatarId:'elf',points:18}]} teamDetails={{sample:<p>Marco Prova: 5 punti</p>}}/>);
  const row=screen.getByText('Sara Prova').closest('summary');
  expect(row).not.toBeNull();
  const details=row!.closest('details')!;expect(details.open).toBe(false);
  fireEvent.click(row!);expect(details.open).toBe(true);
  expect(within(details).getByText('Marco Prova: 5 punti')).toBeTruthy();
});
