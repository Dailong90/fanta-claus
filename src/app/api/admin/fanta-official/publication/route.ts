import {api,json,onlyFields,readBody} from '@/lib/api';
import {noQuery} from '@/lib/secret-santa';
import {requireAdmin} from '@/lib/auth';
import {canViewSecretSantaPairs} from '@/lib/secret-santa-admin-reveal';
import {ApiError} from '@/lib/api';
import {officialFantaRpc} from '@/lib/fanta-official';

export const POST=api(async(req:Request)=>{
  const account=await requireAdmin();
  if(!canViewSecretSantaPairs(account))throw new ApiError(403,'Operazione non disponibile.');
  noQuery(req);onlyFields(await readBody(req),[]);
  const value=await officialFantaRpc('fanta_official_results_publish');
  if(typeof value!=='object'||value===null||!('published' in value)||value.published!==true)throw new Error('Invalid publication result');
  return json({published:true});
});
