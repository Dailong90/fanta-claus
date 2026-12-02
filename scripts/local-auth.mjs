import { setTimeout as delay } from 'node:timers/promises';
// All callers obtain these endpoints from localRuntime.status(), never environment variables.
export function localAuth({ apiUrl, mailUrl, key, appOrigin }) {
  async function call(path, body, token, schema = 'fc_api', method = 'POST') {
    const response = await fetch(apiUrl + path, { method, redirect:'error', signal:AbortSignal.timeout(15_000), headers:{ apikey:key, ...(token ? { Authorization:`Bearer ${token}` } : {}), 'Content-Type':'application/json','Content-Profile':schema,'Accept-Profile':schema }, ...(body === undefined ? {} : { body:JSON.stringify(body) }) });
    let data; try { data = await response.json(); } catch { data = null; }
    return { status:response.status, data };
  }
  const rpc = (name,args,token) => call(`/rest/v1/rpc/${name}`,args,token);
  async function requestLink(email, createUser, request) {
    const before = await (await fetch(mailUrl+'/api/v1/messages',{ redirect:'error' })).json();
    const seen = new Set((before.messages ?? []).map(m=>m.ID));
    const result = request ? await request() : await call(`/auth/v1/otp?redirect_to=${encodeURIComponent(appOrigin+'/auth/confirm')}`,{ email,create_user:createUser });
    if (result.status < 200 || result.status >= 300) throw new Error(`Richiesta Magic Link locale fallita (${result.status}).`);
    const until = Date.now()+20_000;
    while (Date.now()<until) {
      const inbox = await (await fetch(mailUrl+'/api/v1/messages',{ redirect:'error' })).json();
      for (const m of inbox.messages ?? []) {
        if (seen.has(m.ID) || !(m.To ?? []).some(r=>r.Address?.toLowerCase()===email.toLowerCase())) continue;
        const full = await (await fetch(mailUrl+`/api/v1/message/${encodeURIComponent(m.ID)}`,{ redirect:'error' })).json();
        const match = `${full.HTML ?? ''} ${full.Text ?? ''}`.match(/token_hash=([a-zA-Z0-9_-]+)/);
        if (match) return match[1];
      }
      await delay(200);
    }
    throw new Error('Email locale non trovata in Mailpit.');
  }
  return { call,rpc,requestLink };
}
