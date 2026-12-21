// @vitest-environment jsdom
import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
import FantaVotingView from '@/app/profilo/votazioni/FantaVotingView';
import {giftPoints} from '@/lib/fanta-scoring';
import {fantaFixture,fantaId} from './fanta-fixture';
import type {Fanta} from '@/lib/fanta-contracts';

const trial=()=>({...fantaFixture(),phase:'votes' as const,votingUnlocked:true});
const voterId=fantaId(1);
beforeEach(()=>{vi.clearAllMocks();vi.stubGlobal('matchMedia',()=>({matches:true}));HTMLElement.prototype.scrollIntoView=vi.fn();});
afterEach(()=>{cleanup();vi.unstubAllGlobals();});
function chooseAll(){
  for(let i=0;i<3;i++){
    fireEvent.click(screen.getByRole('radio',{name:`Persona ${i+2} Prova`}));
    fireEvent.click(screen.getByRole('button',{name:i<2?'Avanti':'Rivedi i voti'}));
  }
}
const confirmed=(sim:Fanta):Fanta=>({...sim,revision:sim.revision+1,ballots:[{voterId,confirmedAt:sim.now}],votes:sim.awards.map((a,i)=>({voterId,code:a.code,targetId:fantaId(i+2)}))});

it.each([
  [[15,10,-7],0,8],[[15,10],0,15],[[-7,-3],0,-7],[[0],0,0],[[15,10,-7],-2,6],[[10,-5,-2],3,8],
])('calculates independent category example %j with manual adjustment %s', (values,bonus,expected)=>{
  expect(giftPoints((values as number[]).map(points=>({points})),bonus as number)).toBe(expected);
});
it('keeps choices local, excludes self, reviews all three and submits one definitive ballot',async()=>{
  const sim=trial();let finish:(response:Response)=>void=()=>{};
  const fetch=vi.fn().mockImplementation(()=>new Promise<Response>(resolve=>{finish=resolve}));vi.stubGlobal('fetch',fetch);
  render(<FantaVotingView initial={sim} voterId={voterId}/>);
  expect(screen.queryByRole('radio',{name:'Persona 1 Prova'})).toBeNull();
  expect((screen.getByRole('button',{name:'Avanti'}) as HTMLButtonElement).disabled).toBe(true);
  chooseAll();expect(fetch).not.toHaveBeenCalled();expect(screen.getByRole('heading',{name:'I tuoi voti'})).not.toBeNull();
  for(const n of [2,3,4])expect(screen.getAllByText(`Persona ${n} Prova`)).toHaveLength(2);
  fireEvent.click(screen.getByRole('button',{name:'Conferma voti definitivi'}));
  expect(fetch).toHaveBeenCalledTimes(1);expect(screen.queryByRole('heading',{name:'Voti confermati'})).toBeNull();
  expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({revision:0,action:'ballot',payload:{voterId,votes:sim.awards.map((a,i)=>({code:a.code,targetId:fantaId(i+2)}))}});
  finish(new Response(JSON.stringify(confirmed(sim))));await screen.findByRole('heading',{name:'Voti confermati'});
  expect(screen.queryByRole('radio')).toBeNull();expect(screen.queryByRole('button',{name:/Modifica/})).toBeNull();
});
it('submits the official ballot without a voter id or simulated game data',async()=>{
  const sim=trial();
  const initial={revision:1,closesAt:sim.votingClosesAt,open:true,confirmed:false,awards:sim.awards.map(({code,label})=>({code,label})),votes:[]};
  const votes=sim.awards.map((a,i)=>({code:a.code,targetId:fantaId(i+2)}));
  const fetch=vi.fn().mockResolvedValue(new Response(JSON.stringify({...initial,confirmed:true,votes})));vi.stubGlobal('fetch',fetch);
  render(<FantaVotingView initial={initial} voterId={voterId} participants={sim.participants} official/>);
  expect(screen.getByText('Chi ha ricevuto questo regalo?')).toBeTruthy();
  expect(screen.getByRole('radio',{name:'Persona 1 Prova'})).toBeTruthy();
  chooseAll();expect(fetch).not.toHaveBeenCalled();fireEvent.click(screen.getByRole('button',{name:'Conferma voti definitivi'}));
  await screen.findByRole('heading',{name:'Voti confermati'});
  expect(fetch.mock.calls[0][0]).toBe('/api/fanta/voting');
  expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({revision:1,target:'recipient',votes});
});
it('supports revising local choices before final confirmation',()=>{
  vi.stubGlobal('fetch',vi.fn());render(<FantaVotingView initial={trial()} voterId={voterId}/>);chooseAll();
  fireEvent.click(screen.getByRole('button',{name:'Modifica voto: Pacco migliore'}));
  fireEvent.click(screen.getByRole('radio',{name:'Persona 5 Prova'}));
  expect((screen.getByRole('radio',{name:'Persona 5 Prova'}) as HTMLInputElement).checked).toBe(true);
  expect(fetch).not.toHaveBeenCalled();
});
it('locks after an uncertain response and recovers a confirmed ballot from the server',async()=>{
  const sim=trial(),fetch=vi.fn().mockRejectedValueOnce(new Error('Connessione interrotta.')).mockResolvedValueOnce(new Response(JSON.stringify(confirmed(sim))));vi.stubGlobal('fetch',fetch);
  render(<FantaVotingView initial={sim} voterId={voterId}/>);chooseAll();fireEvent.click(screen.getByRole('button',{name:'Conferma voti definitivi'}));
  await screen.findByRole('alert');expect(screen.queryByRole('heading',{name:'Voti confermati'})).toBeNull();
  expect((screen.getByRole('button',{name:'Conferma voti definitivi'}) as HTMLButtonElement).disabled).toBe(true);
  fireEvent.click(screen.getByRole('button',{name:'Aggiorna'}));await screen.findByRole('heading',{name:'Voti confermati'});
  await waitFor(()=>expect(fetch).toHaveBeenCalledTimes(2));expect(fetch.mock.calls[1][1]?.method??'GET').toBe('GET');
});
it.each(['waiting_votes','closed','published'] as const)('has no editable ballot in phase %s',phase=>{
  render(<FantaVotingView initial={{...trial(),phase}} voterId={voterId}/>);
  expect(screen.queryByRole('radio')).toBeNull();expect(screen.queryByRole('button',{name:/Conferma voti/})).toBeNull();
});
