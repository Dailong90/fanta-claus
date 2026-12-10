import type {LeaderboardPerson} from './LeaderboardPreview';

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
