// Release only the reviewed shared team cards, against the current online snapshot.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
const root=resolve(import.meta.dirname,'..'),work=resolve(root,'.local/fanta-work');
const baseline=JSON.parse(readFileSync(resolve(work,'cards-production-baseline.json'),'utf8'));
const review=JSON.parse(readFileSync(resolve(work,'manifest.json'),'utf8'));
assert.equal(JSON.parse(readFileSync(resolve(work,'browser-result.json'),'utf8')).ok,true);
assert.equal(baseline.deployment.project.id,'prj_fe2BS9SXxnIqJICfg1z2ATEBy200');
assert.ok(baseline.deployment.alias.includes('fanta-claus.vercel.app'));
const old=baseline.files.filter(f=>f.path.startsWith('src/')&&!f.type).map(f=>({file:f.path.slice(4),sha:f.uid}));
assert.equal(old.length,250);
const allowed=['src/components/TeamBuilder.tsx','src/components/TeamBuilderCards.tsx','src/app/admin/fanta/[id]/FantaEditor.tsx'];
const paths=[...new Set([...old.map(f=>f.file),...review.files.map(f=>f.file)])].sort();
const changed=[];
const manifest=paths.map(file=>{
  assert.ok(!/(^|\/)\.(?:env|local|git)(?:\.|\/|$)/.test(file)&&!/^(?:tests|docs|supabase|scripts)\//.test(file));
  const bytes=readFileSync(resolve(review.source,file)),sha=createHash('sha1').update(bytes).digest('hex');
  assert.equal(sha,createHash('sha1').update(readFileSync(resolve(root,file))).digest('hex'),'Workspace changed since review: '+file);
  if(!old.some(f=>f.file===file&&f.sha===sha)){assert.ok(allowed.includes(file),'Unexpected runtime change: '+file);changed.push(file);}
  return{file,sha,size:bytes.length};
});
assert.deepEqual([...changed].sort(),[...allowed].sort());
const files=manifest.map(f=>changed.includes(f.file)?{file:f.file,data:readFileSync(resolve(review.source,f.file)).toString('base64'),encoding:'base64'}:{file:f.file,sha:f.sha,size:f.size});
writeFileSync(resolve(work,'cards-deployment-files.json'),JSON.stringify(files));
writeFileSync(resolve(work,'cards-release-manifest.json'),JSON.stringify({baseline:baseline.deployment.id,source:review.source,files:manifest,changed},null,2));
console.log(JSON.stringify({files:files.length,changed}));
