import {isObject} from '@/lib/contracts';
import {isTimestamp,isUuid} from '@/lib/simulation-contracts';
export type GiftDeliveryStatus={gameId:string;revision:number;deadline:string|null;now:string;frozen:boolean};
export function parseGiftDelivery(value:unknown):GiftDeliveryStatus {
  if(!isObject(value)||!isUuid(value.gameId)||typeof value.revision!=='number'||!Number.isSafeInteger(value.revision)||value.revision<0||
    (value.deadline!==null&&!isTimestamp(value.deadline))||!isTimestamp(value.now)||typeof value.frozen!=='boolean')throw new Error('Scadenza regalo non disponibile.');
  return {gameId:value.gameId,revision:value.revision,deadline:value.deadline===null?null:new Date(value.deadline).toISOString(),now:new Date(value.now).toISOString(),frozen:value.frozen};
}
