import 'server-only';
import {officialFantaRpc} from '@/lib/fanta-official';
import {parseResultsPreview} from '@/lib/official-results-preview';
import {isObject} from '@/lib/contracts';

export async function publicationStatus():Promise<{published:boolean;corrections:boolean}>{
  const data=await officialFantaRpc('fanta_official_publication_status');
  if(typeof data!=='object'||data===null||!('published' in data)||typeof data.published!=='boolean'||!('corrections' in data)||typeof data.corrections!=='boolean')throw new Error('Invalid publication status');
  return {published:data.published,corrections:data.corrections};
}
export async function resultsPublished():Promise<boolean>{return (await publicationStatus()).published;}

export function parsePublishedResults(value:unknown){
  if(!isObject(value)||!Array.isArray(value.secretSantas))throw new Error('Dati risultati non validi.');
  const person=(value:unknown)=>{
    if(!isObject(value)||typeof value.firstName!=='string'||!value.firstName.trim()||typeof value.lastName!=='string'||!value.lastName.trim())throw new Error('Dati risultati non validi.');
    return {firstName:value.firstName,lastName:value.lastName};
  };
  return {results:parseResultsPreview(value.results),secretSantas:value.secretSantas.map(pair=>{
    if(!isObject(pair))throw new Error('Dati risultati non validi.');
    return {giver:person(pair.giver),recipient:person(pair.recipient)};
  })};
}
