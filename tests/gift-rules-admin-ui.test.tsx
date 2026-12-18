// @vitest-environment jsdom
import { beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import RulesAdmin from '@/app/admin/regolamento/RulesAdmin';
import type { RulesRegistry } from '@/lib/gift-registry-contracts';

const rules:RulesRegistry['rules']=[
  {key:'culture',kind:'category',label:'Fatti una cultura',description:'Cultura e musica.',points:9,threshold:null,active:true,order:1},
  {key:'price-tag',kind:'malus',label:'Quanto mi costi!',description:'Prezzo ancora attaccato.',points:-5,threshold:null,active:true,order:1},
  {key:'greeting-card',kind:'special',label:'Tanti auguri!',description:'Biglietto di auguri.',points:3,threshold:null,active:true,order:1},
  {key:'clones',kind:'special',label:'Attacco dei cloni',description:'Regali della stessa categoria.',points:-2,threshold:4,active:true,order:2},
];
const initial=(exchangeStarted=false):RulesRegistry=>({revision:2,published:false,exchangeStarted,rules});
const response=(data:unknown)=>new Response(JSON.stringify(data));
beforeEach(()=>{cleanup();vi.stubGlobal('confirm',vi.fn(()=>true));vi.stubGlobal('fetch',vi.fn().mockImplementation((_url,init)=>Promise.resolve(response({...initial(),rules:JSON.parse(String(init?.body||'{}')).rules||rules}))));});

it('shows the three tabs and allows numeric balancing with explicit save and cancel',async()=>{
  render(<RulesAdmin initial={initial()}/>);
  expect(screen.getAllByRole('tab')).toHaveLength(3);
  fireEvent.click(screen.getByRole('tab',{name:'Categorie regalo'}));
  fireEvent.change(screen.getByLabelText('Punti'),{target:{value:'11'}});
  fireEvent.click(screen.getByRole('button',{name:'Annulla modifiche'}));
  expect((screen.getByLabelText('Punti') as HTMLInputElement).value).toBe('9');
  fireEvent.change(screen.getByLabelText('Punti'),{target:{value:'11'}});
  fireEvent.click(screen.getByRole('button',{name:'Salva regolamento'}));
  await waitFor(()=>expect(screen.getByText('Regolamento salvato.')).not.toBeNull());
  expect(JSON.parse(String(vi.mocked(fetch).mock.calls.at(-1)?.[1]?.body)).rules[0].points).toBe(11);
});

it('prevents structural changes after registration while leaving numeric values editable',()=>{
  render(<RulesAdmin initial={initial(true)}/>);
  expect((screen.getByRole('button',{name:'Aggiungi voce'}) as HTMLButtonElement).disabled).toBe(true);
  expect((screen.getByLabelText('Nome') as HTMLInputElement).disabled).toBe(true);
  expect((screen.getByLabelText('Attivo') as HTMLInputElement).disabled).toBe(true);
  fireEvent.change(screen.getByLabelText('Punti'),{target:{value:'12'}});
  expect((screen.getByRole('button',{name:'Salva regolamento'}) as HTMLButtonElement).disabled).toBe(false);
});

it('prevents saving fractional base points without rounding them',()=>{
  render(<RulesAdmin initial={initial()}/>);
  fireEvent.change(screen.getByLabelText('Punti'),{target:{value:'9.5'}});
  expect((screen.getByLabelText('Punti') as HTMLInputElement).value).toBe('9.5');
  expect((screen.getByRole('button',{name:'Salva regolamento'}) as HTMLButtonElement).disabled).toBe(true);
  expect(fetch).not.toHaveBeenCalled();
});

it('limits automatic special editing to the coded threshold field',()=>{
  render(<RulesAdmin initial={initial()}/>);
  fireEvent.click(screen.getByRole('tab',{name:'Speciali'}));
  expect(screen.getByLabelText('Soglia')).not.toBeNull();
  expect(screen.getAllByLabelText(/Valore numerico/)).toHaveLength(2);
});
