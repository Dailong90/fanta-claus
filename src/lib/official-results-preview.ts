import 'server-only';
import {isObject} from '@/lib/contracts';
import {isAvatar,type AvatarId} from '@/lib/identity-contracts';
import {isUuid} from '@/lib/simulation-contracts';

type Person={id:string;firstName:string;lastName:string;avatarId:AvatarId};
type Detail={label:string;points:number};
export type PreviewParticipant=Person&{points:number;details:Detail[];mvp:boolean};
export type PreviewMember=Person&{individualPoints:number;clonePoints:number;captain:boolean;patatrac:number;contribution:number};
export type PreviewTeam={ownerId:string;firstName:string;lastName:string;avatarId:AvatarId;points:number;members:PreviewMember[];bonuses:Detail[]};
export type ResultsPreview={participants:PreviewParticipant[];teams:PreviewTeam[];cloneLabel:string;patatracLabel:string};
function invalid():never{throw new Error('Dati anteprima non validi.');}
function row(v:unknown):Record<string,unknown>{return isObject(v)?v:invalid();}
function str(v:unknown):string{return typeof v==='string'&&v.trim().length>0&&v.length<=160?v:invalid();}
function id(v:unknown):string{return isUuid(v)?v:invalid();}
function points(v:unknown):number{return typeof v==='number'&&Number.isFinite(v)&&Number.isSafeInteger(v*2)?v:invalid();}
function list<T>(v:unknown,parse:(x:unknown)=>T):T[]{return Array.isArray(v)?v.map(parse):invalid();}
function person(v:Record<string,unknown>):Person{if(!isAvatar(v.avatarId))invalid();return {id:id(v.id),firstName:str(v.firstName),lastName:str(v.lastName),avatarId:v.avatarId};}
function detail(v:unknown):Detail{const x=row(v);return {label:str(x.label),points:points(x.points)};}
export function parseResultsPreview(v:unknown):ResultsPreview{
  const r=row(v);const participants=list(r.participants,x=>{const p=row(x);if(typeof p.mvp!=='boolean')invalid();return {...person(p),points:points(p.points),details:list(p.details,detail),mvp:p.mvp};});
  const teams=list(r.teams,x=>{const t=row(x),owner=person({...t,id:t.ownerId});return {ownerId:owner.id,firstName:owner.firstName,lastName:owner.lastName,avatarId:owner.avatarId,points:points(t.points),bonuses:list(t.bonuses,detail),members:list(t.members,m=>{const x=row(m);if(typeof x.captain!=='boolean')invalid();return {...person(x),individualPoints:points(x.individualPoints),clonePoints:points(x.clonePoints),captain:x.captain,patatrac:points(x.patatrac),contribution:points(x.contribution)};})};});
  if(!participants.length||!teams.length||new Set(participants.map(p=>p.id)).size!==participants.length||new Set(teams.map(t=>t.ownerId)).size!==teams.length||teams.some(t=>t.members.length!==7||new Set(t.members.map(m=>m.id)).size!==7||t.members.filter(m=>m.captain).length!==1))invalid();
  return {participants,teams,cloneLabel:str(r.cloneLabel),patatracLabel:str(r.patatracLabel)};
}
