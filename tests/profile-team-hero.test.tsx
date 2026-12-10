// @vitest-environment jsdom
import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen} from '@testing-library/react';
import ProfileTeamHeader from '@/app/profilo/ProfileTeamHeader';
import type {FormationData} from '@/components/team-album/TeamFormation';
import {fantaFixture,fantaId} from './fanta-fixture';
vi.mock('@/components/MainNavbar/MainNavbar',()=>({default:({variant}:{variant:string})=><nav data-variant={variant}>Menu</nav>}));
afterEach(cleanup);
function formation(members:string[]=[],captainId:string|null=null):FormationData{
  const sim=fantaFixture();return{participants:sim.participants,members,captainId,now:sim.now,closesAt:sim.teamClosesAt};
}
it.each([{members:[]},{members:[fantaId(2),fantaId(3)]},{members:Array.from({length:7},(_,i)=>fantaId(i+2))}])('shows seven empty slots and create until the team has a valid captain: $members',({members})=>{
  render(<ProfileTeamHeader formation={formation(members)} locked={false}><main>Profilo</main></ProfileTeamHeader>);
  expect(document.querySelectorAll('[data-profile-formation] [data-empty="true"]')).toHaveLength(7);
  expect(screen.getByRole('link',{name:'Crea squadra'}).getAttribute('href')).toBe('/profilo/squadra');
  expect(screen.queryByRole('link',{name:'Modifica squadra'})).toBeNull();
  expect(document.querySelector('[data-variant="team"]')).not.toBeNull();
});
it('shows the saved seven players and edit, with no second action in the profile body',()=>{
  render(<ProfileTeamHeader formation={formation(Array.from({length:7},(_,i)=>fantaId(i+2)),fantaId(3))} locked={false}><main>Profilo</main></ProfileTeamHeader>);
  expect(document.querySelectorAll('[data-profile-formation] [data-cast-id]')).toHaveLength(7);
  expect(document.querySelectorAll('[data-profile-formation] [data-empty="true"]')).toHaveLength(0);
  expect(screen.getAllByRole('link',{name:'Modifica squadra'})).toHaveLength(1);
  expect(screen.queryByRole('link',{name:'Crea squadra'})).toBeNull();
});
it('keeps the existing deadline lock on the profile action',()=>{
  render(<ProfileTeamHeader formation={formation()} locked><main>Profilo</main></ProfileTeamHeader>);
  expect(screen.getByRole('link',{name:'Crea squadra'}).getAttribute('aria-disabled')).toBe('true');
  const rules=screen.getByRole('link',{name:'Regole'});
  expect(rules.getAttribute('href')).toBe('/profilo/regole');
  expect(rules.getAttribute('aria-disabled')).toBeNull();
});
it('reveals signed member points and total only after discovery, keeping the captain and focusing the result',()=>{
  const members=Array.from({length:7},(_,i)=>fantaId(i+2));
  const values=[22.5,10,-7,5,-3,0,12];
  render(<ProfileTeamHeader formation={formation(members,members[0])} locked result={{members:members.map((id,i)=>({id,points:values[i]})),total:39.5}}><main>Profilo</main></ProfileTeamHeader>);
  expect(screen.queryByRole('link',{name:'Regole'})).toBeNull();
  expect(screen.queryByRole('link',{name:'Modifica squadra'})).toBeNull();
  expect(screen.queryByText('Modificabile fino a')).toBeNull();
  expect(document.querySelectorAll('[data-member-score]')).toHaveLength(0);
  expect(screen.queryByLabelText('Punteggio totale')).toBeNull();
  expect(screen.queryByRole('link',{name:'Vai alla classifica'})).toBeNull();
  fireEvent.click(screen.getByRole('button',{name:'Scopri punteggio'}));
  expect(document.querySelectorAll('[data-member-score]')).toHaveLength(7);
  expect(screen.getByRole('img',{name:'Persona 2 Prova, capitano: +22,5 punti'})).toBeTruthy();
  expect(screen.getByRole('img',{name:'Persona 4 Prova: -7 punti'})).toBeTruthy();
  expect(screen.getByRole('img',{name:'Persona 7 Prova: 0 punti'})).toBeTruthy();
  expect(document.querySelector('[data-cast-id="'+members[0]+'"]')?.textContent).toContain('C+22,5');
  const total=screen.getByLabelText('Punteggio totale');
  expect(total.textContent).toBe('39,5punti totali');expect(document.activeElement).toBe(total);
  expect(screen.getByRole('link',{name:'Vai alla classifica'}).getAttribute('href')).toBe('/classifica');
  expect(screen.queryByRole('button',{name:'Scopri punteggio'})).toBeNull();
});
it.each([[-12.5,'-12,5'],[0,'0']])('shows a negative or zero total without a positive sign: %s',(total,label)=>{
  render(<ProfileTeamHeader formation={formation()} locked result={{members:[],total}}><main>Profilo</main></ProfileTeamHeader>);
  fireEvent.click(screen.getByRole('button',{name:'Scopri punteggio'}));
  expect(screen.getByLabelText('Punteggio totale').textContent).toBe(label+'punti totali');
});
