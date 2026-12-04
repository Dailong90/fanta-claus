// @vitest-environment jsdom
import {cleanup,render,screen,waitFor} from '@testing-library/react';
import {afterEach,expect,it,vi} from 'vitest';
import {writeFileSync,mkdirSync,readFileSync} from 'node:fs';
vi.mock('next/navigation',()=>({useRouter:()=>({replace:vi.fn(),refresh:vi.fn(),push:vi.fn()}),usePathname:()=>'/admin/simulazioni'}));
vi.mock('@/lib/useAuth',()=>({useAuth:()=>({player:{ownerId:'a',name:'A Fixture',isAdmin:true}})}));
import ProfileEditor from '@/app/profilo/ProfileEditor';
import SimulationEditor from '@/app/admin/simulazioni/[id]/SimulationEditor';
import MainNavbar from '@/components/MainNavbar/MainNavbar';
import EditionFrame from '@/components/EditionFrame';
import {AppThemeProvider} from '@/components/AppThemeProvider';
import type {Account} from '@/lib/identity-contracts';
const account:Account={userId:'a',email:'a@example.test',profile:{firstName:'A',lastName:'Fixture',avatarId:'santa'},isAdmin:true,participating:false};
const sim={id:'00000000-0000-0000-0000-000000000111',name:'Prova con me',createdAt:'2026-12-03T10:00:00Z'};
function review(name:string){
 const dir=process.env.FC_UI_REVIEW_DIR;if(!dir)return;mkdirSync(dir,{recursive:true});
 const css=Array.from(document.styleSheets).flatMap(s=>Array.from(s.cssRules,r=>r.cssText)).join('\n');
 writeFileSync(dir+'/'+name+'.html','<!doctype html><html lang="it"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>'+readFileSync('src/app/globals.css','utf8')+'\n'+css+'</style><body>'+document.body.innerHTML+'</body></html>');
}
afterEach(()=>{cleanup();vi.unstubAllGlobals();});
it('shows persisted simulation participation even when the official game is inactive',async()=>{
 const fetcher=vi.fn().mockResolvedValue(new Response(JSON.stringify({phase:'waiting',recipient:null,scheduledAt:null})));vi.stubGlobal('fetch',fetcher);
 render(<AppThemeProvider><EditionFrame title="Il tuo profilo"><ProfileEditor initialAccount={account} edition={{editionId:2026,active:false,registrationsOpen:false}} initialSimulations={[sim]}/></EditionFrame></AppThemeProvider>);
 expect(screen.queryByRole('heading',{name:sim.name})).toBeNull();
 expect(screen.getByRole('link',{name:'Gestisci simulazione'}).getAttribute('href')).toBe('/admin/simulazioni/'+sim.id);
 await screen.findByText('Gli elfi stanno preparando il sorteggio… ancora un po’ di pazienza!');
 await waitFor(()=>expect(fetcher).toHaveBeenCalled());
 expect(fetcher.mock.calls.every(c=>c[0]==='/api/profile/simulations/'+sim.id+'/secret-santa')).toBe(true);
 review('profile');
});
it('provides persistent simulation navigation with one current page',()=>{
 render(<MainNavbar/>);
 expect(screen.getByRole('link',{name:'Simulazioni'}).getAttribute('href')).toBe('/admin/simulazioni');
 expect(screen.getByRole('link',{name:'Simulazioni'}).getAttribute('aria-current')).toBe('page');
 expect(screen.getByRole('link',{name:'Admin'}).getAttribute('aria-current')).toBeNull();
});
it('offers 29 fictional participants and a route to the real profile',async()=>{
 const secret={gameId:sim.id,revision:0,generation:0,scheduledAt:null,drawnAt:null,unlockedAt:null,closesAt:'2026-12-24T11:00:00Z',now:'2026-12-03T10:00:00Z',registrationOpen:true,enrollmentLocked:false,participantCount:1,assignmentCount:0,distinctRecipientCount:0,selfAssignmentCount:0,scheduleError:null};
 vi.stubGlobal('fetch',vi.fn().mockImplementation(()=>Promise.resolve(new Response(JSON.stringify(secret)))));
 const personalParticipant={id:'00000000-0000-0000-0000-000000000112',...account.profile!};
 render(<AppThemeProvider><EditionFrame title="Dettaglio simulazione" wide><SimulationEditor initial={{...sim,revision:0,now:secret.now,frozenAt:null,closesAt:secret.closesAt,registrationsOpen:true,locked:false,phase:'registration_open',participants:[],personalParticipant,participating:true}} initialSecret={secret}/></EditionFrame></AppThemeProvider>);
 expect((screen.getByRole('button',{name:'Genera 29 partecipanti fittizi'}) as HTMLButtonElement).disabled).toBe(false);
 expect(screen.getByRole('link',{name:'Vai al mio profilo'}).getAttribute('href')).toBe('/profilo#simulazione-'+sim.id);
 await waitFor(()=>expect(fetch).toHaveBeenCalled());review('management');
});
