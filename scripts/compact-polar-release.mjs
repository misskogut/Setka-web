// Immutable preview runtime packer. The normal root deployment is untouched.
// Build against each pinned Git revision first. Only then pack browser assets.
// Shared files are content-addressed, never overwritten with different bytes.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const hash=b=>createHash('sha256').update(b).digest('hex');
const slash=p=>p.split(path.sep).join('/');
const manifest='setka-preview-integrity-v1.json';
const directKeep=new Set(['standalone-v34.html','standalone-v34-cycle-logo3d.html','standalone-research-admin-v1.html','standalone-release.json','standalone-pulse-v1.mjs','research-v1/biosquish-v1.mjs','research-v1/polar-h10.mjs','research-v1/polar-analysis-v1.mjs','research-v1/polar-experiment-v1.mjs','research-v1/polar-admin-v1.mjs','research-v1/replay.mjs','research-v1/app.mjs','standalone-user-ui-v34.js','standalone-states-v34.js','standalone-core-v34.js']);
// Runtime entry families and all dynamically selected pattern packages are retained.
// Other source trees (tests, docs, unrelated projects, rescue archives) remain
// at the normal site root and in Git, not duplicated under each app preview.
const webExt=/\.(?:html?|m?js|css|json|wasm|png|jpe?g|gif|webp|svg|ico|woff2?|ttf|otf|mp3|wav|ogg|mp4|webm)$/i;
const textExt=/\.(?:html?|m?js|css|json)$/i;
function filesIn(root,dir=''){
  const out=[];
  for(const item of fs.readdirSync(path.join(root,dir),{withFileTypes:true})){
    if(item.name.startsWith('.'))continue;
    const p=dir?dir+'/'+item.name:item.name;
    if(item.isDirectory())out.push(...filesIn(root,p));
    else if(item.isFile())out.push(p);
    else throw Error('Nonregular preview file: '+p);
  }
  return out.sort();
}
function initialRuntime(p){
  if(!webExt.test(p))return false;
  if(!p.includes('/'))return /^(standalone-|app(?:-v\d+)?(?:-|\.js)|admin(?:-|\.js|\.html)|research(?:-|\.js)|styles\.css$|experience-v2\.css$|setka-pattern-manifest-v1\.json$|index\.html$)/.test(p);
  if(p.startsWith('research-v1/'))return !p.startsWith('research-v1/sql/');
  if(p.startsWith('core/'))return true;
  if(/^experiments\/[^/]+\.(?:m?js|css|html|json)$/i.test(p))return true;
  return /^experiments\/alma-cycle-source\/(?:dist\/|index\.html$|cycle-link-v1\.js$)/.test(p);
}
function localRefs(code,owner,all){
  const found=new Set();
  const accept=raw=>{
    const s=raw.split(/[?#]/)[0].replace(/&amp;/g,'&');
    if(!s||/^(?:[a-z]+:|\/\/|#)/i.test(s)||s.startsWith('/'))return;
    for(const p of [path.posix.normalize(path.posix.join(path.posix.dirname(owner),s)),path.posix.normalize(s)]){
      if(all.has(p))found.add(p);
    }
  };
  // Quoted literals cover HTML attributes, module imports, URL/fetch calls,
  // dynamic loader constants and JSON references. CSS may use unquoted URLs.
  for(const m of code.matchAll(/["']((?:\.{1,2}\/)?[a-zA-Z0-9_./-]+\.[a-zA-Z0-9]{1,8}(?:[?#][^"'\r\n]*)?)["']/g))accept(m[1]);
  for(const m of code.matchAll(/url\(\s*([^"'()\s]+)\s*\)/g))accept(m[1]);
  // Preserve entire runtime directory when a path is assembled at runtime.
  for(const m of code.matchAll(/["']((?:\.{1,2}\/)?(?:[a-zA-Z0-9_-]+\/)+)["']/g)){
    for(const prefix of [path.posix.normalize(path.posix.join(path.posix.dirname(owner),m[1])),path.posix.normalize(m[1])]){
      if(prefix==='.'||prefix.startsWith('../'))continue;
      for(const p of all)if(p.startsWith(prefix.replace(/\/?$/,'/'))&&webExt.test(p))found.add(p);
    }
  }
  return found;
}
function runtimeClosure(root,files){
  const all=new Set(files),keep=new Set(files.filter(initialRuntime)),queue=[...keep];
  for(let i=0;i<queue.length;i++){
    const p=queue[i];if(!textExt.test(p))continue;
    const src=fs.readFileSync(path.join(root,p),'utf8');
    for(const dep of localRefs(src,p,all))if(!keep.has(dep)){keep.add(dep);queue.push(dep)}
  }
  for(const p of directKeep)if(!keep.has(p))throw Error('Missing required preview asset '+p);
  return keep;
}
// Only audited classic entry scripts and self-contained styles are eligible.
// Modules, dynamically loaded renderers, direct public verification paths and
// code that depends on script location stay in their historical directories.
const shareCandidates=new Set([
  'styles.css','experience-v2.css','standalone-sheets-v1.css','standalone-desktop-v1.css','standalone-note-dictation-v1.css',
  'standalone-observations-v1.js','standalone-panel-resize-v1.js','standalone-auto-optimizer-v1.js','standalone-data-scope-v1.js',
  'standalone-inline-actions-v1.js','standalone-note-dictation-v1.js','standalone-sheets-v1.js','standalone-session-states-v34.js',
  'standalone-session-patterns-v34.js','standalone-state-timeline-v34.js','standalone-favorites-repair-v34.js',
  'standalone-favorite-native-guard-v34.js','standalone-advanced-v34.js','standalone-analysis-v34.js','standalone-explore-v34.js',
  'standalone-activity-v1.js','standalone-runtime-v34.js','standalone-bootstrap-v34.js','standalone-controls-v34.js',
  'standalone-note-snapshot-fix-v34.js','standalone-privacy-contract-v40.js','standalone-account-exposure-v2.js',
  'standalone-guest-telemetry-v2.js','standalone-guest-journey-v3.js','standalone-account-journey-v1.js'
]);
function safeAsset(p,source){
  if(!shareCandidates.has(p)||directKeep.has(p))return false;
  if(p.endsWith('.css'))return !/\burl\s*\(|@import\b|sourceMappingURL/i.test(source);
  return !/currentScript|import\.meta|(?:\bimport\s*\(|\bimport\s+[^;]*?from\s*["']|\bexport\s)|sourceMappingURL|document\.scripts|querySelectorAll\s*\(\s*["']script/i.test(source);
}
function rewriteHtml(source,owner,p,shared){
  const rel=path.posix.relative(path.posix.dirname(owner), '../_setka-assets/'+shared);
  const attr=p.endsWith('.css')?'href':'src';
  const tag=p.endsWith('.css')?'link':'script';
  const rx=new RegExp('<'+tag+'\\b[^>]*>','gi');
  return source.replace(rx,html=>{
    if(tag==='script'&&/\btype\s*=\s*["']module["']/i.test(html))return html;
    if(tag==='link'&&!/\brel\s*=\s*["']stylesheet["']/i.test(html))return html;
    return html.replace(new RegExp('(\\b'+attr+'\\s*=\\s*)(["\\\'])([^"\\\']+)\\2','i'),(full,prefix,q,url)=>{
      const clean=url.split(/[?#]/)[0];
      if(/^(?:[a-z]+:|\/)/i.test(clean)||path.posix.normalize(path.posix.join(path.posix.dirname(owner),clean))!==p)return full;
      return prefix+q+rel+q;
    });
  });
}
function digestFile(file){return hash(fs.readFileSync(file))}
function pack(root,rev,pool){
  const before=filesIn(root),keep=runtimeClosure(root,before);
  let bytesBefore=0;for(const p of before)bytesBefore+=fs.statSync(path.join(root,p)).size;
  function cleanDirectories(dir){
    for(const item of fs.readdirSync(dir,{withFileTypes:true})){
      const f=path.join(dir,item.name);
      if(item.name.startsWith('.'))fs.rmSync(f,{recursive:true,force:true});
      else if(item.isDirectory()){cleanDirectories(f);if(!fs.readdirSync(f).length)fs.rmdirSync(f)}
    }
  }
  // The workspace is disposable. All historical source stays in Git.
  for(const p of before)if(!keep.has(p))fs.unlinkSync(path.join(root,p));
  const htmls=[...keep].filter(p=>/\.html?$/i.test(p));
  const text=new Map([...keep].filter(p=>textExt.test(p)).map(p=>[p,fs.readFileSync(path.join(root,p),'utf8')]));
  const shared=[];
  for(const p of shareCandidates){
    if(!keep.has(p)||!safeAsset(p,text.get(p)||''))continue;
    const bytes=fs.readFileSync(path.join(root,p)),digest=hash(bytes),target=digest+'/'+path.posix.basename(p);
    const rewritten=new Map();for(const h of htmls){const old=text.get(h),next=rewriteHtml(old,h,p,target);if(next!==old)rewritten.set(h,next)}
    if(!rewritten.size)continue;
    // No guessing about secondary loaders: if any surviving local reference
    // names this asset outside the rewritten tags, retain the local file.
    // Ignore the exact immutable shared URLs just introduced.
    const needle=path.posix.basename(p);
    let localRef=false;
    for(const [owner,src] of text){
      if(owner===p)continue;
      const code=(rewritten.get(owner)||src).replaceAll('/_setka-assets/'+target,'/_setka-assets/immutable');
      if(code.includes(needle)){localRef=true;break}
    }
    if(localRef)continue;
    const dest=path.join(pool,target);fs.mkdirSync(path.dirname(dest),{recursive:true});
    if(!fs.existsSync(dest)||digestFile(dest)!==digest)fs.writeFileSync(dest,bytes);
    for(const [h,next] of rewritten){fs.writeFileSync(path.join(root,h),next);text.set(h,next)}
    fs.unlinkSync(path.join(root,p));keep.delete(p);text.delete(p);shared.push({path:target,sha256:digest});
  }
  cleanDirectories(root);
  const entries=[...keep].sort().map(p=>({path:p,sha256:digestFile(path.join(root,p)),bytes:fs.statSync(path.join(root,p)).size}));
  const meta={schema:1,revision:rev,entries,shared:shared.sort((a,b)=>a.path.localeCompare(b.path))};
  fs.writeFileSync(path.join(root,manifest),JSON.stringify(meta)+'\n');
  console.log('Preview '+rev.slice(0,12)+': '+before.length+' files / '+bytesBefore+' bytes -> '+entries.length+' local files / '+entries.reduce((n,e)=>n+e.bytes,0)+' bytes; '+shared.length+' immutable shared references');
  verify(root,rev,pool);
}
function verify(root,rev,pool){
  const m=JSON.parse(fs.readFileSync(path.join(root,manifest),'utf8'));
  if(m.schema!==1||m.revision!==rev||!Array.isArray(m.entries)||!Array.isArray(m.shared))throw Error('Invalid cached preview revision');
  const expected=new Set(m.entries.map(e=>e.path));
  for(const p of directKeep)if(!expected.has(p))throw Error('Missing required preview '+p);
  for(const e of m.entries){
    if(e.path.startsWith('/')||e.path.split('/').includes('..')||digestFile(path.join(root,e.path))!==e.sha256)throw Error('Preview digest mismatch '+e.path);
  }
  for(const e of m.shared){
    if(!/^[a-f0-9]{64}\/[a-zA-Z0-9_.-]+$/.test(e.path)||e.path.split('/')[0]!==e.sha256||digestFile(path.join(pool,e.path))!==e.sha256)throw Error('Shared digest mismatch '+e.path);
  }
  const actual=filesIn(root).filter(p=>p!==manifest);
  if(actual.length!==expected.size||actual.some(p=>!expected.has(p)))throw Error('Unexpected cached preview files');
}
function selfTest(){
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'setka-preview-test-')),pool=path.join(tmp,'pool');
  try{
    const setup=(name,source)=>{
      const root=path.join(tmp,name);fs.mkdirSync(root);
      for(const p of directKeep){const file=path.join(root,p);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,p.endsWith('.html')?'<script src="standalone-panel-resize-v1.js?v=1"></script><script src="standalone-inline-actions-v1.js"></script><link rel="stylesheet" href="styles.css">':'{}')}
      fs.writeFileSync(path.join(root,'standalone-panel-resize-v1.js'),source);
      fs.writeFileSync(path.join(root,'standalone-inline-actions-v1.js'),'const scriptBase=document.currentScript.src;');
      fs.writeFileSync(path.join(root,'styles.css'),'body {color: red;}');
      fs.mkdirSync(path.join(root,'tests'));fs.writeFileSync(path.join(root,'tests','fixture.js'),'unused');
      fs.mkdirSync(path.join(root,'body-snapshot-rescue'));fs.writeFileSync(path.join(root,'body-snapshot-rescue','data-00.txt'),'unused');
      fs.writeFileSync(path.join(root,'standalone-pattern-fixture.js'),'const s=1;');
      return root;
    };
    const a=setup('a','window.example=1;'),b=setup('b','window.example=1;'),c=setup('c','window.example=2;');
    for(const [root,r] of [[a,'a'.repeat(40)],[b,'b'.repeat(40)],[c,'c'.repeat(40)]])pack(root,r,pool);
    const ma=JSON.parse(fs.readFileSync(path.join(a,manifest))),mb=JSON.parse(fs.readFileSync(path.join(b,manifest))),mc=JSON.parse(fs.readFileSync(path.join(c,manifest)));
    assert.equal(ma.shared.length,2);assert.deepEqual(ma.shared,mb.shared);assert.notDeepEqual(ma.shared,mc.shared);
    assert.equal(filesIn(pool).length,3);assert.ok(fs.existsSync(path.join(a,'standalone-inline-actions-v1.js')));
    assert.ok(fs.existsSync(path.join(a,'standalone-pattern-fixture.js')));
    assert.ok(!fs.existsSync(path.join(a,'tests','fixture.js')));
    assert.ok(!fs.existsSync(path.join(a,'body-snapshot-rescue','data-00.txt')));
    assert.ok(fs.readFileSync(path.join(a,'standalone-v34.html'),'utf8').includes('../_setka-assets/'));
    fs.writeFileSync(path.join(a,'standalone-v34.html'),'corrupt');
    assert.throws(()=>verify(a,'a'.repeat(40),pool),/digest mismatch/);
    console.log('PASS preview packing, immutable sharing, changed bytes, location-sensitive fallback, digest validation');
  }finally{fs.rmSync(tmp,{recursive:true,force:true})}
}
const args=process.argv.slice(2);
if(args[0]==='--self-test')selfTest();
else if(args[0]==='--verify')verify(...args.slice(1));
else pack(...args);
