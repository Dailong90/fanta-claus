// @vitest-environment jsdom
import {afterEach,expect,it,vi} from 'vitest';
import {act,cleanup,render,screen} from '@testing-library/react';
import GiftDeliveryCountdown from '@/components/secret-santa/GiftDeliveryCountdown';
afterEach(()=>{cleanup();vi.useRealTimers();});
it('does not invent a date when the deadline has not been chosen',()=>{
  render(<GiftDeliveryCountdown deadline={null}/>);
  expect(screen.getByLabelText('Scadenza non impostata')).not.toBeNull();
  expect(document.querySelector('time')).toBeNull();expect(Array.from(document.querySelectorAll('dd')).map(el=>el.textContent)).toEqual(['—','—','—']);
});
it('counts down to the actual timestamp, displays Rome time and stops at zero',async()=>{
  vi.useFakeTimers();vi.setSystemTime(new Date('2026-12-10T12:00:00Z'));render(<GiftDeliveryCountdown deadline="2026-12-11T13:02:03Z"/>);
  await act(async()=>{await vi.advanceTimersByTimeAsync(0);});
  expect(Array.from(document.querySelectorAll('dt')).map(el=>el.textContent)).toEqual(['g','h','m']);
  expect(Array.from(document.querySelectorAll('dd')).map(el=>el.textContent)).toEqual(['01','01','02']);
  expect(document.querySelector('time')?.textContent).toContain('14:02');
  await act(async()=>{await vi.advanceTimersByTimeAsync(4000);});expect(Array.from(document.querySelectorAll('dd')).map(el=>el.textContent)).toEqual(['01','01','01']);
});
it('shows zero after the deadline without affecting the letter or game state',async()=>{
  vi.useFakeTimers();vi.setSystemTime(new Date('2026-12-12T12:00:00Z'));render(<GiftDeliveryCountdown deadline="2026-12-11T13:02:03Z"/>);
  await act(async()=>{await vi.advanceTimersByTimeAsync(0);});expect(Array.from(document.querySelectorAll('dd')).map(el=>el.textContent)).toEqual(['00','00','00']);
});
it('anchors to the server clock even when the device date is wrong and respects frozen simulation time',async()=>{
  vi.useFakeTimers();vi.setSystemTime(new Date('2030-01-01T00:00:00Z'));const view=render(<GiftDeliveryCountdown deadline="2026-12-11T12:00:00Z" clock={{now:'2026-12-10T12:00:00Z',frozen:true}}/>);
  await act(async()=>{await vi.advanceTimersByTimeAsync(5000);});expect(Array.from(document.querySelectorAll('dd')).map(el=>el.textContent)).toEqual(['01','00','00']);view.unmount();
  render(<GiftDeliveryCountdown deadline="2026-12-11T12:00:00Z" clock={{now:'2026-12-10T12:00:00Z',frozen:false}}/>);await act(async()=>{await vi.advanceTimersByTimeAsync(2000);});expect(Array.from(document.querySelectorAll('dd')).map(el=>el.textContent)).toEqual(['00','23','59']);
});
