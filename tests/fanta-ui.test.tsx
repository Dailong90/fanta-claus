// @vitest-environment jsdom
import { afterEach,beforeEach,expect,it,vi } from 'vitest';
import { cleanup,fireEvent,render,screen,waitFor } from '@testing-library/react';
import { fantaFixture,fantaId } from './fanta-fixture';
const navigation=vi.hoisted(()=>({push:vi.fn(),replace:vi.fn(),refresh:vi.fn()}));
vi.mock('next/navigation',()=>({useRouter:()=>navigation}));
import FantaEditor from '@/app/admin/fanta/[id]/FantaEditor';
import FantaSquadView from '@/app/profilo/squadra/FantaSquadView';
import type { Fanta } from '@/lib/fanta-contracts';
function Preview({initial}:{initial:Fanta}){return <FantaSquadView initial={initial} ownerId={fantaId(1)}/>;}
beforeEach(()=>{
  vi.clearAllMocks();
  vi.stubGlobal('ResizeObserver',class {observe(){}disconnect(){}});
  vi.stubGlobal('matchMedia',()=>({matches:true}));
  HTMLElement.prototype.scrollIntoView=vi.fn();
});
afterEach(()=>{cleanup();vi.unstubAllGlobals();});
it('shows the approved album, excludes self, and gates captain selection at seven',()=>{
  const sim=fantaFixture();render(<Preview initial={sim}/>);
  expect(screen.queryByRole('button',{name:'Aggiungi Persona 1 Prova'})).toBeNull();
  expect(screen.getAllByRole('button',{name:/^Aggiungi Persona/})).toHaveLength(8);
  expect((screen.getByRole('button',{name:'Scegli capitano'}) as HTMLButtonElement).disabled).toBe(true);
  expect(screen.queryByRole('checkbox')).toBeNull();expect(document.querySelector('[data-team-album]')).not.toBeNull();
});
it('shows a pending selection immediately and rolls back after an uncertain failure',async()=>{
  let finish:(v:Response)=>void=()=>{};const fetch=vi.fn().mockImplementation(()=>new Promise<Response>(resolve=>{finish=resolve;}));vi.stubGlobal('fetch',fetch);
  render(<Preview initial={fantaFixture()}/>);fireEvent.click(screen.getByRole('button',{name:'Aggiungi Persona 2 Prova'}));
  await waitFor(()=>expect(fetch).toHaveBeenCalledTimes(1));expect((screen.getByRole('button',{name:'Aggiungi Persona 3 Prova'}) as HTMLButtonElement).disabled).toBe(false);
  expect(screen.getByRole('button',{name:'Rimuovi Persona 2 Prova'}).textContent).toContain('Salvataggio…');
  expect(screen.queryByText('Salvato.')).toBeNull();
  finish(new Response(JSON.stringify({error:'Connessione fallita.'}),{status:503}));await screen.findByText('Connessione fallita.');
  expect(screen.getByRole('button',{name:'Aggiungi Persona 2 Prova'}).getAttribute('aria-pressed')).toBe('false');
  expect((screen.getByRole('button',{name:'Aggiungi Persona 3 Prova'}) as HTMLButtonElement).disabled).toBe(true);
  expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({revision:0,action:'team',payload:{ownerId:fantaId(1),members:[fantaId(2)],captainId:null}});
});
it('accepts seven fast touches, coalesces queued selections and uses the acknowledged revision',async()=>{
  const finish:((response:Response)=>void)[]=[];
  const fetch=vi.fn().mockImplementation(()=>new Promise<Response>(resolve=>finish.push(resolve)));vi.stubGlobal('fetch',fetch);
  render(<Preview initial={fantaFixture()}/>);
  const members=Array.from({length:7},(_,i)=>fantaId(i+2));
  for(let n=2;n<=8;n++)fireEvent.click(screen.getByRole('button',{name:`Aggiungi Persona ${n} Prova`}));
  expect(fetch).toHaveBeenCalledTimes(1);expect(screen.getAllByRole('button',{name:/^Rimuovi Persona/})).toHaveLength(7);
  expect((screen.getByRole('button',{name:'Aggiungi Persona 9 Prova'}) as HTMLButtonElement).disabled).toBe(true);
  expect((screen.getByRole('button',{name:'Scegli capitano'}) as HTMLButtonElement).disabled).toBe(true);
  const first=fantaFixture();first.revision=1;first.teams=[{ownerId:fantaId(1),members:[members[0]],captainId:null}];finish[0](new Response(JSON.stringify(first)));
  await waitFor(()=>expect(fetch).toHaveBeenCalledTimes(2));
  expect(screen.getAllByRole('button',{name:/^Rimuovi Persona/})).toHaveLength(7);
  expect(JSON.parse(fetch.mock.calls[1][1].body)).toEqual({revision:1,action:'team',payload:{ownerId:fantaId(1),members,captainId:null}});
  finish[1](new Response(JSON.stringify({...first,revision:2,teams:[{ownerId:fantaId(1),members,captainId:null}]})));
  await waitFor(()=>expect((screen.getByRole('button',{name:'Scegli capitano'}) as HTMLButtonElement).disabled).toBe(false));
  expect(document.querySelector('[data-pending="true"]')).toBeNull();
});
it('drops queued changes after conflict, keeps the last acknowledged team and reloads the actual server state',async()=>{
  const finish:((response:Response)=>void)[]=[];const fetch=vi.fn().mockImplementation(()=>new Promise<Response>(resolve=>finish.push(resolve)));vi.stubGlobal('fetch',fetch);
  render(<Preview initial={fantaFixture()}/>);
  fireEvent.click(screen.getByRole('button',{name:'Aggiungi Persona 2 Prova'}));fireEvent.click(screen.getByRole('button',{name:'Aggiungi Persona 3 Prova'}));
  const saved=fantaFixture();saved.revision=1;saved.teams=[{ownerId:fantaId(1),members:[fantaId(2)],captainId:null}];finish[0](new Response(JSON.stringify(saved)));
  await waitFor(()=>expect(fetch).toHaveBeenCalledTimes(2));fireEvent.click(screen.getByRole('button',{name:'Aggiungi Persona 4 Prova'}));
  finish[1](new Response(JSON.stringify({error:'Stato cambiato.'}),{status:409}));await screen.findByText('Stato cambiato.');
  expect(fetch).toHaveBeenCalledTimes(2);expect(screen.getAllByRole('button',{name:/^Rimuovi Persona/})).toHaveLength(1);
  expect((screen.getByRole('button',{name:'Aggiungi Persona 4 Prova'}) as HTMLButtonElement).disabled).toBe(true);
  fireEvent.click(screen.getByRole('button',{name:'Aggiorna'}));
  const actual={...saved,revision:2,teams:[{ownerId:fantaId(1),members:[fantaId(2),fantaId(3)],captainId:null}]};finish[2](new Response(JSON.stringify(actual)));
  await waitFor(()=>expect(screen.getAllByRole('button',{name:/^Rimuovi Persona/})).toHaveLength(2));
  expect((screen.getByRole('button',{name:'Aggiungi Persona 4 Prova'}) as HTMLButtonElement).disabled).toBe(false);
});
it('returns to the profile only after confirmation persists, without a second edit button',async()=>{
  const sim=fantaFixture();sim.teams=[{ownerId:fantaId(1),members:Array.from({length:7},(_,i)=>fantaId(i+2)),captainId:null}];
  const nominated=structuredClone(sim);nominated.revision=1;nominated.teams[0].captainId=fantaId(3);
  let finish:(v:Response)=>void=()=>{};
  const fetch=vi.fn().mockResolvedValueOnce(new Response(JSON.stringify(nominated))).mockImplementationOnce(()=>new Promise<Response>(resolve=>{finish=resolve;}));vi.stubGlobal('fetch',fetch);
  render(<Preview initial={sim}/>);fireEvent.click(screen.getByRole('button',{name:'Scegli capitano'}));
  expect((screen.getByRole('button',{name:'Conferma squadra'}) as HTMLButtonElement).disabled).toBe(true);
  fireEvent.click(screen.getByRole('button',{name:'Nomina capitano Persona 3 Prova'}));await screen.findByRole('button',{name:'Capitano attuale: Persona 3 Prova'});
  await waitFor(()=>expect((screen.getByRole('button',{name:'Conferma squadra'}) as HTMLButtonElement).disabled).toBe(false));
  expect(JSON.parse(fetch.mock.calls[0][1].body).payload).toEqual({ownerId:fantaId(1),members:sim.teams[0].members,captainId:fantaId(3)});
  expect(screen.getByRole('button',{name:'Nomina capitano Persona 2 Prova'})).not.toBeNull();
  fireEvent.click(screen.getByRole('button',{name:'Conferma squadra'}));await waitFor(()=>expect(fetch).toHaveBeenCalledTimes(2));
  expect(screen.queryByRole('heading',{name:'Squadra confermata.'})).toBeNull();
  expect(navigation.replace).not.toHaveBeenCalled();
  const confirmed=structuredClone(nominated);confirmed.revision=2;finish(new Response(JSON.stringify(confirmed)));
  await waitFor(()=>expect(navigation.replace).toHaveBeenCalledWith('/profilo'));
  expect(navigation.refresh).toHaveBeenCalled();expect(screen.queryByRole('button',{name:'Modifica squadra'})).toBeNull();
});
it('opens an existing complete team directly on editable members',()=>{
  const sim=fantaFixture();sim.teams=[{ownerId:fantaId(1),members:Array.from({length:7},(_,i)=>fantaId(i+2)),captainId:fantaId(3)}];render(<Preview initial={sim}/>);
  expect(screen.getByRole('heading',{name:'Scegli 7 colleghi.'})).not.toBeNull();expect(screen.getAllByRole('button',{name:/^Rimuovi Persona/})).toHaveLength(7);
  expect(screen.queryByRole('button',{name:'Modifica squadra'})).toBeNull();expect(screen.getByRole('button',{name:'Modifica capitano'})).not.toBeNull();
});
it('removing the captain clears nomination and disables the next step',async()=>{
  const sim=fantaFixture();sim.teams=[{ownerId:fantaId(1),members:[fantaId(2),fantaId(3)],captainId:fantaId(2)}];
  const saved=structuredClone(sim);saved.revision=1;saved.teams[0]={ownerId:fantaId(1),members:[fantaId(3)],captainId:null};
  const fetch=vi.fn().mockResolvedValue(new Response(JSON.stringify(saved)));vi.stubGlobal('fetch',fetch);
  render(<Preview initial={sim}/>);fireEvent.click(screen.getByRole('button',{name:'Rimuovi Persona 2 Prova'}));
  await screen.findByRole('button',{name:'Aggiungi Persona 2 Prova'});expect(JSON.parse(fetch.mock.calls[0][1].body).payload).toEqual({ownerId:fantaId(1),members:[fantaId(3)],captainId:null});
  expect(document.querySelector('[data-captain="true"]')).toBeNull();expect((screen.getByRole('button',{name:'Scegli capitano'}) as HTMLButtonElement).disabled).toBe(true);
});
it.each(['votes','closed','published'] as const)('locks album actions after team closure in phase %s',phase=>{
  const sim=fantaFixture();sim.phase=phase;sim.teams=[{ownerId:fantaId(1),members:[fantaId(2)],captainId:null}];render(<Preview initial={sim}/>);
  for(const name of ['Rimuovi Persona 2 Prova','Aggiungi Persona 3 Prova','Scegli capitano'])expect((screen.getByRole('button',{name}) as HTMLButtonElement).disabled).toBe(true);
});
it('shows the heaviest malus plus highest bonus next to the giver',()=>{
  render(<FantaEditor initial={fantaFixture()} votingPreview/>);fireEvent.click(screen.getByRole('tab',{name:'Regali fatti'}));
  fireEvent.click(screen.getByRole('checkbox',{name:'Meno cinque · -5'}));fireEvent.click(screen.getByRole('checkbox',{name:'Meno due · -2'}));expect(screen.getByLabelText('Punteggio regalo').textContent).toBe('-5 punti');
  fireEvent.click(screen.getByRole('checkbox',{name:'Cinque · 5'}));fireEvent.click(screen.getByRole('checkbox',{name:'Dieci · 10'}));expect(screen.getByLabelText('Punteggio regalo').textContent).toBe('5 punti');
  fireEvent.change(screen.getByRole('spinbutton',{name:'Bonus / malus'}),{target:{value:'-2'}});expect(screen.getByLabelText('Punteggio regalo').textContent).toBe('3 punti');
});
it('keeps the previous gift and voting interface for other admins',()=>{
  render(<FantaEditor initial={fantaFixture()}/>);fireEvent.click(screen.getByRole('tab',{name:'Regali fatti'}));
  expect(screen.queryByLabelText('Punteggio regalo')).toBeNull();
  fireEvent.click(screen.getByRole('checkbox',{name:'Meno cinque · -5'}));fireEvent.click(screen.getByRole('checkbox',{name:'Meno due · -2'}));
  expect(screen.getByText('Meno due · -2',{selector:'.MuiChip-label'})).not.toBeNull();
  fireEvent.click(screen.getByRole('tab',{name:'Votazioni'}));
  expect(screen.queryByRole('button',{name:'Conferma voti'})).toBeNull();expect(screen.queryByRole('button',{name:'Sblocca votazioni'})).toBeNull();
});
it('keeps the admin scoring editor compact with quick checkboxes and a captain menu',()=>{
  render(<FantaEditor initial={fantaFixture()}/>);
  expect(screen.getAllByRole('checkbox')).toHaveLength(8);
  expect(screen.queryByRole('checkbox',{name:'Persona 1 Prova'})).toBeNull();
  expect(screen.getByRole('combobox',{name:'Capitano'})).not.toBeNull();
  expect(document.querySelector('[data-team-album]')).toBeNull();
});
it('published trials keep every editing control disabled and preserve private result labels',()=>{
  const sim=fantaFixture();sim.phase='published';sim.awards[0].label='Fiocco d’oro';render(<FantaEditor initial={sim}/>);fireEvent.click(screen.getByRole('tab',{name:'Votazioni'}));expect(screen.getByRole('combobox',{name:'Fiocco d’oro'}).getAttribute('aria-disabled')).toBe('true');expect((screen.getByRole('button',{name:'Genera voti'}) as HTMLButtonElement).disabled).toBe(true);
});
