import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const base='https://misskogut.github.io/Setka-web/polar/';
const rev=readFileSync('scripts/polar-pages-revision.txt','utf8').trim();
const digest=x=>createHash('sha256').update(x).digest('hex');
const paths=['standalone-v34.html','standalone-v34-cycle-logo3d.html','standalone-research-admin-v1.html','standalone-release.json','standalone-pulse-v1.mjs','research-v1/biosquish-v1.mjs','research-v1/polar-h10.mjs','research-v1/polar-analysis-v1.mjs','research-v1/polar-experiment-v1.mjs','research-v1/polar-admin-v1.mjs','research-v1/replay.mjs','research-v1/app.mjs'];
for(const path of paths){
 let error;
 for(let n=0;n<8;n++){
  try{const url=new URL(path,base);url.searchParams.set(path==='standalone-pulse-v1.mjs'||path==='research-v1/biosquish-v1.mjs'?'rev':'revision',rev);const response=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(12000)});if(!response.ok)throw Error('HTTP '+response.status);
   const body=Buffer.from(await response.arrayBuffer());if(digest(body)!==digest(readFileSync('polar/'+path)))throw Error('revision mismatch');
   if(path==='standalone-release.json'&&JSON.parse(body).build!==rev)throw Error('manifest revision mismatch');
   console.log('PASS '+url);error=null;break;
  }catch(e){error=e;if(n<7)await new Promise(r=>setTimeout(r,6000))}
 }
 if(error)throw Error(path+': '+error.message);
}
