import 'server-only';
import {ApiError,onlyFields,readBody} from '@/lib/api';
import {requireAdmin} from '@/lib/auth';
import {canPreviewFanta} from '@/lib/fanta-preview';
import {secretRpc,noQuery} from '@/lib/secret-santa';
import {revision} from '@/lib/simulations';
import {isTimestamp,isUuid} from '@/lib/simulation-contracts';
import {parseGiftDelivery} from '@/lib/gift-delivery-contracts';
export async function requireDeliveryAdmin() {
  const account=await requireAdmin();if(!canPreviewFanta(account))throw new ApiError(403,'Operazione non disponibile.');return account;
}
export async function giftDeliveryStatus(gameId:string|null) {
  return parseGiftDelivery(await secretRpc('gift_delivery_status',{p_game_id:gameId}));
}
export async function saveGiftDelivery(req:Request,gameId:string|null) {
  noQuery(req);const body=await readBody(req);onlyFields(body,['revision','requestId','deadline']);
  if(!isUuid(body.requestId)||(body.deadline!==null&&!isTimestamp(body.deadline)))throw new ApiError(400,'Data non valida.');
  return parseGiftDelivery(await secretRpc('set_gift_delivery',{p_game_id:gameId,p_revision:revision(body.revision),p_request_id:body.requestId,p_deadline:body.deadline}));
}
