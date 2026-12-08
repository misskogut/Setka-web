import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const releases=[['polar',readFileSync('scripts/polar-pages-revision.txt','utf8').trim()],...readFileSync('scripts/polar-pages-releases.txt','utf8').split(/\r?\n/).map(x=>x.trim()).filter(x=>x&&!x.startsWith('#')).map(x=>x.split(/\s+/))];
const digest=x=>createHash('sha256').update(x).digest('hex');
const paths=['standalone-v34.html','standalone-v34-cycle-logo3d.html','standalone-research-admin-v1.html','standalone-release.json','standalone-pulse-v1.mjs','research-v1/biosquish-v1.mjs','research-v1/polar-h10.mjs','research-v1/polar-analysis-v1.mjs','research-v1/polar-experiment-v1.mjs','research-v1/polar-admin-v1.mjs','research-v1/replay.mjs','research-v1/app.mjs','standalone-user-ui-v34.js','standalone-states-v34.js','standalone-core-v34.js'];
const base='https://misskogut.github.io/Setka-web/',jobs=[],shared=new Set();
for(const [folder,rev] of releases){
  if(!/^polar(?:-\d{4}-\d{2}-\d{2}(?:-[a-z0-9-]+)?)?$/.test(folder)||!/^[a-f0-9]{40}$/.test(rev))throw Error('Invalid pinned release');
  for(const p of paths){const url=new URL(folder+'/'+p,base);url.searchParams.set(p==='standalone-pulse-v1.mjs'||p==='research-v1/biosquish-v1.mjs'?'rev':'revision',rev);jobs.push({url,local:folder+'/'+p,rev: p==='standalone-release.json'?rev:null})}
  const m=JSON.parse(readFileSync(folder+'/setka-preview-integrity-v1.json','utf8'));
  if(m.revision!==rev)throw Error('Packed revision mismatch '+folder);
  for(const e of m.shared)if(!shared.has(e.path)){shared.add(e.path);jobs.push({url:new URL('_setka-assets/'+e.path,base),local:'_setka-assets/'+e.path})}
}
async function check(job){
  let error;for(let n=0;n<8;n++){
    try{
      const response=await fetch(job.url,{cache:'no-store',signal:AbortSignal.timeout(12000)});
      if(!response.ok)throw Error('HTTP '+response.status);
      const body=Buffer.from(await response.arrayBuffer());
      if(digest(body)!==digest(readFileSync(job.local)))throw Error('revision mismatch');
      if(job.rev&&JSON.parse(body).build!==job.rev)throw Error('manifest revision mismatch');
      console.log('PASS '+job.url);return;
    }catch(e){error=e;if(n<7)await new Promise(r=>setTimeout(r,6000))}
  }
  throw Error(job.local+': '+error.message);
}
let cursor=0;
await Promise.all(Array.from({length:8},async()=>{while(cursor<jobs.length)await check(jobs[cursor++])}));
console.log('Verified '+releases.length+' pinned front/admin snapshots and '+shared.size+' immutable shared assets');
