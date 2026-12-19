import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read=p=>fs.readFileSync(p,'utf8');
const fan=read('standalone-fan-v1.js');
const scope={Math};vm.createContext(scope);
vm.runInContext('const {sin,cos,PI,abs}=Math,T=2*PI;'+fan.slice(fan.indexOf('function frameContext('),fan.indexOf('window.SetkaFanV1={'))+';this.frameContext=frameContext',scope);
function makePen(){
 const arcs=[],lines=[];
 const identity={a:1,b:0,c:0,d:1,e:0,f:0,inverse(){return this},multiply(){return this}};
 const pen=new Proxy({canvas:{width:180,height:180},getTransform(){return identity},arc(x,y,r){arcs.push([x,y,r])},moveTo(x,y){lines.push([x,y])},lineTo(x,y){lines.push([x,y])}}, {get(o,k){return k in o?o[k]:()=>{}},set(o,k,v){o[k]=v;return true}});
 return {pen,arcs,lines};
}
const ctx=(pen,yaw=.4,pitch=.31)=>scope.frameContext(pen,180,180,90,{glyph:-1,motion:-1,space:true,yaw,pitch});
const registryScope={console,Math,window:{},document:{currentScript:{dataset:{patternId:'stereo-dna-trails'}}}};
vm.createContext(registryScope);
vm.runInContext(read('standalone-pattern-registry-v1.js'),registryScope);
const reg=registryScope.window.SetkaPatternRegistryV1;
const trailSource=read('standalone-pattern-stereo-dna-trails.js');
reg.register(JSON.parse(trailSource.split('SETKA_PATTERN_DESCRIPTOR')[1].split('END_')[0].trim()));
vm.runInContext(read('standalone-pattern-renderers-v1.js'),registryScope);
vm.runInContext(trailSource,registryScope);
test('rigid projection preserves 3D lengths; planar lines remain straight',()=>{
 const {pen}=makePen(),v=ctx(pen).setkaView;
 const a=v.projectXYZ(19,28,31),b=v.projectXYZ(-10,8,-7);
 assert.ok(Math.abs(Math.hypot(...a.map((x,i)=>x-b[i]))-Math.hypot(29,20,38))<1e-8);
 const x=v.projectLocal(20,50),y=v.projectLocal(100,130),m=v.projectLocal(60,90);
 assert.ok(m.every((q,i)=>Math.abs(q-(x[i]+y[i])/2)<1e-8));
});
test('3D octopus thumbnail invokes native renderer and responds to camera',()=>{
 function render(yaw,thumbnail){const {pen,arcs}=makePen(),t=ctx(pen,yaw),c=reg.defaults('tentacle-orbit');reg.render(t,180,180,c,90,thumbnail,'tentacle-orbit');assert.equal(t.setkaView.native,true);assert.ok(arcs.length>10);assert.ok(arcs.flat().every(Number.isFinite));return arcs}
 const a=render(.4,true),b=render(1.1,true),g=render(.4,false);
 assert.equal(a.length,g.length);assert.notDeepEqual(a,b);
});
test('DNA and living trails send nonzero depth to the same rigid camera',()=>{
 for(const id of ['stereo-dna','stereo-dna-trails']){
  const {pen,arcs,lines}=makePen(),t=ctx(pen),v=t.setkaView,project=v.projectXYZ,points=[];
  v.projectXYZ=(x,y,z)=>{points.push([x,y,z]);return project(x,y,z)};
  reg.render(t,180,180,reg.defaults(id),90,true,id);
  assert.equal(v.native,true);assert.ok(points.length>30);assert.ok(points.some(p=>p[2]>1)&&points.some(p=>p[2]<-1));assert.ok([...arcs,...lines].flat().every(Number.isFinite));
 }
});
test('glass shell has distinct content layer during card rotation',()=>{
 const s=read('standalone-catalog-depth-v1.js');assert.match(s,/::before/);assert.match(s,/width:78%;height:78%/);assert.match(s,/createRadialGradient/);assert.match(s,/drawImage\(canvas,p.x-inside\/2/);
});

test('3D DNA preview frames readable central intact turns rather than the entire long strand',()=>{for(const id of ['stereo-dna','stereo-dna-trails']){const {pen}=makePen(),t=ctx(pen),v=t.setkaView,project=v.projectXYZ,points=[];v.projectXYZ=(x,y,z)=>{points.push([x,y,z]);return project(x,y,z)};const c=reg.defaults(id);reg.render(t,180,180,c,90,true,id);const ys=points.map(p=>p[1]),span=Math.max(...ys)-Math.min(...ys);assert.ok(span>c.spacing*15&&span<c.spacing*c.numPoints*.6);assert.equal(c.numPoints,reg.defaults(id).numPoints)}});
