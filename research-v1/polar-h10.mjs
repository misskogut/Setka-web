import {rrQuality,sampleEntropy,movement} from './polar-lab-v1.mjs';
import {rrSpectrum} from './polar-analysis-v1.mjs';
// Additive Polar H10 adapter. Existing GATT heart-rate controller owns the connection.
export const PMD='fb005c80-02e7-f387-1cad-8acd2d8df0c8';
const CONTROL='fb005c81-02e7-f387-1cad-8acd2d8df0c8', DATA='fb005c82-02e7-f387-1cad-8acd2d8df0c8';
export const isPolarH10=name=>/^Polar H10(?:\s|$)/i.test(name||'');
export function decodePolarFrame(v){
 if(!v||v.byteLength<10)return null;
 const type=v.getUint8(0),format=v.getUint8(9),sensorTimeNs=v.getBigUint64(1,true).toString(),samples=[];
 if(type===0&&format===0&&(v.byteLength-10)%3===0){
  for(let i=10;i<v.byteLength;i+=3){let x=v.getUint8(i)|(v.getUint8(i+1)<<8)|(v.getUint8(i+2)<<16);if(x&0x800000)x-=0x1000000;samples.push(x)}
  return {metric:'ecg',unit:'uV',rate:130,sensorTimeNs,format,samples};
 }
 if(type===2&&format<=2){const width=format+1;if((v.byteLength-10)%(width*3))return null;
  for(let i=10;i<v.byteLength;i+=width*3){const xyz=[];for(let j=0;j<3;j++){const k=i+j*width;let x=0;for(let b=0;b<width;b++)x|=v.getUint8(k+b)<<(8*b);if(x&(1<<(width*8-1)))x-=2**(width*8);xyz.push(x)}samples.push(xyz)}
  return {metric:'accelerometer',unit:'mg',rate:50,sensorTimeNs,format,samples};
 }
 return null;
}
// Estimate short-window HRV only for ordered, contiguous, quality-checked RR.
export function hrvWindows(rows,{windowMs=60000,minIntervals=30}={}){
 const groups=new Map();
 for(const r of rows||[]){
  if(r.metric!=='rr_interval'||r.sourceType!=='ble_heart_rate'||r.quality!=='ok'||r.payload?.simulated||r.simulated||!isPolarH10(r.deviceName)||!Number.isInteger(r.payload?.rrIndex)||!Number.isFinite(r.payload?.beatAtMs)||!r.sourceId||!r.payload?.connectionId)continue;
  const k=JSON.stringify([r.participantId||null,r.sourceId,r.payload.connectionId,r.sessionId||null,r.visitId||null,r.phase||null,r.payload?.protocolId||null,r.payload?.protocolStage||null]);
  if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r);
 }
 const out=[];
 for(const group of groups.values()){
  group.sort((a,b)=>a.payload.beatAtMs-b.payload.beatAtMs||a.payload.rrIndex-b.payload.rrIndex);
  let segment=[],previous=null;
  function finish(){if(segment.length<minIntervals)return;const duration=segment.reduce((a,r)=>a+Number(r.value),0);if(duration<windowMs*.85)return;
   const vals=segment.map(r=>Number(r.value)),mean=vals.reduce((a,b)=>a+b,0)/vals.length,diff=vals.slice(1).map((x,i)=>x-vals[i]);
   const u=diff.map(x=>x/Math.SQRT2),v=vals.slice(1).map((x,i)=>(x+vals[i])/Math.SQRT2);const sampleSD=a=>{const m=a.reduce((x,y)=>x+y,0)/a.length;return Math.sqrt(a.reduce((x,y)=>x+(y-m)**2,0)/(a.length-1))};
   out.push({start:new Date(segment[0].payload.beatAtMs-vals[0]).toISOString(),end:new Date(segment.at(-1).payload.beatAtMs).toISOString(),intervals:vals.length,durationMs:duration,meanHr:60000/mean,quality:rrQuality(vals),entropy:windowMs>=300000?sampleEntropy(vals):null,rr:vals,protocolId:segment[0].payload?.protocolId||null,protocolStage:segment[0].payload?.protocolStage||null,patternId:segment.every(r=>r.patternId===segment[0].patternId)?segment[0].patternId||null:null,configKey:segment.every(r=>r.configKey===segment[0].configKey)?segment[0].configKey||null:null,musicKey:segment.every(r=>r.payload?.musicKey===segment[0].payload?.musicKey)?segment[0].payload?.musicKey||null:null,spectrum:windowMs>=300000?rrSpectrum(vals):null,sd1:sampleSD(u),sd2:sampleSD(v),rmssd:Math.sqrt(diff.reduce((a,b)=>a+b*b,0)/diff.length),sdnn:Math.sqrt(vals.reduce((a,b)=>a+(b-mean)**2,0)/(vals.length-1)),pnn50:100*diff.filter(x=>Math.abs(x)>50).length/diff.length,participantId:segment[0].participantId||null,sessionId:segment[0].sessionId||null,deviceName:segment[0].deviceName});
  }
  for(const r of group){const val=Number(r.value),t=r.payload.beatAtMs;if(val<300||val>2000||!Number.isFinite(val)){finish();segment=[];previous=null;continue}
   if(previous!==null&&Math.abs(t-previous-val)>250){finish();segment=[]}
   segment.push(r);previous=t;if(segment.reduce((a,x)=>a+Number(x.value),0)>=windowMs){finish();segment=[]}
  }finish();
 }
 return out.sort((a,b)=>Date.parse(a.end)-Date.parse(b.end));
}
const POLAR_API='https://gfchgaphzhxufwdhrcis.supabase.co/functions/v1/setka-polar-v1',PUB='sb_publishable_1jL-x9_kp6rpfGghpSp_OA_OiXDnvsv';
export function polarSession(){for(const k of ['localStorage','sessionStorage'])try{const x=JSON.parse(window[k].getItem('setka-v40:cabinet-session')||'null');if(x?.token)return x.token}catch(_){}return null}
export async function polarRequest(action,body={}){const r=await fetch(POLAR_API,{method:'POST',headers:{'Content-Type':'application/json',apikey:PUB},body:JSON.stringify({action,...body}),cache:'no-store',signal:AbortSignal.timeout(30000)});const x=await r.json();if(!r.ok)throw Error(x.error||'polar_http_'+r.status);return x}
function openDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open('setka-polar-private-v1',2);req.onupgradeneeded=()=>{const store=req.result.objectStoreNames.contains('frames')?req.transaction.objectStore('frames'):req.result.createObjectStore('frames',{keyPath:'id'});if(!store.indexNames.contains('cloudPending'))store.createIndex('cloudPending',['captureId','cloudPending'])};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
export function createPolarCapture({context=()=>({}),changed=()=>{}}={}){
 const localOwner=()=>{const S=globalThis.SetkaDataScopeV1,C=globalThis.SetkaStandaloneV34;return S?.id==='guest'?(C?.sandbox?.deviceId?'device:'+C.sandbox.deviceId:null):S?.id||null};let captureOwner=null;
 let server=null,control=null,data=null,listener=null,response=null,active=false,recording=false,db=null,frames=0,ecg=[],acc=null,battery=null,error='',captureId=null,pending=0,epoch=0,writeChain=Promise.resolve();
 let motion=null,motionAt=0;
 let ecgPackets=[],ecgClock=null,archive=[],archiveSession='',archiveEpoch=0;
 let cloudStatus='local',cloudError='',uploaded=0,syncing=false,cloudCapture=false;
 const state=()=>({available:!!server,recording,active,frames,pending,ecg,acc,battery,error,captureId,cloudStatus,cloudError,uploaded,cloudCapture,motion,motionAt});
 async function syncCloud(){
  const token=polarSession();if(!token||syncing||!navigator.onLine)return;syncing=true;cloudStatus='syncing';cloudError='';emit();
  try{await writeChain;const storage=db||await openDB();const own=await polarRequest('my-captures',{sessionToken:token});const ids=new Set((own.items||[]).map(x=>x.id));if(token!==polarSession())return;
   let remaining=false,budget=20;
   for(const id of ids){while(budget>0){
    const rs=await new Promise((resolve,reject)=>{const q=storage.transaction('frames').objectStore('frames').index('cloudPending').getAll(IDBKeyRange.only([id,1]),50);q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error)});
    if(!rs.length)break;if(token!==polarSession())return;budget--;
    const ack=await polarRequest('upload',{sessionToken:token,captureId:id,frames:rs});const accepted=new Set(ack.acceptedIds||[]);if(rs.some(r=>!accepted.has(r.id)))throw Error('incomplete_ack');
    await new Promise((resolve,reject)=>{const tx=storage.transaction('frames','readwrite'),store=tx.objectStore('frames');for(const r of rs)store.put({...r,cloudAck:true,cloudPending:0});tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)});uploaded+=rs.length;
   }if(!budget){remaining=true;break}}
   cloudStatus=remaining?'pending':'checked';
  }catch(e){cloudStatus='pending';cloudError=String(e?.message||e)}finally{syncing=false;emit()}
 }
 async function revokeCloud(){const token=polarSession();if(!token||!captureId||active)return;await polarRequest('revoke',{sessionToken:token,captureId});cloudCapture=false;cloudStatus='revoked';emit()}

 const emit=()=>changed(state());
 async function command(bytes){
  if(!control)throw Error('PMD unavailable');if(response)throw Error('PMD busy');
  let timer,handler;
  const reply=new Promise((resolve,reject)=>{handler=e=>{const v=e.target.value;if(v.byteLength>=4&&v.getUint8(0)===240&&v.getUint8(1)===bytes[0]&&v.getUint8(2)===bytes[1]){v.getUint8(3)===0?resolve():reject(Error('Polar PMD: '+v.getUint8(3)))}};response=handler;control.addEventListener('characteristicvaluechanged',handler);timer=setTimeout(()=>reject(Error('Polar: нет ответа')),5000)});
  try{await (control.writeValueWithResponse?control.writeValueWithResponse(Uint8Array.from(bytes)):control.writeValue(Uint8Array.from(bytes)));await reply}
  finally{clearTimeout(timer);control?.removeEventListener('characteristicvaluechanged',handler);response=null;reply.catch(()=>{})}
 }
 function receive(e){if(!recording)return;const v=e.target.value,frame=decodePolarFrame(v),receivedAt=new Date().toISOString(),ctx=context();
  const raw=Array.from(new Uint8Array(v.buffer,v.byteOffset,v.byteLength));
  if(frame?.metric==='ecg'){ecg=ecg.concat(frame.samples).slice(-520);const ns=BigInt(frame.sensorTimeNs);if(!ecgClock)ecgClock={ns,ms:Date.parse(receivedAt)};const end=ecgClock.ms+Number(ns-ecgClock.ns)/1e6;ecgPackets.push({sessionId:ctx.sessionId,connectionId:ctx.connectionId,end,samples:frame.samples});}
  if(frame?.metric==='accelerometer'){acc=frame.samples.at(-1);motion=movement(frame.samples);motionAt=Date.now()}
  const row={id:crypto.randomUUID(),captureId,owner:captureOwner,ecgEndMs:frame?.metric==='ecg'?ecgPackets.at(-1)?.end:null,cloud:cloudCapture,cloudPending:cloudCapture?1:0,receivedAt,sourceType:'polar_pmd',sensorTimeNs:frame?.sensorTimeNs||null,metric:frame?.metric||'unsupported_frame',protocolId:ctx.protocolId||null,protocolStage:ctx.protocolStage||null,format:v.byteLength>=10?v.getUint8(9):null,rate:frame?.rate||null,raw,connectionId:ctx.connectionId||null,sessionId:ctx.sessionId||null,visitId:ctx.visitId||null,exposureId:ctx.exposureId||null,patternId:ctx.patternId||null,configKey:ctx.configKey||null,phase:ctx.phase||null};
  if(pending>=256){error='Хранилище не успевает записывать: запись остановлена';recording=false;void stop();emit();return}
  pending++;const target=db;writeChain=writeChain.then(()=>new Promise((resolve,reject)=>{const tx=target.transaction('frames','readwrite');tx.objectStore('frames').add(row);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)})).then(()=>{frames++}).catch(()=>{error='Не удалось записать блок. Запись остановлена.';recording=false;void stop()}).finally(()=>{pending--;emit()});
 }
 async function attach(gatt){server=gatt;error='';battery=null;const own=++epoch;try{const svc=await gatt.getPrimaryService('battery_service');const c=await svc.getCharacteristic('battery_level');const v=await c.readValue();if(own===epoch)battery=v.getUint8(0)}catch(_){}emit()}
 async function start({cloud=false}={}){
  if(!server||active)return;const own=epoch;active=true;error='';frames=0;ecg=[];acc=null;ecgPackets=[];ecgClock=null;captureId=crypto.randomUUID();captureOwner=localOwner();cloudCapture=false;cloudStatus='local';cloudError='';uploaded=0;emit();
  try{db=await openDB();if(cloud){const token=polarSession();if(!token)throw Error('Для серверной записи необходим аккаунт SETKA');await polarRequest('consent',{sessionToken:token,captureId,version:'polar-research-v1',accept:true});if(own!==epoch||token!==polarSession())throw Error('Аккаунт изменился');cloudCapture=true;cloudStatus='pending'}const svc=await server.getPrimaryService(PMD);if(own!==epoch)throw Error('Соединение закрыто');
   control=await svc.getCharacteristic(CONTROL);data=await svc.getCharacteristic(DATA);await control.startNotifications();await data.startNotifications();
   listener=receive;data.addEventListener('characteristicvaluechanged',listener);recording=true;
   await command([2,0,0,1,130,0,1,1,14,0]);
   await command([2,2,0,1,50,0,1,1,16,0,2,1,2,0]);
   if(own!==epoch)throw Error('Соединение закрыто');
  }catch(e){error=String(e?.message||e);await stop()}emit();
 }
 async function stop(){recording=false;if(data&&listener)data.removeEventListener('characteristicvaluechanged',listener);listener=null;
  if(control&&!response){for(const type of [0,2])try{await command([3,type])}catch(_){}}
  for(const c of [data,control])try{await c?.stopNotifications()}catch(_){}data=null;control=null;active=false;await writeChain;emit();if(cloudCapture)void syncCloud();
 }
 function forgetCapture(){archiveEpoch++;archive=[];archiveSession='';captureId=null;captureOwner=null;frames=0;ecg=[];acc=null;ecgPackets=[];ecgClock=null;cloudCapture=false;cloudStatus='local';cloudError='';uploaded=0;emit()}
 function detach(){++epoch;server=null;recording=false;if(data&&listener)data.removeEventListener('characteristicvaluechanged',listener);data=null;control=null;listener=null;active=false;battery=null;emit()}
 async function exportCapture(){if(!captureId)return;await writeChain;const storage=db||await openDB(),rows=await new Promise((resolve,reject)=>{const r=storage.transaction('frames').objectStore('frames').getAll();r.onsuccess=()=>resolve(r.result.filter(x=>x.captureId===captureId&&x.owner===localOwner()&&!!x.owner));r.onerror=()=>reject(r.error)});const blob=new Blob([JSON.stringify({schema:'setka-polar-pmd-v1',captureId,frames:rows})],{type:'application/json'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='SETKA-Polar-'+captureId+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
 async function loadECG(sessionId){const owner=localOwner();if(!owner||!sessionId||archiveSession===sessionId)return;archiveSession=sessionId;archive=[];const own=++archiveEpoch;try{const storage=db||await openDB();const rows=await new Promise((resolve,reject)=>{const req=storage.transaction('frames').objectStore('frames').getAll();req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)});if(own!==archiveEpoch||owner!==localOwner())return;const clocks=new Map();for(const r of rows.filter(x=>x.owner===owner&&(x.connectionId===sessionId||(!x.connectionId&&x.sessionId===sessionId))&&x.metric==='ecg').sort((a,b)=>Date.parse(a.receivedAt)-Date.parse(b.receivedAt))){const frame=decodePolarFrame(new DataView(Uint8Array.from(r.raw).buffer));if(!frame?.samples?.length)continue;const ns=BigInt(frame.sensorTimeNs);if(!clocks.has(r.captureId))clocks.set(r.captureId,{ns,ms:Date.parse(r.receivedAt)});const c=clocks.get(r.captureId);archive.push({sessionId:r.sessionId,connectionId:r.connectionId,end:r.ecgEndMs??c.ms+Number(ns-c.ns)/1e6,samples:frame.samples})}}catch(_){if(own===archiveEpoch)archiveSession=''}}
 return {attach,start,stop,detach,forgetCapture,state,exportCapture,syncCloud,revokeCloud,loadECG,ecgPackets:()=>{const merged=new Map();for(const p of [...archive,...ecgPackets])merged.set((p.connectionId||p.sessionId)+':'+p.end,p);return [...merged.values()].sort((a,b)=>a.end-b.end)}};
}
