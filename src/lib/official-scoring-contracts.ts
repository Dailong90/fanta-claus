import { isObject } from '@/lib/contracts';
export type OfficialScoreStatus={calculated:boolean;current:boolean};
export function parseOfficialScoreStatus(value:unknown):OfficialScoreStatus{
  if(!isObject(value)||typeof value.calculated!=='boolean'||typeof value.current!=='boolean'||(value.current&&!value.calculated))throw new Error('Stato del calcolo non valido.');
  return {calculated:value.calculated,current:value.current};
}
