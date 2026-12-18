import {api,json,onlyFields,readBody,ApiError} from '@/lib/api';
import {requireAdmin} from '@/lib/auth';
import {canViewSecretSantaPairs} from '@/lib/secret-santa-admin-reveal';
import {noQuery} from '@/lib/secret-santa';
import {officialFantaRpc} from '@/lib/fanta-official';

export const POST=api(async(req:Request)=>{
  const account=await requireAdmin();if(!canViewSecretSantaPairs(account))throw new ApiError(403,'Operazione non disponibile.');
  noQuery(req);onlyFields(await readBody(req),[]);
  const value=await officialFantaRpc('fanta_official_corrections_start');
  if(typeof value!=='object'||value===null||!('corrections' in value)||value.corrections!==true)throw new Error('Invalid correction status');
  return json({corrections:true});
});
