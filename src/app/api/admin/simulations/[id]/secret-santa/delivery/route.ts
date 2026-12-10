import {api,json} from '@/lib/api';
import {giftDeliveryStatus,requireDeliveryAdmin,saveGiftDelivery} from '@/lib/gift-delivery';
import {noQuery} from '@/lib/secret-santa';
import {simulationId} from '@/lib/simulations';
type Context={params:Promise<{id:string}>};
export const GET=api(async(req:Request,context:Context)=>{await requireDeliveryAdmin();noQuery(req);return json(await giftDeliveryStatus(simulationId((await context.params).id)));});
export const POST=api(async(req:Request,context:Context)=>{await requireDeliveryAdmin();return json(await saveGiftDelivery(req,simulationId((await context.params).id)));});
