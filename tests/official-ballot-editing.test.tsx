// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import FantaVotingView from '@/app/profilo/votazioni/FantaVotingView';
import type { OfficialVoting } from '@/lib/official-voting-contracts';
vi.mock('@/components/AvatarImage',()=>({default:()=>null}));
vi.mock('@/components/team-album/AlbumMemberCard',()=>({default:({person,radioProps}:{person:{firstName:string},radioProps:React.InputHTMLAttributes<HTMLInputElement>})=><label>{person.firstName}<input type="radio" {...radioProps}/></label>}));
vi.mock('@/app/profilo/votazioni/VotingAwards',()=>({VotingAward:()=>null}));
const request=vi.hoisted(()=>vi.fn());
vi.mock('@/lib/clientApi',()=>({requestJson:request}));
const participants=[{id:'10000000-0000-0000-0000-000000000001',firstName:'Anna',lastName:'Uno',avatarId:"elf" as const},{id:'10000000-0000-0000-0000-000000000002',firstName:'Bruno',lastName:'Due',avatarId:"elf" as const}];
const initial={revision:2,closesAt:'2026-12-21T12:30:00Z',open:true,confirmed:true,awards:[{code:'best_wrapping',label:'Migliore'},{code:'worst_wrapping',label:'Peggiore'},{code:'most_fitting',label:'Azzeccato'}],votes:['best_wrapping','worst_wrapping','most_fitting'].map(code=>({code,targetId:participants[0].id}))} as OfficialVoting;
afterEach(()=>{cleanup();request.mockReset();});
it('lets a voter revise a confirmed ballot and returns to the saved receipt',async()=>{
 request.mockResolvedValue({...initial,votes:initial.votes.map((v,i)=>i===0?{...v,targetId:participants[1].id}:v)});
 render(<FantaVotingView initial={initial} voterId="user" participants={participants} official/>);
 fireEvent.click(screen.getByRole('button',{name:'Modifica voti'}));
 fireEvent.click(screen.getByRole('button',{name:'Modifica voto: Migliore'}));
 fireEvent.click(screen.getByLabelText('Bruno'));
 fireEvent.click(screen.getByRole('button',{name:'Avanti'}));
 fireEvent.click(screen.getByRole('button',{name:'Avanti'}));
 fireEvent.click(screen.getByRole('button',{name:'Rivedi i voti'}));
 fireEvent.click(screen.getByRole('button',{name:'Conferma voti'}));
 await waitFor(()=>expect(screen.getByRole('heading',{name:'Voti confermati'})).toBeTruthy());
 expect(JSON.parse(request.mock.calls[0][2].body).votes[0].targetId).toBe(participants[1].id);
});
it('does not offer editing after the window closes',()=>{
 render(<FantaVotingView initial={{...initial,open:false}} voterId="user" participants={participants} official/>);
 expect(screen.queryByRole('button',{name:'Modifica voti'})).toBeNull();
});

