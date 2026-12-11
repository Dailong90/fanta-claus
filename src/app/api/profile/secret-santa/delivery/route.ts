import { api, json } from '@/lib/api';
import { requireAccount } from '@/lib/auth';
import { giftDeliveryStatus } from '@/lib/gift-delivery';
import { noQuery } from '@/lib/secret-santa';

export const GET = api(async (req: Request) => {
  await requireAccount();
  noQuery(req);
  return json(await giftDeliveryStatus(null));
});
