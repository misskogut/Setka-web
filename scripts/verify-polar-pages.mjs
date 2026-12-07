import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const releases=[['polar',readFileSync('scripts/polar-pages-revision.txt','utf8').trim()],...readFileSync('scripts/polar-pages-releases.txt','utf8').split(/\r?\n/).map(x=>x.trim()).filter(x=>x&&!x.startsWith('#')).map(x=>x.split(/\s+/))];
const digest=x=>createHash('sha256').update(x).digest('hex');
const paths=['standalone-v34.html','standalone-v34-cycle-logo3d.html','standalone-research-admin-v1.html','standalone-release.json','standalone-pulse-v1.mjs','research-v1/biosquish-v1.mjs','research-v1/polar-h10.mjs','research-v1/polar-analysis-v1.mjs','research-v1/polar-experiment-v1.mjs','research-v1/polar-admin-v1.mjs','research-v1/replay.mjs','research-v1/app.mjs'];
for(const [folder,rev] of releases){
 if(!/^polar(?:-\d{4}-\d{2}-\d{2}(?:-[a-z0-9-]+)?)?$/.test(folder)||!/^[a-f0-9]{40}$/.test(rev))throw Error('Invalid pinned release');
 const base='https://misskogut.github.io/Setka-web/'+folder+'/';
 for(const path of [...paths,'standalone-user-ui-v34.js','standalone-states-v34.js','standalone-core-v34.js']){
 let error;
 for(let n=0;n<8;n++){
  try{const url=new URL(path,base);url.searchParams.set(path==='standalone-pulse-v1.mjs'||path==='research-v1/biosquish-v1.mjs'?'rev':'revision',rev);const response=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(12000)});if(!response.ok)throw Error('HTTP '+response.status);
   const body=Buffer.from(await response.arrayBuffer());if(digest(body)!==digest(readFileSync(folder+'/'+path)))throw Error('revision mismatch');
   if(path==='standalone-release.json'&&JSON.parse(body).build!==rev)throw Error('manifest revision mismatch');
   console.log('PASS '+url);error=null;break;
  }catch(e){error=e;if(n<7)await new Promise(r=>setTimeout(r,6000))}
 }
 if(error)throw Error(path+': '+error.message);
}

}
