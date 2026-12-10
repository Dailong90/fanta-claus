// Keep all online sources unchanged except this authorized profile preview block.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
const root=resolve(import.meta.dirname,'..'),work=resolve(root,'.local/fanta-profile-release');
const baseline=JSON.parse(readFileSync(resolve(work,'baseline.json'),'utf8'));
assert.equal(baseline.context.truncated,false);
const old=baseline.files.filter(f=>f.path.startsWith('src/')&&!f.type).map(f=>({file:f.path.slice(4),sha:f.uid}));
assert.equal(old.length,255);
const allowed=['src/app/admin/fanta/[id]/FantaEditor.tsx','src/app/profilo/page.tsx','src/app/profilo/ProfileEditor.tsx','src/app/profilo/squadra/page.tsx','src/app/profilo/squadra/FantaSquadView.tsx','src/components/ConditionalNavbar.tsx','src/components/team-album/TeamAlbum.tsx','src/components/team-album/TeamAlbum.module.css','src/lib/fanta-preview.ts'];
const inspect=process.argv.includes('--inspect');
const review=JSON.parse(readFileSync(resolve(root,'.local/fanta-work',inspect?'build.json':'manifest.json'),'utf8'));
if(!inspect){
  assert.equal(JSON.parse(readFileSync(resolve(root,'.local/fanta-work/browser-result.json'),'utf8')).ok,true);
  assert.equal(review.source,JSON.parse(readFileSync(resolve(root,'.local/fanta-work/build.json'),'utf8')).source);
}
const names=[...new Set([...old.map(f=>f.file),...allowed])].sort(),changed=[];
if(!inspect)for(const {file} of review.files)assert.ok(names.includes(file),'Unexpected source: '+file);
const files=names.map(file=>{
  assert.ok(!/(^|\/)\.(?:env|local|git)(?:\.|\/|$)/.test(file)&&!/^(?:tests|docs|scripts|supabase)\//.test(file));
  const bytes=readFileSync(resolve(review.source,file)),sha=createHash('sha1').update(bytes).digest('hex'),previous=old.find(f=>f.file===file);
  if(file==='next-env.d.ts')return{...previous,size:bytes.length};
  assert.equal(sha,createHash('sha1').update(readFileSync(resolve(root,file))).digest('hex'),'Changed since review: '+file);
  if(sha!==previous?.sha){assert.ok(allowed.includes(file),'Unexpected change: '+file);changed.push(file);}
  return{file,sha,size:bytes.length};
});
assert.deepEqual([...changed].sort(),[...allowed].sort());
if(!inspect){
  writeFileSync(resolve(work,'manifest.json'),JSON.stringify({baseline:baseline.id,source:review.source,files,changed},null,2));
  writeFileSync(resolve(work,'deployment-files.json'),JSON.stringify(files.map(f=>changed.includes(f.file)?{file:f.file,data:readFileSync(resolve(review.source,f.file)).toString('base64'),encoding:'base64'}:f)));
}
console.log(JSON.stringify({files:files.length,changed,source:review.source,inspect}));
