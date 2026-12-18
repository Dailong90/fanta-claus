// @vitest-environment jsdom
import { beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import GiftRegistryAdmin from '@/app/admin/regali/GiftRegistryAdmin';
import type { GiftRegistry } from '@/lib/gift-registry-contracts';

const a='81000000-0000-0000-0000-000000000001', b='81000000-0000-0000-0000-000000000002';
const base=():GiftRegistry=>({revision:0,published:false,exchangeStarted:false,
  participants:[{id:a,firstName:'Anna',lastName:'Rossi',avatarId:'elf'},{id:b,firstName:'Bruno',lastName:'Verdi',avatarId:'santa'}],gifts:[],
  rules:[{key:'culture',kind:'category',label:'Fatti una cultura',description:'Cultura e musica.',active:true,order:1},
    {key:'price-tag',kind:'malus',label:'Quanto mi costi!',description:'Prezzo ancora attaccato.',active:true,order:1},
    {key:'greeting-card',kind:'special',label:'Tanti auguri!',description:'Il regalo ha un biglietto.',active:true,order:1},
    {key:'reciprocal-love',kind:'special',label:'Amore reciproco',description:'Due membri si sono scambiati un regalo.',active:true,order:2}]});
const response=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status});
beforeEach(()=>{cleanup();vi.stubGlobal('fetch',vi.fn().mockResolvedValue(response(base())));vi.stubGlobal('confirm',vi.fn(()=>true));});

it('prevents opening the editing form for a read-only administrator',()=>{
  render(<GiftRegistryAdmin initial={base()} canEdit={false}/>);
  expect((screen.getByRole('button',{name:/Anna Rossi/}) as HTMLButtonElement).disabled).toBe(true);
});

it('lists registration status and filters without rendering scoring data',()=>{
  const initial=base();initial.gifts=[{recipientId:a,delivery:'not_delivered',categoryKey:null,notes:'',malusKeys:[],manualSpecialKeys:[],revision:1}];
  render(<GiftRegistryAdmin initial={initial}/>);
  expect(screen.getByText('2 totali · 1 registrati · 1 rimanenti')).not.toBeNull();
  expect(screen.getByText('Mancata consegna confermata')).not.toBeNull();
  expect(screen.getByRole('button',{name:/Anna Rossi/})).not.toBeNull();
  fireEvent.click(screen.getByRole('button',{name:'Da registrare'}));
  expect(screen.queryByRole('button',{name:/Anna Rossi/})).toBeNull();
  expect(screen.getByRole('button',{name:/Bruno Verdi/})).not.toBeNull();
  expect(document.body.textContent).not.toMatch(/punti|classifica|assegnazion|−?\d+\s*(punti|pt)/i);
});

it('requires explicit non-delivery confirmation and saves only after confirmation',async()=>{
  render(<GiftRegistryAdmin initial={base()}/>);
  fireEvent.click(screen.getByRole('button',{name:/Anna Rossi/}));
  fireEvent.click(screen.getByRole('radio',{name:'Regalo non presente'}));
  const save=screen.getByRole('button',{name:'Salva registrazione'});
  expect((save as HTMLButtonElement).disabled).toBe(true);
  fireEvent.click(screen.getByLabelText('Confermo la mancata consegna'));
  fireEvent.click(save);
  await waitFor(()=>expect(fetch).toHaveBeenCalled());
  const [,init]=vi.mocked(fetch).mock.calls[0];
  expect(JSON.parse(String(init?.body))).toMatchObject({recipientId:a,delivery:'not_delivered',categoryKey:null,revision:null});
  expect(screen.getByText('Registrazione salvata.')).not.toBeNull();
});

it('starts with no category and preserves current facts when correcting a registration',()=>{
  const initial=base();initial.gifts=[{recipientId:a,delivery:'delivered',categoryKey:'culture',notes:'Libro',malusKeys:['price-tag'],manualSpecialKeys:['greeting-card'],revision:3}];
  render(<GiftRegistryAdmin initial={initial}/>);
  fireEvent.click(screen.getByRole('button',{name:/Anna Rossi/}));
  expect(screen.getByRole('combobox',{name:'Categoria regalo'}).textContent).toBe('Cultura e musica.Fatti una cultura');
  expect(screen.queryByText('Speciali automatici')).toBeNull();
  expect(screen.queryByText('Amore reciproco')).toBeNull();
  expect((screen.getByRole('textbox',{name:'Regalo ricevuto'}) as HTMLInputElement).value).toBe('Libro');
  expect((screen.getByText('Quanto mi costi!').closest('label')?.querySelector('input') as HTMLInputElement).checked).toBe(true);
  expect((screen.getByText('Tanti auguri!').closest('label')?.querySelector('input') as HTMLInputElement).checked).toBe(true);
  fireEvent.click(screen.getByRole('button',{name:"Torna all'elenco"}));
  expect(screen.getByRole('button',{name:/Anna Rossi/})).not.toBeNull();
});
