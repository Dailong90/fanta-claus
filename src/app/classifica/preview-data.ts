import type {LeaderboardPerson} from './LeaderboardPreview';
import {isAvatar} from '@/lib/identity-contracts';
import type {ResultsPreview} from '@/lib/official-results-preview';

// Fictional ranking, scoped to the existing personal admin preview.
export function leaderboardExample(me:Omit<LeaderboardPerson,'id'|'isMe'>):LeaderboardPerson[] {
  const examples=[
    ['Elena','Rossi','002',96],['Matteo','Bianchi','004',72.5],['Giulia','Ferrari','005',54],['Marco','Romano','008',24],
    ['Sara','Conti','007',-9.5],['Andrea','Ricci','003',-17],['Chiara','Marino','006',-24],['Francesca','Della Rovere','024',-39],['Davide','Gallo','012',-51],
  ] as const;
  const people:LeaderboardPerson[]=examples.map(([firstName,lastName,avatarId,offset],i)=>({id:`example-${i}`,firstName,lastName,avatarId,points:me.points+offset}));
  people.push({...me,id:'me',isMe:true});
  return people.sort((a,b)=>b.points-a.points);
}

// Every value below is illustrative; no official participant or result is read.
export function resultsExample(me:Omit<LeaderboardPerson,'id'|'isMe'>):{results:ResultsPreview;secretSantas:{giver:{firstName:string;lastName:string};recipient:{firstName:string;lastName:string}}[]} {
  const owners=leaderboardExample(me).map(p=>{
    if(!isAvatar(p.avatarId))throw new Error('Avatar di esempio non valido.');
    return {...p,avatarId:p.avatarId};
  });
  const others=owners.filter(p=>p.id!=='me');
  const pool=others.map((p,i)=>({...p,points:12-i}));
  const captain=pool.find(p=>Math.abs(p.points%2)===Math.abs((me.points*2)%2))??pool[0];
  const chosen=[captain,...pool.filter(p=>p.id!==captain.id).slice(0,5)];
  const previous=chosen.reduce((sum,p,i)=>sum+p.points*(i===0?1.5:1),0);
  const extra={id:'example-extra',firstName:'Giorgio',lastName:'Bruni',avatarId:'elf' as const,points:me.points-previous};
  const all=[...pool,extra];
  const max=Math.max(...all.map(p=>p.points));
  const participants=all.map(p=>({id:p.id,firstName:p.firstName,lastName:p.lastName,avatarId:p.avatarId,points:p.points,mvp:p.points===max,details:[{label:'Categoria',points:p.points}]}));
  const teams=owners.map((owner,index)=>{
    const selected=owner.id==='me'?[...chosen,extra]:Array.from({length:7},(_,i)=>pool[(index+i)%pool.length]);
    const members=selected.map((p,i)=>({id:p.id,firstName:p.firstName,lastName:p.lastName,avatarId:p.avatarId,individualPoints:p.points,clonePoints:0,captain:i===0,patatrac:0,contribution:p.points*(i===0?1.5:1)}));
    return {ownerId:owner.id,firstName:owner.firstName,lastName:owner.lastName,avatarId:owner.avatarId,points:members.reduce((sum,p)=>sum+p.contribution,0),members,bonuses:[]};
  });
  return {results:{participants,teams,cloneLabel:'Attacco dei cloni',patatracLabel:'Patatrac!'},secretSantas:pool.slice(0,3).map((p,i)=>({giver:{firstName:p.firstName,lastName:p.lastName},recipient:{firstName:pool[i+1].firstName,lastName:pool[i+1].lastName}}))};
}
