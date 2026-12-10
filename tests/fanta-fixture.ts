import type { Fanta } from '@/lib/fanta-contracts';
export const fantaId = (n: number) => `95000000-0000-0000-0000-${String(n).padStart(12,'0')}`;
export function fantaFixture(): Fanta {
  return { id:fantaId(90),name:'Prova Fanta',createdAt:'2026-12-09T12:00:00Z',revision:0,now:'2026-12-09T12:00:00Z',teamOpensAt:'2026-12-09T12:00:00Z',teamClosesAt:'2026-12-10T12:00:00Z',votingClosesAt:'2026-12-11T12:00:00Z',phase:'teams',
    participants:Array.from({length:9},(_,i)=>({id:fantaId(i+1),firstName:`Persona ${i+1}`,lastName:'Prova',avatarId:'elf' as const})),
    categories:[{id:fantaId(70),label:'Dieci',points:10},{id:fantaId(71),label:'Cinque',points:5},{id:fantaId(72),label:'Meno cinque',points:-5},{id:fantaId(73),label:'Meno due',points:-2}],
    awards:[{code:'best_wrapping',label:'Pacco migliore',points:5},{code:'worst_wrapping',label:'Pacco peggiore',points:-5},{code:'most_fitting',label:'Regalo più azzeccato',points:10}],teams:[],gifts:[],votes:[],votingUnlocked:false,ballots:[],scores:{teams:[],winners:[]},
  };
}
