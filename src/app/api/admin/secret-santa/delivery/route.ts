import {api,json} from '@/lib/api';
import {giftDeliveryStatus,requireDeliveryAdmin,saveGiftDelivery} from '@/lib/gift-delivery';
import {noQuery} from '@/lib/secret-santa';
export const GET=api(async(req:Request)=>{await requireDeliveryAdmin();noQuery(req);return json(await giftDeliveryStatus(null));});
export const POST=api(async(req:Request)=>{await requireDeliveryAdmin();return json(await saveGiftDelivery(req,null));});
