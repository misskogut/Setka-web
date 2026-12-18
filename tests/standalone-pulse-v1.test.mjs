import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';
import {PMD} from '../research-v1/polar-h10.mjs';
import {createPulseController} from '../standalone-pulse-v1.mjs';
import {bioSpiralLayout,buildOrbits} from '../research-v1/biosquish-v1.mjs';
import {parseHeartRateMeasurement,physioKind,relatePhysio,pulseByConfiguration} from '../research-v1/physiology.mjs';
import {buildData} from '../research-v1/model.mjs';
const packet=bytes=>new DataView(Uint8Array.from(bytes).buffer);
const real=(extra={})=>({id:'m1',participantId:'account:a',sessionId:'account:a::s1',metric:'heart_rate',value:73,unit:'bpm',sourceType:'ble_heart_rate',quality:'ok',observedAt:'2026-10-14T17:10:01Z',...extra});
function fixture({requestError,connectGate}={}){
  const records=[],events=[];let clock=Date.parse('2026-10-14T17:10:01Z'),counter=0,requests=0;
  const characteristic=new EventTarget();characteristic.startNotifications=async()=>characteristic;characteristic.stopNotifications=async()=>characteristic;
  const device=new EventTarget();device.id='fixture-only';device.name='Изолированный датчик';
  device.gatt={connect:async()=>{if(connectGate)await connectGate;return {getPrimaryService:async service=>{assert.equal(service,'heart_rate');return {getCharacteristic:async name=>{assert.equal(name,'heart_rate_measurement');return characteristic}}}}},disconnect:()=>{}};
  const data={physio:{samples:records,sources:[]}};
  const bluetooth={requestDevice:async options=>{requests++;assert.deepEqual(options,{filters:[{services:['heart_rate']}],optionalServices:['battery_service',PMD]});if(requestError)throw requestError;return device}};
  const C={id:prefix=>`${prefix}-${++counter}`,getData:()=>data,addPhysioSample:x=>records.push(x),save:()=>{},recordEvent:(...args)=>events.push(args)};
  const controller=createPulseController({C,bluetooth,now:()=>clock,context:()=>({sessionId:'s1',visitId:'v1',exposureId:'e1',patternVisible:true,patternId:'rgb-glitch-rings',configKey:'exact-key',frame:123.5,phase:'measured'})});
  const send=bytes=>{characteristic.value=packet(bytes);characteristic.dispatchEvent(new Event('characteristicvaluechanged'))};
  return {controller,records,events,device,send,setClock:n=>{clock=n},requests:()=>requests};
}
test('standard 8-bit and 16-bit heart rate, energy and multiple RR intervals decode exactly',()=>{
  assert.equal(parseHeartRateMeasurement(packet([0,73])).bpm,73);
  const x=parseHeartRateMeasurement(packet([31,44,1,23,0,0,4,0,2]));
  assert.equal(x.bpm,300);assert.equal(x.energyExpended,23);assert.deepEqual(x.rrMs,[1000,500]);assert.equal(x.contactSupported,true);assert.equal(x.contactDetected,true);
  for(const bytes of [[],[0],[1,40],[8,70,1],[16,70],[16,70,0],[16,70,0,4,1]])assert.equal(parseHeartRateMeasurement(packet(bytes)),null);
});
test('simulation, unverified origin, invalid timestamps and poor contact never become real readings',()=>{
  assert.equal(physioKind(real()),'real');
  for(const x of [real({sourceType:'demo_heart_rate'}),real({payload:{simulated:true}}),real({quality:'simulated'})])assert.equal(physioKind(x),'simulated');
  assert.equal(physioKind(real({sourceType:'unknown'})),'unverified');
  for(const x of [real({value:null}),real({value:0}),real({observedAt:null}),real({payload:{contactSupported:true,contactDetected:false}})])assert.equal(physioKind(x),'invalid');
});
test('connection waits for notifications; measurements keep the exact recorded session, frame and RR links',async()=>{
  const f=fixture();assert.equal(await f.controller.connect(),true);assert.equal(f.controller.state().last,null);
  f.send([16,73,0,4]);assert.equal(f.controller.state().live,true);assert.equal(f.records.length,2);
  assert.equal(f.records[0].sessionId,'s1');assert.equal(f.records[0].configKey,'exact-key');assert.equal(f.records[0].frame,123.5);assert.equal(f.records[0].payload.exposureId,'e1');assert.equal(f.records[1].payload.measurementId,f.records[0].payload.measurementId);
  assert.equal(f.records[1].value,1000);f.send([16,73,1]);assert.equal(f.records.length,2);assert.equal(f.controller.state().live,false);
});
test('poor sensor contact is retained for diagnosis and excluded from display and analysis',async()=>{
  const f=fixture();await f.controller.connect();f.send([4,73]);assert.equal(f.records[0].quality,'no_contact');assert.equal(f.controller.state().live,false);assert.match(f.controller.state().error,/контакт/);
});
test('stale readings and dropped connections are not shown as a live pulse',async()=>{
  const f=fixture();await f.controller.connect();f.send([0,73]);f.setClock(Date.parse(f.records[0].observedAt)+16000);assert.equal(f.controller.state().live,false);
  f.device.dispatchEvent(new Event('gattserverdisconnected'));assert.equal(f.controller.state().status,'disconnected');const count=f.records.length;f.send([0,90]);assert.equal(f.records.length,count);
});
test('cancelled chooser and connection failures are visible, never replaced by a demo',async()=>{
  for(const name of ['NotFoundError','NetworkError','NotAllowedError']){const f=fixture({requestError:Object.assign(new Error('fixture'),{name})});assert.equal(await f.controller.connect(),false);assert.ok(f.controller.state().error);assert.equal(f.records.length,0)}
});
test('disconnect during an unfinished connection cannot resurrect the sensor',async()=>{
  let resolve;const gate=new Promise(r=>{resolve=r}),f=fixture({connectGate:gate});const connecting=f.controller.connect();await Promise.resolve();await Promise.resolve();
  f.controller.disconnect();resolve();assert.equal(await connecting,false);assert.equal(f.controller.state().status,'idle');assert.equal(f.records.length,0);
});
test('double connection clicks do not create two sensor streams',async()=>{
  const f=fixture();const first=f.controller.connect();assert.equal(await f.controller.connect(),false);assert.equal(await first,true);assert.equal(f.requests(),1);
});
test('pulse matches an exact exposure for one participant, respects boundaries and does not invent overlay viewing',()=>{
  const exposure={id:'account:a::e1',exposureId:'e1',participantId:'account:a',sessionId:'account:a::s1',patternId:'rgb-glitch-rings',configKey:'exact',startedAt:'2026-10-14T17:10:00Z',endedAt:'2026-10-14T17:10:02Z'};
  const rows=[real({exposureId:'e1',configKey:'exact'}),real({id:'m2',participantId:'account:b'}),real({id:'m3',observedAt:exposure.endedAt}),real({id:'m4',payload:{patternVisible:false}})];
  const linked=relatePhysio(rows,[exposure]);assert.equal(linked[0].matchedExposure,exposure);assert.equal(linked[1].matchedExposure,null);assert.equal(linked[2].matchedExposure,null);assert.equal(linked[3].linkStatus,'outside-pattern');
  assert.equal(relatePhysio([real()],[exposure,{...exposure,id:'duplicate'}])[0].linkStatus,'ambiguous');
  const groups=pulseByConfiguration(rows,[exposure]);assert.equal(groups.length,1);assert.equal(groups[0].samples,1);assert.equal(groups[0].participants,1);assert.equal(groups[0].mean,73);
});
test('server contract qualifies local session identity and quarantines stored simulations',()=>{
  const out=buildData({accounts:[{tester_id:'a'}],archives:[{tester_id:'a',device_id:'d',payload:{sessions:[{id:'s1',startedAt:'2026-10-14T17:10:00Z'}],physio:{samples:[real({sessionId:'s1'}),real({id:'demo',sourceType:'demo_heart_rate',quality:'simulated'})]}}}],sources:[]});
  assert.equal(out.physio.length,1);assert.equal(out.physio[0].sessionId,'account:a::s1');assert.equal(out.excludedSimulatedPhysio,1);
});

test('removing the settings card keeps guests off, uses existing research consent and honors explicit refusal',()=>{
  const source=readFileSync(new URL('../standalone-replay-capture-v1.js',import.meta.url),'utf8');
  const start=source.indexOf('const enabled=()=>'),end=source.indexOf('  const viewport=',start),code=source.slice(start,end)+'enabled();';
  const check=(settings,account)=>vm.runInNewContext(code,{C:{getData:()=>({settings})},window:{__SETKA_TESTER_CABINET_V40__:{state:()=>account}}});
  assert.equal(check({},null),false);assert.equal(check({}, {authenticated:true,consented:false}),false);
  assert.equal(check({}, {authenticated:true,consented:true}),true);
  assert.equal(check({replayDetailsEnabled:false}, {authenticated:true,consented:true}),false);
});

test('Bio-Squish spiral keeps each pulse turn anchored while playback cursor advances',()=>{
  const first=Date.parse('2026-10-14T17:10:00Z');
  const samples=Array.from({length:90},(_,i)=>({metric:'heart_rate',sourceType:'ble_heart_rate',quality:'ok',value:72,observedAt:new Date(first+i*1000).toISOString()}));
  const orbits=buildOrbits(samples,first+90000);
  const layoutA=bioSpiralLayout(orbits,390,1.75,[0,0],false);
  const layoutB=bioSpiralLayout(orbits,390,1.75,[0,0],false);
  assert.deepEqual(layoutB,layoutA);
  assert.equal(layoutA.progress,orbits.length-1+orbits.at(-1).u);
  assert.ok(layoutA.step>0&&layoutA.angularStep>0);
  const history=bioSpiralLayout(orbits,390,1.75,[0,0],true);
  assert.equal(history.progress,layoutA.progress);
  assert.equal(history.angularStep,layoutA.angularStep);
});

test('GPU archive retains the live orbit index, radial coordinate and vertical coordinate across archival',async()=>{
 const {createBioArchiveBuffer}=await import('../research-v1/bio-gpu-projection.mjs');
 const {heart}=await import('../research-v1/biosquish-v1.mjs');
 const orbits=Array.from({length:40},(_,i)=>({t:i*800,d:800,h:75,u:1}));
 const points=()=>Float32Array.from(Array.from({length:193},(_,j)=>{const [x,y]=heart(j/192);return [x,y,0,x+3]}).flat());
 const buffer=createBioArchiveBuffer();
 for(const stride of [2,4,8,16]){
 const {entries}=buffer.update(orbits,points,{start:5,stop:35,stride,epoch:'test'});
 for(let i=5;i<35;i++){
 const v=entries[i-5].vertices,p=points(orbits[i]);
 for(let k=0;k<v.length;k+=3){
 const j=Math.round((v[k+2]-i)*192);
 assert.ok(j>=0&&j<=192);
 assert.ok(Math.abs(v[k+2]-(i+j/192))<0.000004);
 assert.equal(v[k],p[j*4+3]);assert.equal(v[k+1],p[j*4+1]);
 }
 assert.equal(v[2],i);assert.equal(v.at(-1),i+1);
 }
 }
});

test('chronology roll keeps the longitudinal axis fixed and rotates radial depth into height', async () => {
 const {chronologyProjection}=await import('../research-v1/biosquish-v1.mjs');
 const a=chronologyProjection(.4,.25,0);
 const b=chronologyProjection(.4,.25,Math.PI/2);
 assert.equal(a.x[0],b.x[0]);
 assert.equal(a.y[0],b.y[0]);
 assert.ok(Math.abs(b.x[1]-a.x[2])<1e-12);
 assert.ok(Math.abs(b.y[1]-a.y[2])<1e-12);
 assert.ok(Math.abs(b.y[2]+a.y[1])<1e-12);
});

test('60 BPM stays one beat per second across the full thirty-minute history', async () => {
 const {buildOrbits,bioSpiralLayout,heart}=await import('../research-v1/biosquish-v1.mjs');
 const start=1700000000000;
 const rows=Array.from({length:1800},(_,i)=>({
   metric:'heart_rate',sourceType:'ble_heart_rate',quality:'ok',value:60,
   observedAt:new Date(start+i*1000).toISOString()
 }));
 for(const minutes of [1,3,5,10,30]){
   const end=start+minutes*60000;
   const partial=buildOrbits(rows,end-250);
   const complete=buildOrbits(rows,end);
   assert.equal(complete.length,minutes*60);
   assert.equal(partial.at(-1).u,.75);
   assert.equal(complete.at(-1).u,1);
   assert.equal(partial.at(-1).t,complete.at(-1).t);
   assert.equal(complete.at(-1).d,1000);
   const previous=bioSpiralLayout(partial,390,.74,[2,2],true);
   const next=bioSpiralLayout(complete,390,.74,[2,2],true);
   assert.ok(Math.abs(previous.step-next.step)<.03);
   assert.deepEqual(heart(0),heart(1));
 }
});

test('archived heart sampling tightens as its physical pixel size grows', async () => {
 const {archivedPulseIndices,heart}=await import('../research-v1/biosquish-v1.mjs');
 let previous=0;
 for(const scale of [20,50,100,200,500,1000]){
   const indices=archivedPulseIndices(scale);
   assert.equal(indices[0],0);
   assert.equal(indices.at(-1),192);
   assert.ok(indices.length>=previous);
   previous=indices.length;
   for(let i=1;i<indices.length;i++){
     const j=indices[i-1],end=indices[i],a=heart(j/192),b=heart(end/192);
     for(let k=j+1;k<end;k++){
       const q=heart(k/192),f=(k-j)/(end-j);
       assert.ok(scale*Math.hypot(q[0]-(a[0]+(b[0]-a[0])*f),q[1]-(a[1]+(b[1]-a[1])*f))<=.35);
     }
   }
 }
});

test('ECG joins adjacent packets while preserving gaps where samples are missing', async () => {
 const {voltageReader}=await import('../research-v1/biosquish-v1.mjs');
 const read=voltageReader([
   {rate:100,end:10,samples:[0,10]},
   {rate:100,end:30,samples:[20,30]},
   {rate:100,end:60,samples:[50,60]}
 ]);
 assert.equal(read(15),15);
 assert.equal(read(40),null);
 assert.equal(read(10),10);
 assert.equal(read(20),20);
 assert.equal(read(60),60);
});

test('pulse trends mark a sustained increase and decrease without crossing gaps', async () => {
 const {pulseTrends}=await import('../research-v1/biosquish-v1.mjs');
 const rows=Array.from({length:61},(_,i)=>({t:i*1000,v:60+(i<=30?i:60-i)*.8}));
 const trends=pulseTrends(rows);
 assert.ok(trends.some(([label])=>label==='Учащение пульса'));
 assert.ok(trends.some(([label])=>label==='Замедление пульса'));
 const separated=rows.slice(0,10).map(x=>({...x,v:60})).concat(rows.slice(-10).map(x=>({...x,v:95})));
 assert.deepEqual(pulseTrends(separated),[]);
});

test('the archived ECG keeps the shape and extrema of a beat in an eight-minute overview', async () => {
 const {archiveEcgStride,ecgExtrema}=await import('../research-v1/biosquish-v1.mjs');
 const stride=archiveEcgStride(600,.74);
 assert.ok(stride<=8);
 assert.ok(archiveEcgStride(600,8)<stride);
 const points=[...ecgExtrema(129,stride,i=>i===42?95:i===45?-60:i===93?null:0)];
 assert.deepEqual(points[0],[0,0]);
 assert.deepEqual(points.at(-1),[129,0]);
 for(const point of [[42,95],[45,-60],[93,null]])assert.ok(points.some(x=>x[0]===point[0]&&x[1]===point[1]));
});
