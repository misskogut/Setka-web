import {createBioGpuStrokes,createBioArchiveBuffer,packBioEcgArchive} from './bio-gpu-projection.mjs';
export function* ecgExtrema(limit,stride,read){
 for(let start=0;start<=limit;start+=stride){
 let group=[];const flush=()=>{if(!group.length)return [];let min=group[0],max=min;for(const p of group){if(p[1]<min[1])min=p;if(p[1]>max[1])max=p}const out=[...new Map([group[0],min,max,group.at(-1)].map(p=>[p[0],p])).values()].sort((a,b)=>a[0]-b[0]);group=[];return out};
 for(let j=start;j<=Math.min(limit,start+stride-1);j++){const v=read(j);if(v===null||!Number.isFinite(v)){yield* flush();yield [j,null]}else group.push([j,v])}yield* flush();
 }
}
export function archiveEcgStride(beatCount,zoom){
 // Preserve the contour of each beat even in a long, compressed archive.
 return Math.max(1,Math.min(8,Math.ceil(beatCount*130/(3000*Math.max(1,zoom)))));
}
export function playbackTime(first,end,anchor,elapsed){return anchor===null?end:Math.min(end,Math.max(first,anchor+Math.max(0,elapsed)))}
export const BIO_VISUAL=Object.freeze({anchor:.5,gap:2.5,cool:3.3,floor:.58,gradient:.78,curve:1.25,glow:1,width:2,bioZoom:1.8,historyZoom:.74,cold:[170,80,255],hot:[255,38,39],segments:192,stereo:false});
const segments=[[[100,65],[68,10],[18,34],[18,79]],[[18,79],[18,119],[65,157],[91,177]],[[91,177],[100,184],[109,177]],[[109,177],[135,157],[182,119],[182,79]],[[182,79],[182,34],[132,10],[100,65]]];
const lut=[[0,0,0]];let length=0;
for(const s of segments)for(let j=1;j<=400;j++){const t=j/400,a=1-t,p=[0,1].map(k=>s.length===3?a*a*s[0][k]+2*a*t*s[1][k]+t*t*s[2][k]:a*a*a*s[0][k]+3*a*a*t*s[1][k]+3*a*t*t*s[2][k]+t*t*t*s[3][k]),x=(p[0]-100)/55,y=(65-p[1])/55,q=lut.at(-1);length+=Math.hypot(x-q[0],y-q[1]);lut.push([x,y,length])}
const shape=[];let k=1;for(let j=0;j<=4096;j++){const d=j/4096*length;while(k<lut.length-1&&lut[k][2]<d)k++;const a=lut[k-1],b=lut[k],f=(d-a[2])/(b[2]-a[2]||1);shape.push([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f])}
export function heart(u){const q=((u+.5)%1+1)%1*4096,i=Math.floor(q),f=q-i,a=shape[i],b=shape[i+1];return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]}
const pulseShape=Array.from({length:193},(_,i)=>heart(i/192));
function archivedChordError(start,end){
 const a=pulseShape[start],b=pulseShape[end];
 let error=0;
 for(let j=start+1;j<end;j++){
  const q=pulseShape[j],f=(j-start)/(end-start);
  error=Math.max(error,Math.hypot(q[0]-(a[0]+(b[0]-a[0])*f),q[1]-(a[1]+(b[1]-a[1])*f)));
 }
 return error+.0001*(end-start);
}
const archiveBlocks=Array.from({length:48},(_,i)=>{
 const j=i*4;
 return [j,archivedChordError(j,j+4),archivedChordError(j,j+2),archivedChordError(j+2,j+4)];
});
const archiveIndices=new Map();
const allPulseIndices=Uint8Array.from({length:193},(_,i)=>i);
export function archivedPulseIndices(deviceScale){
 const scale=Math.ceil(deviceScale/16)*16;
 const cached=archiveIndices.get(scale);
 if(cached)return cached;
 const indices=[0];
 for(const [j,whole,left,right] of archiveBlocks){
  if(whole*scale>.35){
   if(left*scale>.35)indices.push(j+1);
   indices.push(j+2);
   if(right*scale>.35)indices.push(j+3);
  }
  indices.push(j+4);
 }
 const result=Uint8Array.from(indices);
 if(archiveIndices.size>=128)archiveIndices.delete(archiveIndices.keys().next().value);
 archiveIndices.set(scale,result);
 return result;
}
export function smoothMax(a,b,k){const h=Math.max(k-Math.abs(a-b),0)/k;return Math.max(a,b)+h*h*k*.25}
export function bioSpiralLayout(orbits,width,zoom,density,overview=false){
 const last=orbits.at(-1),progress=orbits.length?orbits.length-1+Math.max(0,Math.min(1,last.u)):0;
 const natural=Math.max(2.5,15*zoom/1.75)*(.8+density[1]*.065),minStep=2.5+density[1]*.055;
 const free=natural/Math.sqrt(1+(progress*natural/(width*.76))**2);
 const step=overview?Math.max(.001,width*.76/Math.max(1,progress)):smoothMax(free,minStep,.65);
 const travel=overview?0:smoothMax(0,progress*step-width*.76,width*.06),center=progress/2+travel/(2*step);
 const angularStart=.5+density[0]*.3,angularFloor=.1+density[0]*.035;
 const angularStep=angularStart*Math.PI/180; // Stable angular coordinate for every beat, including its live partial stroke.
 return {progress,step,center,angularStep};
}
// Roll the cross-section around the chronology axis before applying camera yaw and pitch.
// Match the exponential halo in BioSquish and taper its imperceptible tail to zero.
// Interpolate across adjacent packets only when no sample is missing.
export function voltageReader(packets){
 let index=0,last=-Infinity;
 return t=>{
  if(t<last){
   let lo=0,hi=packets.length;
   while(lo<hi){const m=(lo+hi)>>1;if(packets[m].end<t)lo=m+1;else hi=m}
   index=lo;
  }
  last=t;
  while(index<packets.length&&packets[index].end<t)index++;
  const packet=packets[index];
  if(!packet?.samples.length)return null;
  const period=1000/(packet.rate||130),max=packet.samples.length-1;
  const start=packet.end-max*period;
  if(t<start-.01){
   const previous=packets[index-1],gap=start-previous?.end;
   if(!previous?.samples.length||!(gap>0&&gap<=1.1*period))return null;
   const f=(t-previous.end)/gap;
   return previous.samples.at(-1)*(1-f)+packet.samples[0]*f;
  }
  const j=Math.max(0,Math.min(max,(t-start)/period)),k=Math.floor(j),f=j-k;
  return packet.samples[k]*(1-f)+packet.samples[Math.min(k+1,max)]*f;
 };
}

// Compare five-second means within half a minute, without crossing missing data.
export function pulseTrends(rows){
 const windows=[];
 let start=0,total=0;
 const found=[];
 let anchor=0;
 for(let i=0;i<rows.length;i++){
  const x=rows[i];
  if(i&&x.t-rows[i-1].t>5000){windows.length=0;anchor=0;start=i;total=0}
  total+=x.v;
  while(start<i&&x.t-rows[start].t>5000)total-=rows[start++].v;
  if(x.t-rows[start].t<3000||i-start<2)continue;
  const point={t:x.t,v:total/(i-start+1)};
  windows.push(point);
  const last=windows.length-1;
  while(anchor<last&&point.t-windows[anchor].t>30000)anchor++;
  const base=windows[anchor],delta=point.v-base.v;
  if(point.t-base.t>=10000&&Math.abs(delta)>=7){
   found.push([delta>0?'Учащение пульса':'Замедление пульса',point,base]);
   anchor=last;
  }
 }
 return found;
}
export function chronologyGlow(ageMs){
 const age=Math.max(0,ageMs);
 const tail=Math.max(0,Math.min(1,(33000-age)/3000));
 return .09*Math.exp(-2*age/3300)*tail*tail*(3-2*tail);
}
export function chronologyProjection(yaw,pitch,roll){
 const ca=Math.cos(yaw),sa=Math.sin(yaw),cb=Math.cos(pitch),sb=Math.sin(pitch);
 const cr=Math.cos(roll),sr=Math.sin(roll);
 return {
  x:[ca,sr*sa,cr*sa],
  y:[-sa*sb,-cr*cb+sr*ca*sb,sr*cb+cr*ca*sb]
 };
}
export function buildOrbits(samples,end,{synthetic=false,start=null,maxCount=1000000}={}){
 const rows=samples.filter(s=>s.metric==='heart_rate'&&(synthetic?s.sourceType==='synthetic_bio_demo'&&s.synthetic===true:s.sourceType==='ble_heart_rate'&&s.synthetic!==true)&&s.quality==='ok'&&Number.isFinite(+s.value)&&+s.value>0&&Number.isFinite(Date.parse(s.observedAt))).sort((a,b)=>Date.parse(a.observedAt)-Date.parse(b.observedAt));
 const out=[];let t=start??(rows.length?Date.parse(rows[0].observedAt):0),i=0;
 while(i<rows.length&&t<end-.5&&out.length<maxCount){
 while(i+1<rows.length&&Date.parse(rows[i+1].observedAt)<=t)i++;
 const s=rows[i],at=Date.parse(s.observedAt);
 if(t>=at+15000){if(++i>=rows.length)break;t=Date.parse(rows[i].observedAt);continue}
 const d=60000/+s.value,stop=Math.min(end,at+15000);
 out.push({t,d,h:+s.value,u:Math.min(1,(stop-t)/d),sample:s});t+=d;
 }
 return out;
}
export function createBioPanel(C,{getECG=()=>[],loadECG=()=>{},getConnection=()=>null,getContext=()=>({}),drawReplay=()=>false,readOnly=false}={}){
 let paused=false;
 const panel=document.createElement('article');panel.className='st-card';
 panel.style.cssText='padding:12px;border-radius:18px';
 const historyPanel=document.createElement('article');historyPanel.className='st-card';historyPanel.style.cssText=panel.style.cssText;
 const sessionsPanel=document.createElement('details');sessionsPanel.className='st-card';sessionsPanel.innerHTML='<summary>История сессий</summary><select aria-label="Сессия"></select>';
 panel.innerHTML='<div style="display:flex;align-items:center;justify-content:space-between;gap:6px"><b>Биосквиш</b><div data-bio-controls style="display:flex;gap:6px;align-items:center"><button type="button" title="Автовращение" aria-label="Автовращение" aria-pressed="true">↻</button><button type="button" title="Стереопара" aria-label="Стереопара" aria-pressed="false">◉◉</button><button type="button" aria-pressed="false">Демо</button></div></div><canvas style="width:100%;height:260px;touch-action:none;display:block;max-width:100%"></canvas><div style="text-align:center;color:#999;font-size:12px">Визуализация сердечного ритма</div><small data-demo-label hidden style="color:#c9aaff">Демо · синтетический пульс и ЭКГ</small>';
 historyPanel.innerHTML='<div style="display:flex;align-items:center;justify-content:space-between"><b>Хронология</b><button type="button" data-history-spin aria-label="Автовращение хронологии" aria-pressed="false" style="border:0;background:transparent;color:#999;font-size:20px">↻</button></div><canvas style="width:100%;height:clamp(180px,32vh,260px);touch-action:none;display:block;max-width:100%"></canvas><input aria-label="Момент сессии" type="range" min="0" max="1000" value="1000" style="width:100%"><div style="display:flex;justify-content:space-between;color:#999;font-size:12px"><span>00:00</span><span data-duration>00:00</span></div><p class="st-muted" data-context></p>';

 const bio=panel.querySelector('canvas'),hist=historyPanel.querySelector('canvas'),[spin,stereo,demoButton]=panel.querySelectorAll('button'),select=sessionsPanel.querySelector('select'),slider=historyPanel.querySelector('input');
 const density=[4,3];
 function addDensity(card,index){const wrap=document.createElement('div');wrap.style.cssText='padding:6px 0 10px;color:#aaa;font-size:12px';wrap.innerHTML='<input type="range" min="0" max="100" step="1" value="'+density[index]+'" aria-label="Расстояние между '+(index?'витками':'орбитами')+'" style="width:100%;accent-color:#999"><div style="display:flex;justify-content:space-between"><span>Сжать</span><span>Растянуть</span></div>';card.querySelector('canvas').after(wrap);wrap.querySelector('input').oninput=e=>{density[index]=+e.target.value}}
 addDensity(panel,0);addDensity(historyPanel,1);
 const visible={pulse:true,ecg:true},layerButtons=[],readouts=[];let selectedObservation=null,checkpointItems=[],checkpointNodes=[],checkpointDragging=false;function activeCheckpoints(cut){
 const tolerance=Math.max(500,(end-first)/1000);
 return selectedObservation?[selectedObservation]:checkpointItems.filter(x=>cut>=x.from-tolerance&&cut<=x.to+tolerance);
 }
 function lightCheckpoints(cut){
 const checkpoints=activeCheckpoints(cut);
 const active=new Set(checkpoints.map(x=>x.id));
 const caption=[...new Set(checkpoints.map(x=>x.label).filter(Boolean))].join(' · ');
 if(bioEventCaption.textContent!==caption)bioEventCaption.textContent=caption;
 bioEventCaption.hidden=!caption;
 for(const {node,item,mark} of checkpointNodes){
  const on=active.has(item.id);
  node.setAttribute('aria-pressed',String(on));
  if(mark){node.style.background=on?'#ffdc5a':item.color;node.style.boxShadow=on?'0 0 9px #ffdc5a':'none'}
  else node.style.borderColor=on?'#ffdc5a':'#45414e';
 }
 }
 for(const card of [panel,historyPanel]){const row=document.createElement('div');row.style.cssText='display:flex;justify-content:flex-start;align-items:center;flex-wrap:wrap;gap:6px;padding:6px 0;clear:both';for(const [key,label] of [['pulse','Пульс'],['ecg','ЭКГ']]){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>{visible[key]=!visible[key];styleLayers()};layerButtons.push([b,key]);row.append(b)}const read=document.createElement('div');read.style.cssText='margin-left:auto;display:flex;align-items:center;justify-content:flex-end;gap:6px;flex:1 1 auto;min-width:max-content';const bpm=document.createElement('span');bpm.style.cssText='color:#ff646a;font-size:11px;white-space:nowrap;font-variant-numeric:tabular-nums;flex:0 0 10ch;text-align:right';const trace=document.createElement('span');trace.style.cssText='color:#56e6d4;font-size:11px;white-space:nowrap;font-variant-numeric:tabular-nums;flex:0 0 10ch;text-align:right';trace.setAttribute('aria-label','Текущий электрический потенциал');read.append(bpm,trace);row.append(read);readouts.push({bpm,trace});card.querySelector('canvas').after(row)}
 function styleLayers(){for(const [b,key] of layerButtons){b.setAttribute('aria-pressed',String(visible[key]));b.style.cssText='font:inherit;font-size:11px;padding:5px 12px;border-radius:20px;border:1px solid '+(visible[key]?'#a58ad0':'#45414e')+';background:'+(visible[key]?'#332647':'transparent')+';color:'+(visible[key]?(key==='ecg'?'#56e6d4':'#ff646a'):'#999')}}
 styleLayers();
 const observations=document.createElement('div');observations.style.cssText='display:grid;gap:6px;padding-top:8px';historyPanel.append(observations);const archiveObservations=observations.cloneNode();
 let observationKey='',lastObservationAt=-Infinity;const markerLayers=[];
 // A marker shares the thumb's track. A tap selects it, while a drag still scrubs.
 function bindTimelineMarker(mark,range,choose){
  let pointer=null,startX=0,dragged=false;
  mark.onpointerdown=e=>{
   if(e.button!==0||!e.isPrimary)return;
   pointer=e.pointerId;startX=e.clientX;dragged=false;
   mark.setPointerCapture(pointer);
  };
  mark.onpointermove=e=>{
   if(e.pointerId!==pointer||(!dragged&&Math.abs(e.clientX-startX)<6))return;
   dragged=true;
   const rect=range.getBoundingClientRect();
   if(rect.width<=16)return;
   const fraction=Math.max(0,Math.min(1,(e.clientX-rect.left-8)/(rect.width-16)));
   range.value=String(Math.round(fraction*Number(range.max)));
   range.dispatchEvent(new Event('input',{bubbles:true}));
  };
  mark.onpointerup=mark.onpointercancel=()=>{pointer=null};
  mark.onclick=e=>{e.stopPropagation();if(!dragged||e.detail===0)choose();dragged=false};
 }
 function showObservations(force=false){const now=performance.now();if(!force&&now-lastObservationAt<1000)return;lastObservationAt=now;const data=rows.map(s=>({t:Date.parse(s.observedAt),v:+s.value})).filter(s=>Number.isFinite(s.t)&&s.t<=end&&Number.isFinite(s.v)&&s.v>0);if(!data.length){checkpointItems=[];checkpointNodes=[];observations.replaceChildren();archiveObservations.replaceChildren();markerLayers.forEach(m=>m.replaceChildren());observationKey='';return}let high=data[0],low=data[0];for(const x of data){if(x.v>high.v)high=x;if(x.v<low.v)low=x}const found=[['Максимальный пульс',high],['Минимальный пульс',low]];found.push(...pulseTrends(data));const electrical=[];for(const p of currentPackets()){for(let j=0;j<p.samples.length;j++){const t=p.end-(p.samples.length-1-j)*1000/130;if(t>=first&&t<=end&&Number.isFinite(p.samples[j]))electrical.push({t,v:p.samples[j]})}}if(electrical.length){let hi=electrical[0],lo=hi;for(const x of electrical){if(x.v>hi.v)hi=x;if(x.v<lo.v)lo=x}found.push(['ЭКГ · максимальный потенциал',hi],['ЭКГ · минимальный потенциал',lo])}const items=found.slice(0,2).concat(found.slice(2).filter(x=>!x[0].startsWith('ЭКГ')).slice(-8),found.filter(x=>x[0].startsWith('ЭКГ'))),key=JSON.stringify([items,Math.floor((end-first)/1000)]);if(key===observationKey)return;observationKey=key;const title=document.createElement('b');title.textContent='Наблюдения'+(demo?' · Демо':'');checkpointItems=[];checkpointNodes=[];observations.replaceChildren(title);archiveObservations.replaceChildren(title.cloneNode(true));markerLayers.forEach(m=>m.replaceChildren());for(const [label,b,a] of items){const btn=document.createElement('button');btn.type='button';btn.style.cssText='text-align:left;border:1px solid #45414e;border-radius:12px;background:transparent;color:inherit;padding:8px;font:inherit;font-size:12px';const fmt=t=>{const n=Math.max(0,Math.floor((t-first)/1000));return Math.floor(n/60)+':'+String(n%60).padStart(2,'0')};btn.textContent=(a?fmt(a.t)+'–':'')+fmt(b.t)+' · '+label+' · '+(a?Math.round(a.v)+' → ':'')+Math.round(b.v)+(label.startsWith('ЭКГ')?' мкВ':' уд/мин');const id=label+':'+b.t+':'+(a?.t||'');const item={id,label,from:a?.t??b.t,to:b.t,color:label.startsWith('ЭКГ')?'#56e6d4':'#ff646a'};checkpointItems.push(item);const choose=()=>{selectedObservation=item;lightCheckpoints(playbackTime(first,end,playAt,paused?0:performance.now()-playWall))};btn.onclick=choose;observations.append(btn);const archiveButton=btn.cloneNode(true);archiveButton.onclick=choose;archiveObservations.append(archiveButton);checkpointNodes.push({node:btn,item,mark:false},{node:archiveButton,item,mark:false});for(const layer of markerLayers){const mark=document.createElement('button');mark.type='button';mark.title=btn.textContent;mark.setAttribute('aria-label',btn.textContent);mark.style.cssText='position:absolute;top:50%;height:8px;min-width:8px;padding:0;border:0;border-radius:3px;pointer-events:auto;touch-action:none;background:'+item.color+';left:'+Math.max(0,Math.min(100,100*(item.from-first)/Math.max(1,end-first)))+'%;width:'+Math.max(.6,100*(item.to-item.from)/Math.max(1,end-first))+'%;transform:translate(-3px,-50%)';bindTimelineMarker(mark,layer.previousElementSibling,choose);
 layer.append(mark);checkpointNodes.push({node:mark,item,mark:true})}}lightCheckpoints(playbackTime(first,end,playAt,paused?0:performance.now()-playWall))}

 function demoVoltage(u,o){const t=(o.t-first)/1000,resp=Math.sin(t*2*Math.PI/4.7),variation=Math.sin(t*1.73),rate=Math.max(0,Math.min(1,(o.h-55)/75)),g=(c,w)=>Math.exp(-.5*((u-c)/w)**2),r=.39-.025*rate;return 1000*(.105*(1+.15*variation)*g(.15,.035)-.14*g(r-.04,.012)+1.04*(1+.13*resp+.055*variation)*g(r,.013)-.29*(1-.18*resp)*g(r+.04,.014)+.265*(1+.12*resp)*g(.73-.07*rate,.075)) + 22*Math.sin((t+u*o.d/1000)*2*Math.PI/4.7)}
 let demoPacketKey='',demoPackets=[],demoPacketOrbits=[],demoPacketCount=0;
 function currentPackets(){
 if(!demo)return getECG().filter(p=>(p.connectionId||p.sessionId)===chosen);
 const id=(selectedDemo||recordingDemo)?.id||'demo',key=id+':'+first;
 const n=Math.max(0,Math.min(130*3600,Math.floor((liveUntil-first)*.13)));
 let common=0;
 if(key===demoPacketKey)while(common<orbits.length&&common<demoPacketOrbits.length){const o=orbits[common],p=demoPacketOrbits[common];if(o.t!==p[0]||o.d!==p[1]||o.h!==p[2])break;common++}
 let keep=0;
 if(key===demoPacketKey&&common>0){
 const boundary=Math.min(orbits[common]?.t??Infinity,demoPacketOrbits[common]?.[0]??Infinity);
 keep=Math.max(0,Math.min(Math.floor(n/130),Math.floor(demoPacketCount/130),Math.floor((boundary-first)/1000)));
 if(common===orbits.length&&common===demoPacketOrbits.length&&n===demoPacketCount)return demoPackets;
 }
 demoPackets.length=keep;let i=0;
 const start=keep*130;
 while(i+1<orbits.length&&orbits[i+1].t<=first+start*1000/130)i++;
 for(let k=start;k<n;k+=130){const samples=[];const stop=Math.min(n,k+130);for(let j=k;j<stop;j++){const t=first+j*1000/130;while(i+1<orbits.length&&orbits[i+1].t<=t)i++;const o=orbits[i];samples.push(o?demoVoltage(Math.max(0,Math.min(1,(t-o.t)/o.d)),o):0)}demoPackets.push({connectionId:id,synthetic:true,sourceType:'synthetic_bio_demo',rate:130,end:first+(stop-1)*1000/130,samples})}
 demoPacketKey=key;demoPacketOrbits.length=common;for(let k=common;k<orbits.length;k++){const o=orbits[k];demoPacketOrbits.push([o.t,o.d,o.h])}demoPacketCount=n;return demoPackets
 }



 const bioTime=document.createElement('div');bioTime.innerHTML='<input aria-label="Момент сессии" type="range" min="0" max="1000" value="1000" style="width:100%"><div style="display:flex;justify-content:space-between;color:#999;font-size:12px"><span>00:00</span><span data-duration>00:00</span></div>';panel.querySelector('canvas').nextElementSibling.nextElementSibling.after(bioTime);
 const replay=document.createElement('canvas');replay.width=480;replay.height=320;replay.style.cssText='width:100%;background:#000;display:block;margin:8px 0';const replayLabel=document.createElement('div');replayLabel.className='st-muted';const replayGrid=document.createElement('div');replayGrid.style.cssText='display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px;align-items:start';const visual=document.createElement('div'),bioVisual=document.createElement('div'),historyBio=document.createElement('canvas');historyBio.style.cssText='width:100%;height:160px;display:block;background:#090710';visual.append(replay,replayLabel);bioVisual.append(historyBio);replayGrid.append(visual,bioVisual);const soundLabel=document.createElement('div');soundLabel.className='st-muted';sessionsPanel.append(replayGrid,soundLabel);const rrReadout=document.createElement('div');rrReadout.style.cssText='font-size:12px;font-variant-numeric:tabular-nums;padding:8px 0';sessionsPanel.append(rrReadout);const noteBox=document.createElement('div');noteBox.style.cssText='display:grid;gap:6px;margin:8px 0';const noteInput=document.createElement('textarea');noteInput.placeholder='Заметка к выбранному моменту';noteInput.maxLength=5000;const noteSave=document.createElement('button');noteSave.type='button';noteSave.textContent='Сохранить заметку';const noteStatus=document.createElement('div');noteStatus.className='st-muted';noteBox.append(noteInput,noteSave,noteStatus);sessionsPanel.append(noteBox);const stateBox=document.createElement('div'),momentList=document.createElement('div');sessionsPanel.append(stateBox,momentList);const cycleContext=document.createElement('div');cycleContext.className='st-muted';sessionsPanel.append(cycleContext);let cycleDayKey='';function showCycleContext(cut){const link=window.SETKA_ALMA_CYCLE_LINK_V1,K=window.SETKA_ALMA_CYCLE_CONTRACT_V1,status=link?.status?.();if(readOnly||demo||!status?.sharing||!K){cycleContext.hidden=true;cycleDayKey='';return}const date=new Date(cut),day=[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');const key=status.owner+'|'+day+'|'+Math.floor(Date.now()/5000);if(key===cycleDayKey)return;cycleDayKey=key;const summary=K.summary(C.getData().settings?.[K.FIELD],status.owner);cycleContext.hidden=!summary?.configured;cycleContext.textContent=summary?.configured?'Цикл · '+date.toLocaleDateString()+' · '+(summary.periods?.includes(day)?'Отмеченный день менструации':'Нет отметки менструации на эту дату'):''}let statePicker=null,momentKey='',ownerEpoch=0,pendingNote=null,pendingState=null,stateBusy=false;function seekMoment(at){playAt=Math.max(first,Math.min(end,at));cursor=end>first?Math.round(1000*(playAt-first)/(end-first)):1000;for(const range of sliders)range.value=String(cursor);if(expanded)expandedRange.value=String(cursor);paused=true;playWall=performance.now();syncPlaybackButtons();lightCheckpoints(playAt);renderReplay(playAt)}function renderMoments(){stateBox.hidden=readOnly||(!demo&&(!chosen||!rows.length)); if(!readOnly&&!statePicker&&C.noteStatePicker)statePicker=C.noteStatePicker(stateBox,async choice=>{if(readOnly||(!demo&&(!chosen||!rows.length))||stateBusy)return false;const refId=demo?(selectedDemo||recordingDemo)?.id:chosen;if(!refId)return false;const epoch=ownerEpoch;const cut=playbackTime(first,end,playAt,paused?0:performance.now()-playWall),d=C.getData(),clock=new Date().toISOString();seekMoment(cut);const name=String(choice.name||'').trim(),v=Number(choice.intensity);if(!name||!Number.isInteger(v)||v<0||v>10)return false;let state=d.symptoms.find(x=>x.id===choice.stateId||x.name?.toLowerCase()===name.toLowerCase());if(!state){state={id:C.id('sym'),name,active:true,lastIntensity:0,createdAt:clock,updatedAt:clock};d.symptoms.push(state)}const latest=d.checkins.filter(x=>x.symptomId===state.id).reduce((m,x)=>Math.max(m,Date.parse(x.observedAt)||0),0);const stateKey=JSON.stringify([refId,state.id,v]);const check=pendingState?.key===stateKey?pendingState.row:{id:C.id('check'),symptomId:state.id,sessionId:null,phase:'standalone',intensity:v,observedAt:new Date(cut).toISOString(),updatedAt:clock,localOffsetMinutes:C.localOffset(),contextRef:{version:1,type:demo?'bio_demo':'physio_connection',synthetic:demo,id:refId,offsetMs:cut-first,observedAt:new Date(cut).toISOString()}};pendingState={key:stateKey,row:check};if(!d.checkins.some(x=>x.id===check.id))d.checkins.push(check);if(cut>=latest){state.lastIntensity=v;state.updatedAt=clock}stateBusy=true;try{C.save();const ok=C.whenSaved?await C.whenSaved():true;if(epoch!==ownerEpoch)return false;if(ok)pendingState=null;window.dispatchEvent(new CustomEvent('setka:v34-sync-request'));noteStatus.textContent=ok?'Состояние сохранено':'Сохранение не подтверждено · повтор использует тот же ID';momentKey='';return ok}catch{if(epoch===ownerEpoch)noteStatus.textContent='Сохранение не подтверждено';return false}finally{if(epoch===ownerEpoch)stateBusy=false}});const d=C.getData(),match=x=>x.contextRef?.type===(demo?'bio_demo':'physio_connection')&&x.contextRef.id===(demo?(selectedDemo||recordingDemo)?.id:chosen);const items=(demo?(selectedDemo?.simulation?[{id:'demo1',at:first+65000,label:'Демо · Напряжение 7/10'},{id:'demo2',at:first+150000,label:'Демо · Спокойствие 8/10'},{id:'demo3',at:first+340000,label:'Демо · Заметка: изменение темпа'} ]:[]):[]).concat([...(d.notes||[]).filter(match).map(x=>({id:x.id,at:Date.parse(x.contextRef.observedAt),label:x.text})),...(d.checkins||[]).filter(match).map(x=>({id:x.id,at:Date.parse(x.contextRef.observedAt),label:(d.symptoms.find(y=>y.id===x.symptomId)?.name||'Состояние')+' '+x.intensity+'/10'}))]);const key=JSON.stringify(items);if(key===momentKey)return;momentKey=key;momentList.replaceChildren();for(const x of items.sort((a,b)=>a.at-b.at)){if(!Number.isFinite(x.at))continue;const b=document.createElement('button');b.type='button';b.style.cssText='display:block;margin:4px 0;max-width:100%;overflow-wrap:anywhere';b.textContent=Math.round((x.at-first)/1000)+' с · '+x.label;b.onclick=()=>seekMoment(x.at);momentList.append(b)}}noteSave.onclick=async()=>{const value=noteInput.value.trim();if(readOnly||!value||(!demo&&(!chosen||!rows.length))||noteSave.disabled)return;const epoch=ownerEpoch;const cut=playbackTime(first,end,playAt,paused?0:performance.now()-playWall),at=new Date().toISOString(),d=C.getData();const demoRec=selectedDemo||recordingDemo,refId=demo?demoRec?.id:chosen;if(!refId)return;const noteKey=JSON.stringify([refId,value]);const note=pendingNote?.key===noteKey?pendingNote.row:{id:C.id('note'),noteType:'text',text:value,observedAt:at,updatedAt:at,localOffsetMinutes:C.localOffset(),phase:'standalone',sessionId:null,sessionElapsedMs:null,sourceType:'personal_note',sourceId:null,patternId:null,config:null,frame:null,state:null,contextRef:{version:1,type:demo?'bio_demo':'physio_connection',id:refId,synthetic:demo,offsetMs:Math.max(0,cut-first),observedAt:new Date(cut).toISOString()}};if(!note.bioPreviewV1&&orbits.some(o=>o.t<cut)){try{const thumbnail=document.createElement('canvas');Object.defineProperties(thumbnail,{clientWidth:{value:240},clientHeight:{value:180}});drawBaseline(thumbnail,{...cams[0],x:0,y:0},false,cut);const small=document.createElement('canvas');small.width=240;small.height=180;small.getContext('2d').drawImage(thumbnail,0,0,240,180);const image=small.toDataURL('image/jpeg',.75);if(image.length<100000)note.bioPreviewV1=image}catch(e){console.warn('Bio note preview unavailable',e)}}pendingNote={key:noteKey,row:note};if(!d.notes.some(x=>x.id===note.id))d.notes.push(note);noteSave.disabled=true;try{C.save();const ok=C.whenSaved?await C.whenSaved():true;if(epoch!==ownerEpoch)return;if(ok){pendingNote=null;noteInput.value='';noteStatus.textContent=demo?'Заметка сохранена в личной истории · визуализация Демо':'Заметка сохранена';C.recordEvent('note_create',{noteId:note.id,noteType:'text'},false);window.dispatchEvent(new CustomEvent('setka:v34-sync-request'))}else noteStatus.textContent='Сохранение не подтверждено'}catch(e){noteStatus.textContent='Сохранение не подтверждено'}finally{noteSave.disabled=false}};let rrUpdated=-Infinity,rrCursor=-Infinity;function showRR(cut){const now=performance.now();if(now-rrUpdated<200&&Math.abs(cut-rrCursor)<1000)return;rrUpdated=now;rrCursor=cut;const refId=demo?(selectedDemo||recordingDemo)?.id:chosen;const rrSamples=demo?orbits.filter(o=>o.t+o.d<=cut&&o.t>=cut-300000).map(o=>({metric:'rr_interval',quality:'ok',sourceType:'synthetic_bio_demo',synthetic:true,value:o.d,observedAt:new Date(o.t+o.d).toISOString(),payload:{connectionId:refId,beatAtMs:o.t+o.d}})):(C.getData().physio?.samples||[]);const values=rrSamples.filter(s=>s.metric==='rr_interval'&&s.quality==='ok'&&(demo?s.sourceType==='synthetic_bio_demo'&&s.synthetic===true:s.sourceType==='ble_heart_rate'&&s.synthetic!==true)&&(s.payload?.connectionId||s.sessionId)===refId&&Date.parse(s.observedAt)<=cut&&Date.parse(s.observedAt)>=cut-300000).sort((a,b)=>(a.payload?.beatAtMs||Date.parse(a.observedAt))-(b.payload?.beatAtMs||Date.parse(b.observedAt))).map(s=>+s.value);const rr=values.filter(v=>Number.isFinite(v)&&v>=300&&v<=2000);const rmssd=rr.length>1?Math.sqrt(rr.slice(1).reduce((sum,v,i)=>sum+(v-rr[i])**2,0)/(rr.length-1)):null;rrReadout.textContent=(demo?'Синтетические RR':'RR')+' · '+(rr.length?Math.round(rr.at(-1))+' мс':'—')+' · '+(demo&&rr.length>=100?'RMSSD модели '+rmssd.toFixed(1)+' мс':demo?'RMSSD модели: накопление':'HRV — в исследовательских показателях')+' · '+rr.length+' интервалов за последние 5 мин'}const audioToggle=document.createElement('button');audioToggle.type='button';audioToggle.textContent='▶ Воспроизвести звук';sessionsPanel.append(audioToggle);let audioEnabled=false,audioStatus='';const replayAudio=new Map();let replayCtx=null;function releaseAudio(a){a.pause();a.removeAttribute('src');a.load();try{a.replayNodes?.forEach(n=>n.disconnect())}catch{}}function stopReplayAudio(){for(const a of replayAudio.values())releaseAudio(a);replayAudio.clear();if(replayCtx){void replayCtx.close().catch(()=>{});replayCtx=null}}audioToggle.onclick=()=>{audioEnabled=!audioEnabled;audioToggle.textContent=audioEnabled?'Ⅱ Остановить звук':'▶ Воспроизвести звук';if(!audioEnabled)stopReplayAudio();else{try{const AC=window.AudioContext||window.webkitAudioContext;if(AC){replayCtx=new AC();void replayCtx.resume().catch(()=>{})}}catch{}renderReplay(playbackTime(first,end,playAt,paused?0:performance.now()-playWall))}};sessionsPanel.addEventListener('toggle',()=>{if(!sessionsPanel.open){stopReplayAudio();audioEnabled=false;audioToggle.textContent='▶ Воспроизвести звук'}});function syncReplayAudio(music,cut,at){if(!audioEnabled||paused||!sessionsPanel.open||document.hidden||(!demo&&liveSession&&end-cut<2000)){for(const a of replayAudio.values())a.pause();return}const active=(music?.active||[]).filter(x=>x.level>0);for(const [id,a] of replayAudio)if(!active.some(x=>x.id===id)){releaseAudio(a);replayAudio.delete(id)}for(const x of active){let a=replayAudio.get(x.id);if(!a){const src=window.SetkaMusicV1?.replaySource?.(x.id);if(!src){audioStatus=' · Аудиофайл недоступен';continue}a=new Audio();a.loop=true;if(replayCtx&&x.spatialized){try{a.crossOrigin='anonymous';const source=replayCtx.createMediaElementSource(a),p=replayCtx.createPanner();p.panningModel='HRTF';p.distanceModel='inverse';p.refDistance=1;p.rolloffFactor=.5;source.connect(p);p.connect(replayCtx.destination);a.replayNodes=[source,p];a.replayPanner=p}catch{}}a.src=src;replayAudio.set(x.id,a)}a.volume=Math.min(1,Math.max(0,x.level/3))*.45/Math.max(1,active.length);if(a.replayPanner){const angle=Number(x.angle)||0,radius=Math.max(.1,Math.min(1,Number(x.radius)||.6)),p=a.replayPanner,t=replayCtx.currentTime;p.positionX.setTargetAtTime(Math.sin(angle)*radius*3,t,.08);p.positionZ.setTargetAtTime(-Math.cos(angle)*radius*3,t,.08)}if(Number.isFinite(a.duration)&&a.duration>0){const pos=(Number.isFinite(x.positionSeconds)?Math.max(0,x.positionSeconds+(cut-at)/1000):Math.max(0,(cut-first)/1000))%a.duration;if(Math.abs(a.currentTime-pos)>1.5)a.currentTime=pos}if(a.paused&&!a.dataset.pending){a.dataset.pending='1';a.play().then(()=>{if(!audioEnabled||paused||!sessionsPanel.open||document.hidden)a.pause()}).catch(()=>{audioStatus=' · Браузер не разрешил звук';audioEnabled=false;audioToggle.textContent='▶ Воспроизвести звук';stopReplayAudio()}).finally(()=>delete a.dataset.pending)}}}const sessionTime=bioTime.cloneNode(true);sessionsPanel.append(sessionTime);
 const presetDemo={id:'builtin-pulse-demo',start:Date.UTC(2026,0,1),end:Date.UTC(2026,0,1)+480000,events:[],simulation:true};let demoLiveSince=null;const demoOptions=()=>readOnly?demoRecords:[presetDemo,...demoRecords];
 const demoStorageKey=()=>globalThis.SetkaDataScopeV1?.key?.('setka-polar-demo-local-v2')||null;const demoKey=demoStorageKey();let demoRecords=[];try{if(!readOnly&&demoKey)demoRecords=JSON.parse(localStorage.getItem(demoKey)||'[]')}catch(_){}let recordingDemo=null,selectedDemo=null;const mergeDemos=(a,b)=>{const m=new Map();for(const x of [...(Array.isArray(a)?a:[]),...(Array.isArray(b)?b:[])])if(x?.id&&Number.isFinite(x.start)&&Number.isFinite(x.end)&&x.end>=x.start&&Array.isArray(x.events)&&x.events.length<=3601){const old=m.get(x.id);if(!old||x.end>old.end||(x.end===old.end&&x.events.length>old.events.length))m.set(x.id,x)}return [...m.values()].sort((a,b)=>a.start-b.start)};function restoreDemos(){let local=[];const key=demoStorageKey();if(!readOnly&&key)try{local=JSON.parse(localStorage.getItem(key)||'[]')}catch{}demoRecords=mergeDemos(mergeDemos(local,demoRecords),C.getData()?.settings?.bioDemoArchiveV1)}function saveDemo({checkpoint=false}={}){
  const key=demoStorageKey();
  if(readOnly||!key)return;
  try{
   demoRecords=mergeDemos(demoRecords,recordingDemo?[recordingDemo]:selectedDemo?[selectedDemo]:[]);
   localStorage.setItem(key,JSON.stringify(demoRecords));
  }catch(e){
   replayLabel.textContent='Не удалось сохранить демосессию: '+e.message;
  }
  if(checkpoint)return;
  const d=C.getData();
  d.settings=d.settings||{};
  d.settings.bioDemoArchiveV1=demoRecords.filter(x=>x.id!==recordingDemo?.id).map(x=>({...x,synthetic:true,sourceType:'synthetic_bio_demo'}));
  C.save?.();
  window.dispatchEvent(new Event('setka:v34-sync-request'));
 }restoreDemos();
 let lastDemoCheckpoint=-Infinity;
 function captureDemo(force=false){if(!recordingDemo)return;const t=Date.now(),ctx=getContext();if(recordingDemo.simulation&&(ctx.view!=='game'||!ctx.patternId||!ctx.config||!Number.isFinite(ctx.frame)))return;recordingDemo.end=t;const last=recordingDemo.events.at(-1);if(!last||last.patternId!==ctx.patternId||last.configKey!==ctx.configKey||last.view!==ctx.view||JSON.stringify(last.musicContext)!==JSON.stringify(ctx.musicContext)||t-last.t>=1000)recordingDemo.events.push({t,patternId:ctx.patternId,configKey:ctx.configKey,config:ctx.config,frame:ctx.frame,view:ctx.view,musicContext:ctx.musicContext});if(force||t-lastDemoCheckpoint>=2000){lastDemoCheckpoint=t;saveDemo({checkpoint:true})}}
 if(!readOnly){setInterval(captureDemo,500);document.addEventListener('visibilitychange',()=>{if(document.hidden)captureDemo(true)});window.addEventListener('pagehide',()=>captureDemo(true))}else{demoButton.hidden=true;}
 if(!readOnly)for(const event of ['setka:account-switch-start','setka:local-reset-started'])window.addEventListener(event,()=>{clearInterval(autoGameTimer);autoGameTimer=null;delete window.__SETKA_SYNTHETIC_GAMEPLAY_V1__;lastArchiveRefresh=-Infinity;demoLiveSince=null;demoButton.setAttribute('aria-pressed','false');styleControls();ownerEpoch++;pendingNote=null;pendingState=null;stateBusy=false;noteSave.disabled=false;stopReplayAudio();audioEnabled=false;audioToggle.textContent='▶ Воспроизвести звук';noteInput.value='';noteStatus.textContent='';chosen='';rows=[];orbits=[];selectedDemo=null;recordingDemo=null;demo=false;demoRecords=[];playAt=null;paused=true;momentKey='';momentList.replaceChildren();select.replaceChildren();select.dataset.ids='';panel.querySelector('[data-demo-label]').hidden=true});
 function renderReplay(cut){if(!sessionsPanel.open)return;if(readOnly&&!demo&&chosen)void loadECG(chosen,cut);const rec=selectedDemo||recordingDemo;const sample=demo?null:rows.findLast(x=>Date.parse(x.observedAt)<=cut);const e=demo?rec?.events.filter(x=>x.t<=cut).at(-1):sample&&cut-Date.parse(sample.observedAt)<=15000?sample.payload:null;noteBox.hidden=readOnly||(!demo&&(!chosen||!rows.length));noteBox.style.display=noteBox.hidden||!noteEditing?'none':'grid';noteToggle.hidden=noteBox.hidden;renderSoundMarks(cut);const music=e?.musicContext;syncReplayAudio(music,cut,demo?(e?.t??cut):Date.parse(sample?.observedAt)||cut);soundLabel.textContent=music?('Звук · '+(music.active.filter(x=>x.level>0).map(x=>(window.SetkaMusicV1?.catalog?.().find(t=>t.id===x.id)?.title||x.id)+' ('+x.level+')').join(', ')||'Тишина')+' · '+(music.mode||'')+' '+(music.speed??'')):'Звуковой контекст не записан';soundLabel.textContent+=audioStatus;if(expanded)expandedRange.value=String(cursor);showRR(cut);renderMoments();showCycleContext(cut);if(expanded&&expanded!=='squish')return;if(!expanded&&!canvasOnscreen(replay))return;const g=replay.getContext('2d');if(!e?.patternId||!e.config||!drawReplay(replay,e.config,e.frame,e.patternId)){g.fillStyle='#000';g.fillRect(0,0,replay.width,replay.height);replayLabel.textContent=e?'Сквиш не отображался':'Нет записанного сквиша для этого момента'}else replayLabel.textContent=e.patternId+(demo?' · Синтетическая биометрия':'');if(expanded==='squish'){if(expandedCanvas.width!==replay.width)expandedCanvas.width=replay.width;if(expandedCanvas.height!==replay.height)expandedCanvas.height=replay.height;expandedCanvas.getContext('2d').drawImage(replay,0,0)}}

 function timelinePlay(){
  const button=document.createElement('button');
  button.type='button';
  button.style.cssText='display:grid;place-items:center;width:32px;height:32px;flex:0 0 32px;padding:0;border:1px solid #45414e;border-radius:50%;background:transparent;color:inherit;font:inherit;font-size:13px';
  return button;
 }
 const chronologyPlay=timelinePlay(),bioPlay=timelinePlay();
 const bioRange=bioTime.querySelector('input');
 const bioEventCaption=document.createElement('div');
 bioEventCaption.hidden=true;
 bioEventCaption.style.cssText='color:#ffdc5a;font-size:12px;line-height:1.35';
 bioRange.before(bioEventCaption);

 const playButton=document.createElement('button');playButton.type='button';playButton.textContent='Ⅱ';playButton.style.cssText='display:block;margin:8px auto;background:transparent;color:inherit;border:1px solid #45414e;border-radius:20px;padding:8px 20px';sessionTime.after(playButton);playButton.onclick=()=>{const now=performance.now();if(paused||playAt===null&&!liveSession){if(playAt===null||playAt>=end)playAt=first;playWall=now;paused=false}else{playAt=playbackTime(first,end,playAt,now-playWall);paused=true}syncPlaybackButtons()};
 const replayCardStyle='min-width:0;border:1px solid #383440;border-radius:16px;padding:9px;background:#0d0b14;overflow:hidden';
 const controlStyle='border:1px solid #45414e;border-radius:50%;background:#151419;color:inherit;width:32px;height:32px;padding:0;display:grid;place-items:center;flex:none';
 let expanded=null;const expandedDialog=document.createElement('dialog');expandedDialog.style.cssText='width:min(96vw,900px);max-width:96vw;max-height:90dvh;background:#0d0b14;color:#eee;border:1px solid #45414e;border-radius:18px;padding:12px;box-sizing:border-box';const expandedCanvas=document.createElement('canvas');expandedCanvas.style.cssText='width:100%;height:65dvh;display:block;touch-action:none';const expandedTitle=document.createElement('b'),expandedClose=document.createElement('button');expandedClose.textContent='✕';expandedClose.setAttribute('aria-label','Закрыть');expandedClose.style.cssText=controlStyle;const expandedHead=document.createElement('div');expandedHead.style.cssText='display:flex;justify-content:space-between;align-items:center';expandedHead.append(expandedTitle,expandedClose);const expandedRange=document.createElement('input');expandedRange.type='range';expandedRange.min='0';expandedRange.max='1000';expandedRange.style.cssText='width:100%;accent-color:#009dff';expandedRange.oninput=()=>{selectedObservation=null;seekMoment(first+(end-first)*Number(expandedRange.value)/1000)};const expandedPlay=document.createElement('button');expandedPlay.type='button';expandedPlay.style.cssText='display:block;margin:8px auto;background:#211a30;color:inherit;border:1px solid #66547c;border-radius:22px;padding:9px 18px';expandedPlay.onclick=()=>{const now=performance.now();if(paused||playAt===null&&!liveSession){if(playAt===null||playAt>=end)playAt=first;playWall=now;paused=false}else{playAt=playbackTime(first,end,playAt,now-playWall);paused=true}syncPlaybackButtons()};expandedDialog.append(expandedHead,expandedCanvas,expandedRange,expandedPlay);function syncPlaybackButtons(){const label=paused||playAt===null&&!liveSession?'Продолжить воспроизведение':'Пауза';for(const button of [chronologyPlay,bioPlay]){button.disabled=end<=first;button.textContent=label==='Пауза'?'Ⅱ':'▶';button.setAttribute('aria-label',label);button.title=label}playButton.textContent=paused?'▶':'Ⅱ';playButton.setAttribute('aria-label',label);expandedPlay.textContent=paused?'▶ Продолжить':'Ⅱ Пауза';expandedPlay.setAttribute('aria-label',label)}expandedPlay.textContent='Ⅱ Пауза';expandedPlay.setAttribute('aria-label','Пауза');expandedClose.onclick=()=>expandedDialog.close();expandedDialog.onclose=()=>{expanded=null;expandedDialog.remove()};function expandView(kind,title){expanded=kind;expandedTitle.textContent=title;document.body.append(expandedDialog);if(!expandedDialog.open)expandedDialog.showModal();expandedRange.value=String(cursor);requestAnimationFrame(()=>{if(!expandedDialog.open||!expandedCanvas.isConnected)return;canvasPaint.delete(expandedCanvas);const cut=playbackTime(first,end,playAt,paused?0:performance.now()-playWall);if(kind==='squish')renderReplay(cut);else draw(expandedCanvas,cams[kind==='timeline'?1:0],kind==='timeline',cut)})}
 function cardHead(card,title,kind){const head=document.createElement('div');head.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:4px;font-size:13px';const label=document.createElement('b');label.textContent=title;const b=document.createElement('button');b.type='button';b.textContent='⛶';b.title='Развернуть '+title;b.setAttribute('aria-label',b.title);b.style.cssText=controlStyle;b.onclick=()=>expandView(kind,title);head.append(label,b);card.prepend(head)}
 visual.style.cssText=bioVisual.style.cssText=replayCardStyle;replay.style.cssText='width:100%;height:clamp(140px,25vh,240px);object-fit:contain;display:block;background:#000;border-radius:8px';historyBio.style.cssText='width:100%;height:clamp(140px,25vh,240px);display:block;border-radius:8px';cardHead(visual,'Сквиш','squish');cardHead(bioVisual,'Биосквиш','bio');const replayBpm=document.createElement('span'),replayEcg=document.createElement('span'),replayValues=document.createElement('div');replayValues.style.cssText='display:flex;justify-content:space-between;gap:4px;font-size:11px;flex-wrap:wrap';replayBpm.style.color='#ff646a';replayEcg.style.color='#56e6d4';replayValues.append(replayBpm,replayEcg);bioVisual.append(replayValues);readouts.push({bpm:replayBpm,trace:replayEcg});
 const replayTimeline=document.createElement('div'),timelineCanvas=document.createElement('canvas');replayTimeline.style.cssText=replayCardStyle+';margin-top:8px';timelineCanvas.style.cssText='width:100%;height:clamp(120px,22vh,200px);display:block;touch-action:none';replayTimeline.append(timelineCanvas);cardHead(replayTimeline,'Хронология','timeline');const layers=document.createElement('div');layers.style.cssText='display:flex;gap:6px';for(const [key,label] of [['pulse','Пульс'],['ecg','ЭКГ']]){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>{visible[key]=!visible[key];styleLayers()};layerButtons.push([b,key]);layers.append(b)}replayTimeline.append(layers);replayGrid.after(replayTimeline);replayTimeline.after(sessionTime);const playbackControls=document.createElement('div');playbackControls.style.cssText='display:flex;justify-content:center;align-items:center;gap:12px;margin:8px 0';sessionTime.after(playbackControls);for(const [label,delta] of [['|◀',-10000],['▶|',10000]]){const b=document.createElement('button');b.type='button';b.textContent=label;b.style.cssText=controlStyle;b.setAttribute('aria-label',delta<0?'Назад 10 секунд':'Вперёд 10 секунд');b.onclick=()=>seekMoment(playbackTime(first,end,playAt,paused?0:performance.now()-playWall)+delta);playbackControls.append(b)}playbackControls.insertBefore(playButton,playbackControls.lastChild);playButton.style.cssText=controlStyle+';width:48px;height:48px;font-size:20px';const observationDetails=document.createElement('details');observationDetails.open=true;observationDetails.innerHTML='<summary>Наблюдения</summary>';observationDetails.append(archiveObservations);playbackControls.after(observationDetails);observationDetails.after(soundLabel);soundLabel.after(rrReadout);rrReadout.style.display='none';styleLayers();const noteToggle=document.createElement('button');noteToggle.type='button';noteToggle.textContent='+ Заметка';noteToggle.style.cssText='border:1px solid #45414e;border-radius:20px;padding:9px;background:#151419;color:inherit';noteBox.before(noteToggle);let noteEditing=false;noteToggle.hidden=readOnly;noteToggle.onclick=()=>{noteEditing=!noteEditing;if(noteEditing){seekMoment(playbackTime(first,end,playAt,paused?0:performance.now()-playWall));noteBox.style.display='grid';noteInput.focus()}else noteBox.style.display='none'};select.style.cssText='width:100%;max-width:100%;padding:9px;border-radius:16px;background:#151419;color:inherit;border:1px solid #45414e;margin:8px 0';sessionsPanel.style.cssText=panel.style.cssText;
 const simulate=document.createElement('button');simulate.type='button';simulate.textContent='Записать новую контрольную демосессию';simulate.style.cssText='display:block;margin:8px 0;background:transparent;color:inherit;border:1px solid #45414e;border-radius:12px;padding:8px';sessionsPanel.querySelector('select').after(simulate);if(readOnly)simulate.style.display='none';let autoGameTimer=null;
 if(!readOnly){
  const savedDemo=document.createElement('button');
  savedDemo.type='button';
  savedDemo.textContent='Открыть готовую демосессию · 8 минут';
  savedDemo.style.cssText=simulate.style.cssText;
  select.after(savedDemo);
  const openSavedDemo=()=>{
   if(recordingDemo)return;
   update();
   select.value=presetDemo.id;
   select.onchange();
   update();
   showObservations(true);
   syncPlaybackButtons();
  };
  savedDemo.onclick=openSavedDemo;
  sessionsPanel.addEventListener('toggle',()=>{
   if(sessionsPanel.open&&!demo&&!chosen&&!getConnection()&&!C.getActiveSession?.())openSavedDemo();
  });
 }

 simulate.onclick=()=>{if(recordingDemo||readOnly)return;if(getConnection()||C.getActiveSession?.()){alert('Сначала завершите реальную сессию или подключение датчика.');return}const app=window.SetkaApp,registry=window.SetkaPatternRegistryV1;const patterns=(app?.getPatterns?.()||[]).filter(p=>registry?.has(p.id)&&app.getPatternDefaults?.(p.id)).slice(0,3);if(!patterns.length){soundLabel.textContent='Каталог сквишей недоступен';return}
 if(!confirm('Запустить автоматическую игру на 8 минут? Сквиши будут меняться автоматически. Биометрия синтетическая. Для остановки выйдите из игры.'))return;
 const start=Date.now(),id='simulation-'+start;const rec={id,start,end:start,simulation:true,synthetic:true,sourceType:'synthetic_bio_demo',events:[]};let index=-1,base=null,keys=[],lastStep=-1,lastMusic=-1;const music=window.SetkaMusicV1,tracks=(music?.catalog?.()||[]).slice(0,2),original=new Map((music?.state?.().active||[]).map(x=>[x.id,x.level]));const originalOrbit=music?.state?.();const restoreMusic=()=>{for(const track of tracks)music?.demoLevel?.(track.id,original.get(track.id)||0);if(originalOrbit)music?.demoOrbit?.(originalOrbit.mode,originalOrbit.speed)};
 const finish=()=>{clearInterval(autoGameTimer);autoGameTimer=null;if(recordingDemo!==rec){delete window.__SETKA_SYNTHETIC_GAMEPLAY_V1__;return}captureDemo();restoreMusic();delete window.__SETKA_SYNTHETIC_GAMEPLAY_V1__;recordingDemo=null;selectedDemo=rec;demo=true;demoStart=start;saveDemo();playAt=start;playWall=performance.now();paused=true;orbits=[];rows=[];sessionsPanel.open=true;update()};
 const open=i=>{const p=patterns[i];base=app.getPatternDefaults(p.id);keys=Object.keys(base).filter(k=>typeof base[k]==='number'&&Number.isFinite(base[k])&&/speed|amplitude|bend|twist|rotation|scale/i.test(k)&&!k.startsWith('_'));return app.openConfig(base,{type:'working',id:p.id,patternId:p.id})};
 C.patternExposure?.flush?.();window.__SETKA_SYNTHETIC_GAMEPLAY_V1__=id;C.hideLayer?.();if(!open(0)){delete window.__SETKA_SYNTHETIC_GAMEPLAY_V1__;return}index=0;lastDemoCheckpoint=-Infinity;recordingDemo=rec;selectedDemo=null;demoRecords.push(rec);demo=true;demoStart=start;rows=[];orbits=[];panel.querySelector('[data-demo-label]').hidden=false;captureDemo();
 autoGameTimer=setInterval(()=>{if(recordingDemo!==rec){clearInterval(autoGameTimer);autoGameTimer=null;delete window.__SETKA_SYNTHETIC_GAMEPLAY_V1__;return}const t=(Date.now()-start)/1000;if(document.hidden||app.getState()?.view!=='game'||t>=480){finish();return}const next=Math.min(patterns.length-1,t<120?0:t<270?1:2);if(next!==index){if(!open(next)){finish();return}index=next}const step=Math.floor(t/3);if(step!==lastStep){lastStep=step;const intensity=t<120?.16:t<270?.07:t<330?.13:.035;const patch={};for(const k of keys.slice(0,3))patch[k]=base[k]*(1+intensity*Math.sin(t/9+keys.indexOf(k)));app.setConfigPatch(patch);if(step%3===0)app.demoGesture?.(Math.sin(t/7)*18,Math.cos(t/11)*12,t>270&&t<330?2:1)}const phase=t<120?0:t<180?1:t<270?2:t<330?3:4;if(phase!==lastMusic){lastMusic=phase;tracks.forEach((track,j)=>music?.demoLevel?.(track.id,([ [0,0],[1,0],[2,0],[1,2],[1,0] ][phase])[j]));music?.demoOrbit?.(['static','cw','cw','counter','breath'][phase],[0,25,15,55,12][phase])}captureDemo()},1000);
 };

 const soundTimeline=document.createElement('div');soundTimeline.style.cssText='display:grid;gap:6px;margin:10px 0';const soundTitle=document.createElement('b');soundTitle.textContent='Хронология звука';const soundWrap=document.createElement('div');soundWrap.style.cssText='position:relative;padding-top:30px;min-height:52px';const soundMarks=document.createElement('div');soundMarks.style.cssText='position:absolute;left:12px;right:12px;top:0;height:28px';const soundRange=document.createElement('input');soundRange.type='range';soundRange.min='0';soundRange.max='1000';soundRange.value='1000';soundRange.style.cssText='width:100%;margin:0;accent-color:#009dff';soundRange.setAttribute('aria-label','Хронология звука');soundWrap.append(soundMarks,soundRange);soundTimeline.append(soundTitle,soundWrap,audioToggle,soundLabel);playbackControls.after(soundTimeline);audioToggle.style.cssText=controlStyle+';width:auto;justify-self:center';let soundKey='',soundNodes=[],soundSelection=null;function renderSoundMarks(cut){const rec=selectedDemo||recordingDemo;const source=demo?(rec?.events||[]).map(e=>[e.t,e.musicContext]):rows.map(e=>[Date.parse(e.observedAt),e.payload?.musicContext]);const changes=[];let prev=null;for(const [t,m] of source){if(!m||!Number.isFinite(t))continue;const active=(m.active||[]).filter(x=>x.level>0).map(x=>String(x.id)).sort();const key=JSON.stringify(active);if(key===prev)continue;prev=key;changes.push({t,active})}const key=JSON.stringify([first,end,changes,window.SetkaMusicV1?.catalog?.().length||0]);if(key!==soundKey){soundKey=key;soundNodes=[];soundMarks.replaceChildren();for(const item of changes){const b=document.createElement('button');b.type='button';b.style.cssText='position:absolute;top:0;display:flex;align-items:center;gap:2px;height:26px;padding:3px;border:1px solid #66547c;border-radius:9px;background:#211a30;color:inherit;transform:translateX(-50%);left:'+Math.max(0,Math.min(100,100*(item.t-first)/Math.max(1,end-first)))+'%';const names=item.active.map(id=>window.SetkaMusicV1?.catalog?.().find(x=>x.id===id)?.title||id);b.title=names.join(', ')||'Тишина';b.setAttribute('aria-label',b.title);for(const id of item.active){const icon=document.createElement('span');icon.style.cssText='display:inline-flex;width:18px;height:18px;overflow:hidden';const html=window.SetkaMusicV1?.replayIcon?.(id);if(html)icon.innerHTML=html;else icon.textContent='♫';b.append(icon)}if(!item.active.length)b.textContent='×';b.onclick=()=>{soundSelection=soundSelection===item.t?null:item.t;selectedObservation=soundSelection===null?null:{id:'sound:'+item.t,from:item.t,to:item.t,color:'#ffdc5a'};renderSoundMarks(cut)};soundMarks.append(b);soundNodes.push({b,item})}}const current=changes.findLast(x=>x.t<=cut);for(const {b,item} of soundNodes){const on=item.t===soundSelection||item.t===current?.t;b.style.borderColor=on?'#ffdc5a':'#66547c';b.setAttribute('aria-pressed',String(on))}}
 chronologyPlay.onclick=bioPlay.onclick=playButton.onclick;
 const sliders=[slider,bioRange,sessionTime.querySelector('input'),soundRange];
 for(const range of sliders.filter(x=>x!==soundRange)){
  const row=document.createElement('div');
  row.style.cssText='display:flex;align-items:center;gap:8px;min-height:36px';
  const track=document.createElement('div');
  track.style.cssText='position:relative;display:flex;align-items:center;min-height:32px;flex:1;min-width:0';
  range.before(row);row.append(track);track.append(range);
  if(range===slider)row.append(chronologyPlay);
  if(range===bioRange)row.append(bioPlay);
  range.style.cssText='width:100%;margin:0;position:relative;z-index:1;accent-color:#009dff';
  const layer=document.createElement('div');
  layer.style.cssText='position:absolute;top:50%;left:8px;right:8px;height:0;pointer-events:none;z-index:2';
  track.append(layer);markerLayers.push(layer);
 }




 let historySpin=false;const hs=historyPanel.querySelector('[data-history-spin]');hs.onclick=e=>{e.preventDefault();e.stopPropagation();historySpin=!historySpin;hs.setAttribute('aria-pressed',String(historySpin));styleControls();for(const c of [hist,timelineCanvas,expandedCanvas]){paintCosts.delete(c);canvasPaint.delete(c)} };
 let demo=false,demoStart=0;
 const controls=panel.querySelector("[data-bio-controls]");demoButton.remove();
 function styleControls(){for(const b of [spin,stereo,hs,demoButton]){const on=b.getAttribute("aria-pressed")==="true";b.style.cssText="font:inherit;font-size:11px;line-height:1.2;padding:5px 9px;min-height:28px;width:auto;flex:0 0 auto;border-radius:20px;border:1px solid "+(on?"#a58ad0":"#45414e")+";background:"+(on?"#332647":"transparent")+";color:"+(on?"#e3d2ff":"#aaa")+";box-shadow:none";if(b===spin||b===hs)b.style.cssText+=";width:30px;height:30px;padding:0;font-size:18px;display:grid;place-items:center;touch-action:manipulation;pointer-events:auto"}}
 styleControls();
 demoButton.onclick=()=>{
  if(recordingDemo)return;
  const on=demoLiveSince===null;
  demoLiveSince=on?Date.now():null;selectedDemo=on?presetDemo:null;demo=on;
  demoStart=on?presetDemo.start:0;rows=[];orbits=[];chosen='';selectedObservation=null;observationKey='';
  playAt=null;paused=false;cursor=1000;slider.value='1000';stopReplayAudio();
  demoButton.setAttribute('aria-pressed',String(on));panel.querySelector('[data-demo-label]').hidden=!demo;
  update();showObservations(true);syncPlaybackButtons();styleControls();
 };

 let rotating=true,pair=false,chosen='',cursor=1000,raf=0,rows=[],orbits=[],first=0,end=0,lastUpdate=-Infinity,liveSession=false,liveUntil=0,previousFrame=0,playAt=null,playWall=0;
 const cams=[{a:0,b:0,z:1.8,x:0,y:0},{a:0,b:.12,roll:0,z:.74,x:0,y:0}];
 spin.onclick=e=>{e.preventDefault();e.stopPropagation();rotating=!rotating;spin.setAttribute('aria-pressed',String(rotating));styleControls();for(const c of [bio,historyBio,expandedCanvas]){paintCosts.delete(c);canvasPaint.delete(c)} };
 stereo.onclick=e=>{e.preventDefault();e.stopPropagation();pair=!pair;stereo.setAttribute('aria-pressed',String(pair));styleControls();for(const c of [bio,historyBio,expandedCanvas]){paintCosts.delete(c);canvasPaint.delete(c)} };
 select.onchange=()=>{stopReplayAudio();audioEnabled=false;audioToggle.textContent='▶ Воспроизвести звук';soundSelection=null;select.dataset.manual='1';chosen=select.value;demoLiveSince=null;demoButton.setAttribute('aria-pressed','false');styleControls();selectedDemo=demoOptions().find(x=>x.id===chosen)||null;demo=!!selectedDemo||!!recordingDemo;if(selectedDemo){demoStart=selectedDemo.start;orbits=[];rows=[]}panel.querySelector('[data-demo-label]').hidden=!demo;selectedObservation=null;observationKey='';playAt=null;paused=false;cursor=1000;slider.value='1000';lastUpdate=-Infinity};for(const range of sliders)range.oninput=()=>{selectedObservation=null;soundSelection=null;seekMoment(first+(end-first)*Number(range.value)/1000)};
 let orbitRows=[],orbitEnd=0,orbitMode='';
 function refreshOrbits(synthetic){
 const mode=JSON.stringify([synthetic,chosen,first]);
 const sig=x=>JSON.stringify([x.id,x.observedAt,x.value,x.quality,x.sourceType,x.synthetic]);
 const next=rows.map(sig);
 const prefix=mode===orbitMode&&next.length>=orbitRows.length&&orbitRows.every((x,i)=>x===next[i]);
 if(prefix&&liveUntil===orbitEnd&&next.length===orbitRows.length&&orbits.length)return;
 if(prefix&&orbits.length&&liveUntil>=orbitEnd){
 const boundary=orbitEnd; // Preserve already assigned complete beats when newer BPM samples arrive.
 let keep=orbits.length;
 while(keep>0&&(orbits[keep-1].t+orbits[keep-1].d>boundary||orbits[keep-1].u<1))keep--;
 const start=keep?orbits[keep-1].t+orbits[keep-1].d:first;
 // Keep the last valid predecessor and all subsequent samples; fall back for unordered input.
 let offset=0,ordered=true,previous=-Infinity;
 for(let k=0;k<rows.length;k++){const x=rows[k],at=Date.parse(x.observedAt);if(!Number.isFinite(at)||at<previous){ordered=false;break}previous=at;if(at<=start&&x.metric==='heart_rate'&&(synthetic?x.sourceType==='synthetic_bio_demo'&&x.synthetic===true:x.sourceType==='ble_heart_rate'&&x.synthetic!==true)&&x.quality==='ok'&&Number.isFinite(+x.value)&&+x.value>0)offset=k;if(at>start)break}
 const tail=buildOrbits(ordered&&rows.every((x,k)=>k===0||Date.parse(x.observedAt)>=Date.parse(rows[k-1].observedAt))?rows.slice(offset):rows,liveUntil,{synthetic,start,maxCount:1000000-keep});
 orbits.length=keep;for(const o of tail)orbits.push(o);
 }else orbits=buildOrbits(rows,liveUntil,{synthetic});
 orbitRows=next;orbitEnd=liveUntil;orbitMode=mode;
 }
 let lastArchiveRefresh=-Infinity;function update(){
 if(!recordingDemo&&performance.now()-lastArchiveRefresh>3000){lastArchiveRefresh=performance.now();restoreDemos();}
 if(demo){const rec=selectedDemo||recordingDemo;if(rec){const realIds=[...new Set((C.getData().physio?.samples||[]).filter(x=>x.metric==='heart_rate'&&x.sourceType==='ble_heart_rate'&&x.quality==='ok').map(x=>x.payload?.connectionId||x.sessionId).filter(Boolean))];const options=[new Option('Выбрать сессию',''),...realIds.map((id,i)=>new Option('Сессия '+(i+1),id)),...demoOptions().map(x=>new Option(x===presetDemo?'Демо · 8 минут':'Демо · '+new Date(x.start).toLocaleString(),x.id))];if(select.dataset.demoCount!==String(options.length)||select.dataset.ids!==''){select.replaceChildren(...options);select.dataset.demoCount=String(options.length);select.dataset.ids=''}select.value=demoLiveSince===null?rec.id:'';demoStart=rec.start;}if(first!==demoStart||!orbits.length||rows[0]?.sourceType!=='synthetic_bio_demo'){first=demoStart;rows=[];orbits=[];}liveSession=demoLiveSince!==null?Date.now()-demoLiveSince<480000:!!recordingDemo&&!selectedDemo;end=demoLiveSince!==null?Math.min(presetDemo.end,presetDemo.start+Date.now()-demoLiveSince):liveSession?Date.now():(selectedDemo?.end||Date.now());liveUntil=demoLiveSince!==null?Math.min(presetDemo.end,end+2000):liveSession?end+2000:end;let t=rows.length?Date.parse(rows.at(-1).observedAt)+1000:first;while(t<liveUntil){const seconds=(t-first)/1000;const h=rec?.simulation?[ [0,72],[30,76],[60,83],[90,88],[120,96],[150,89],[180,76],[210,72],[240,68],[270,65],[300,79],[330,85],[360,76],[390,69],[420,65],[450,62],[480,70] ].reduce((v,p,i,a)=>{if(i&&seconds>=a[i-1][0]&&seconds<=p[0]){const q=(seconds-a[i-1][0])/(p[0]-a[i-1][0]);return a[i-1][1]+(p[1]-a[i-1][1])*q*q*(3-2*q)}return v},72)+(seconds>=125&&seconds<170||seconds>=255&&seconds<300?5.5:2.2)*Math.sin(seconds*2*Math.PI/4.7)+1.1*Math.sin(seconds*1.73)+.6*Math.sin(seconds*3.19):72+12*Math.sin((t-first)/14000)+5*Math.sin((t-first)/3900);rows.push({id:(rec?.id||'demo')+':hr:'+t,metric:'heart_rate',sourceType:'synthetic_bio_demo',synthetic:true,quality:'ok',value:h,observedAt:new Date(t).toISOString(),payload:{connectionId:rec?.id||'demo'}});t+=1000}refreshOrbits(true);return}
 const all=(C.getData().physio?.samples||[]).filter(s=>(s.payload?.connectionId||s.sessionId)&&s.metric==='heart_rate'&&s.sourceType==='ble_heart_rate'&&s.quality==='ok');
 const ids=[...new Set(all.map(s=>s.payload?.connectionId||s.sessionId))];const active=getConnection()||C.getActiveSession()?.id;
 if(!ids.includes(chosen)||(!select.dataset.manual&&ids.includes(active)))chosen=ids.includes(active)?active:ids.at(-1)||'';
 if(select.dataset.ids!==JSON.stringify([ids,demoRecords.map(x=>x.id)])){select.replaceChildren(new Option('Выбрать сессию',''),...ids.map((id,i)=>new Option('Сессия '+(i+1),id)),...demoOptions().map(x=>new Option(x===presetDemo?'Демо · 8 минут':'Демо · '+new Date(x.start).toLocaleString(),x.id)));select.dataset.ids=JSON.stringify([ids,demoRecords.map(x=>x.id)])}
 select.value=chosen;void loadECG(chosen);rows=all.filter(s=>(s.payload?.connectionId||s.sessionId)===chosen).sort((a,b)=>Date.parse(a.observedAt)-Date.parse(b.observedAt));
 first=Date.parse(rows[0]?.observedAt)||0;end=rows.length?(active===chosen?Math.min(Date.now(),Date.parse(rows.at(-1).observedAt)+15000):Date.parse(rows.at(-1).observedAt)):0;
 liveSession=!!rows.length&&active===chosen;liveUntil=liveSession?Date.parse(rows.at(-1).observedAt)+15000:end;
 refreshOrbits(false);
 }
 const cache=new Map();const MAX_GEOMETRY_CACHE=4096;
 function points(o){const key=o.h;let p=cache.get(key);if(p)return p;const A=heart(0),r=72/o.h;p=new Float32Array(193*4);for(let j=0;j<=192;j++){const q=pulseShape[j],x=(q[0]-A[0])*r,y=(q[1]-A[1])*r+A[1]+.78;p[j*4+1]=y;p[j*4+3]=x}if(cache.size>=MAX_GEOMETRY_CACHE)cache.delete(cache.keys().next().value);cache.set(key,p);return p}
 function color(t,cut){const v=BIO_VISUAL,q=Math.exp(-Math.max(0,cut-t)/3300),s=Math.pow(Math.max(0,Math.min(1,(t-first)/Math.max(1,cut-first))),v.curve)*v.gradient,f=s+(1-s)*q**.65,h=q**3.5;return 'rgb('+v.cold.map((x,i)=>Math.round((x*v.floor*(1-f)+v.hot[i]*f)*(1-h)+[255,245,235][i]*h)).join(',')+')'}
 const archivePaths=new WeakMap();const gpuArchives=new WeakMap();
 function hideGpuLayer(c){const state=gpuArchives.get(c);if(state?.surface)state.surface.style.visibility='hidden';}
 const gpuWrappers=new WeakMap();
 function mountGpuLayer(c,surface){if(surface.parentNode)return;let wrap=gpuWrappers.get(c);if(!wrap||c.parentNode!==wrap){wrap=document.createElement('div');wrap.dataset.bioGpuWrapper='true';wrap.style.cssText='position:relative;width:100%;isolation:isolate;background:#090710';c.before(wrap);wrap.append(c);gpuWrappers.set(c,wrap)}wrap.append(surface);const ecg=ecgGpuLayers.get(c)?.surface===surface;surface.dataset.bioGpuLayer=ecg?'ecg':'pulse';surface.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:'+(ecg?1:0);c.style.position='relative';c.style.zIndex='2';c.style.background='transparent';surface.setAttribute('aria-hidden','true');}
 function gpuArchive(c,g,orbits,points,start,old,stride,batch,cut,paintColor,view){
 if(!gpuEnabled()||view.overview||old<=start){hideGpuLayer(c);return false}
 let state=gpuArchives.get(c);if(state?.failed)return false;try{
 if(!state){const surface=document.createElement('canvas'),renderer=createBioGpuStrokes(surface);if(!renderer){gpuArchives.set(c,{failed:true});return false}state={surface,renderer,key:'',geometry:createBioArchiveBuffer(),packed:null};gpuArchives.set(c,state)}
 const {surface,renderer}=state;if(surface.width!==c.width||surface.height!==c.height){surface.width=c.width;surface.height=c.height}
 const {entries,built}=state.geometry.update(orbits,points,{start,stop:old,stride,epoch:view.epoch});
 const projectionKey=view.overview?view.first+':'+view.end:'';const previous=state.packed;
 if(!previous||previous.projectionKey!==projectionKey||built||previous.entries.length!==entries.length||entries.some((e,i)=>e!==previous.entries[i])){
 const vertices=new Float32Array(entries.reduce((n,e)=>n+e.vertices.length,0)),batches=[];let offset=0;
 for(const [k,e] of entries.entries()){vertices.set(e.vertices,offset);if(view.overview){const o=orbits[start+k];for(let j=2;j<e.vertices.length;j+=3){const u=e.vertices[j]-(start+k);vertices[offset+j]=(o.t+u*o.d-view.first)/Math.max(1,view.end-view.first)}}batches.push({start:offset/3,count:e.vertices.length/3});offset+=e.vertices.length}
 if(!renderer.uploadGeometry(vertices,batches))throw Error('GPU geometry upload failed');state.packed={entries,vertices,batches,projectionKey};state.key='';
 }
 const key=[view.epoch,start,old,batch,stride].join(':');
 if(state.key!==key){const {batches}=state.packed;const timed=batches.map((item,i)=>{const b=start+Math.floor(i/batch)*batch,e=Math.min(old,b+batch),time=((orbits[b].t+orbits[e-1].t+orbits[e-1].d)/2-view.first)/1000;return {...item,color:[time,0,0,1]}});if(!renderer.uploadColors(timed))throw Error('GPU upload failed');state.key=key}

 const stereo=view.eyes===2,ew=view.width/view.eyes;
 const views=stereo?[{origin:view.origin,rotation:view.rotation,left:view.left,right:view.right},{origin:[view.origin[0]+ew,view.origin[1]],rotation:[view.rotation[0]*Math.cos(.13)-view.rotation[1]*Math.sin(.13),view.rotation[1]*Math.cos(.13)+view.rotation[0]*Math.sin(.13)],left:ew,right:view.width}]:[{origin:view.origin,rotation:view.rotation,left:view.left,right:view.right}];
 if(!stereo||view.left===0){state.stereoReady=false;if(!renderer.draw({...view,step:view.overview?view.width*.76:view.step,center:view.overview?.5:view.center,timeColor:true,clock:(cut-view.first)/1000,views}))throw Error('GPU draw failed');state.stereoReady=stereo}else if(!state.stereoReady)return false;
 mountGpuLayer(c,surface);surface.style.visibility='visible';if(!stereo||view.left===0)perfCount(c,'gpuPulseDraw');return true;
 }catch(e){perfCount(c,'gpuPulseFallback');hideGpuLayer(c);state?.renderer?.dispose();gpuArchives.set(c,{failed:true});return false}
 }
const ecgGpuLayers=new WeakMap();
 function hideEcgGpu(c){const state=ecgGpuLayers.get(c);if(state){state.ready=false;if(state.surface)state.surface.style.visibility='hidden'}}
 function drawEcgGpu(c,entries,view,position,projectionKey=''){
 if(!entries.length){hideEcgGpu(c);return false}
 let state=ecgGpuLayers.get(c);if(state?.failed)return false;
 try{
 if(!state){const surface=document.createElement('canvas'),renderer=createBioGpuStrokes(surface);if(!renderer){ecgGpuLayers.set(c,{failed:true});return false}state={surface,renderer,entries:[]};ecgGpuLayers.set(c,state)}
 const {surface,renderer}=state;
 if(surface.width!==c.width||surface.height!==c.height){surface.width=c.width;surface.height=c.height}
 if(state.projectionKey!==projectionKey||entries.length!==state.entries.length||entries.some((e,i)=>e.index!==state.entries[i].index||e.geometry!==state.entries[i].geometry)){
 const packed=packBioEcgArchive(entries,position);if(!renderer.upload(packed.vertices,packed.batches))throw Error('ECG upload failed');state.entries=entries;state.projectionKey=projectionKey}
 state.ready=false;if(!renderer.draw(view))throw Error('ECG draw failed');state.ready=true;
 if(!surface.parentNode){if(c.parentElement?.style.isolation==='isolate'){c.parentElement.append(surface);surface.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:0';surface.setAttribute('aria-hidden','true')}else mountGpuLayer(c,surface)}
 surface.style.visibility='visible';perfCount(c,'gpuEcgDraw');return true
 }catch(e){perfCount(c,'gpuEcgFallback');hideEcgGpu(c);state?.renderer?.dispose();ecgGpuLayers.set(c,{failed:true});return false}
 }
 const ecgTemplates=new Map();function ecgTemplate(n,j){let template=ecgTemplates.get(n);if(!template){if(ecgTemplates.size>=64)ecgTemplates.delete(ecgTemplates.keys().next().value);template=new Map();ecgTemplates.set(n,template)}let p=template.get(j);if(!p){const v=j/n;const q=heart(v*.5-.5),a=heart(Math.max(0,v-.001)*.5-.5),b=heart(Math.min(1,v+.001)*.5-.5),dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;p={q,dx,dy,l};if(template.size<4096)template.set(j,p)}return p}
 const canvasPaint=new WeakMap(),ecgArchiveGeometry=new Map();let ecgArchiveEpoch='';const ecgPacketIds=new WeakMap(),ecgPacketSignatures=new WeakMap();let ecgPacketSerial=0;
 function ecgArchiveKey(o,limit,stride,packets){let lo=0,hi=packets.length;while(lo<hi){const m=(lo+hi)>>1;if(packets[m].end<o.t)lo=m+1;else hi=m}const ids=[];for(let k=Math.max(0,lo-1);k<packets.length;k++){const p=packets[k];if(!ecgPacketIds.has(p))ecgPacketIds.set(p,++ecgPacketSerial);let signature=ecgPacketSignatures.get(p);if(signature===undefined){signature=JSON.stringify([p.end,p.samples]);ecgPacketSignatures.set(p,signature)}ids.push(demo?ecgPacketIds.get(p):signature);if(p.end>=o.t+o.d)break}return [o.t,o.d,o.h,limit,stride,...ids].join(':')}
 const paintCosts=new WeakMap();let paintTurn=0;
 const perfEnabled=new URLSearchParams(location.search).get('bioPerf')==='1';
 let rendererMode=globalThis.SETKA_BIO_GPU_EXPERIMENT?'gpu':'canvas';const gpuEnabled=()=>rendererMode==='gpu';
 const perf={frames:[],paints:[],inputs:[],samples:[],last:0,reportAt:0,counts:{},windowStart:performance.now()};
 function perfCount(c,key){if(!perfEnabled)return;const name=c===bio?'bio':c===hist?'history':c===historyBio?'historyBio':c===timelineCanvas?'timeline':'expanded';const row=perf.counts[name]??(perf.counts[name]={});row[key]=(row[key]||0)+1;}
 function perfReset(now){perf.counts={};perf.windowStart=now;}
 const bounded=(a,v,n=600)=>{a.push(v);if(a.length>n)a.shift()};
 let perfBox,perfText;
 if(perfEnabled){perfBox=document.createElement('details');perfBox.style.cssText='padding:8px;color:inherit;font:12px system-ui';const summary=document.createElement('summary');summary.textContent='SETKA · Performance Monitor';perfText=document.createElement('pre');perfText.style.whiteSpace='pre-wrap';const download=document.createElement('button');download.type='button';download.textContent='Сохранить диагностический отчёт';download.onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify({version:1,samples:perf.samples,environment:{userAgent:navigator.userAgent,dpr:devicePixelRatio}},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='setka-performance.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};const mode=document.createElement('select');mode.setAttribute('aria-label','Диагностический движок');for(const [value,label] of [['baseline','Canvas · исходная отрисовка'],['canvas','Canvas · оптимизированный'],['gpu','GPU · экспериментальный']]){const option=document.createElement('option');option.value=value;option.textContent=label;mode.append(option)}mode.value=rendererMode;mode.onchange=()=>{rendererMode=mode.value;for(const c of [bio,hist,historyBio,timelineCanvas,expandedCanvas]){canvasPaint.delete(c);paintCosts.delete(c);hideGpuLayer(c);hideEcgGpu(c)}perf.frames.length=0;perf.paints.length=0;perf.inputs.length=0;perf.last=0;perf.reportAt=performance.now();perfReset(perf.reportAt)};perfBox.append(summary,mode,perfText,download);panel.append(perfBox);
 for(const root of [panel,historyPanel,sessionsPanel])root.addEventListener('click',e=>{if(!perfEnabled)return;const start=performance.now(),delay=Math.max(0,start-e.timeStamp);requestAnimationFrame(()=>bounded(perf.inputs,{dispatchMs:delay,nextFrameMs:performance.now()-start}))},true);
 }
 function perfTick(now){if(!perfEnabled)return;if(perf.last&&now-perf.last<10000)bounded(perf.frames,now-perf.last);perf.last=now;if(now-perf.reportAt<1000)return;perf.reportAt=now;const stats=a=>{if(!a.length)return null;const b=a.slice().sort((x,y)=>x-y);return {mean:a.reduce((x,y)=>x+y,0)/a.length,p95:b[Math.floor((b.length-1)*.95)],max:b.at(-1)}};const frames=stats(perf.frames),sample={elapsedSec:Math.max(0,(end-first)/1000),fps:frames?1000/frames.mean:null,frameMs:frames,missed60HzFrames:perf.frames.reduce((sum,ms)=>sum+Math.max(0,Math.round(ms/(1000/60))-1),0),paintMs:stats(perf.paints.map(x=>x.ms)),inputDispatchMs:stats(perf.inputs.map(x=>x.dispatchMs)),inputNextFrameMs:stats(perf.inputs.map(x=>x.nextFrameMs)),orbits:orbits.length,pulse:visible.pulse,ecg:visible.ecg,stereo:pair,renderer:rendererMode,camera:{bioAngle:cams[0].a,historyAngle:cams[1].roll,historyYaw:cams[1].a,historyPitch:cams[1].b,bioZoom:cams[0].z,historyZoom:cams[1].z,rotating,historySpin},viewport:{bio:bio.getBoundingClientRect().toJSON(),history:hist.getBoundingClientRect().toJSON(),width:innerWidth,height:innerHeight},renderWindowMs:now-perf.windowStart,renderCounts:Object.fromEntries(Object.entries(perf.counts).map(([k,v])=>[k,{...v,drawFps:(v.completed||0)*1000/Math.max(1,now-perf.windowStart)}])),gpuLayers:[bio,hist,historyBio,timelineCanvas,expandedCanvas].reduce((n,c)=>n+[gpuArchives.get(c),ecgGpuLayers.get(c)].filter(x=>x?.surface?.isConnected&&x.surface.style.visibility==='visible').length,0),heapBytes:performance.memory?.usedJSHeapSize??null};bounded(perf.samples,sample,7200);if(perfBox.open)perfText.textContent=JSON.stringify(sample,null,2);perf.frames.length=0;perf.paints.length=0;perf.inputs.length=0;perfReset(now);}
 
 function canvasOnscreen(c){
 if(!c.isConnected||!c.getClientRects().length)return false;
 const bounds=c.getBoundingClientRect();
 return bounds.width>0&&bounds.height>0&&bounds.bottom>0&&bounds.top<innerHeight&&bounds.right>0&&bounds.left<innerWidth;
 }
 function scheduledDraw(c,cam,history,cut,now){
 if(!canvasOnscreen(c))return;const previous=paintCosts.get(c);if(previous&&now-previous.at<Math.max(16,previous.cost)){perfCount(c,'throttled');return;}const started=performance.now();draw(c,cam,history,cut);const cost=performance.now()-started;paintCosts.set(c,{at:performance.now(),cost:previous?previous.cost*.7+cost*.3:cost});}
 function draw(c,cam,history,cut){if(!perfEnabled)return drawCore(c,cam,history,cut);const renderer=rendererMode==='baseline'?drawBaseline:drawCore;const started=performance.now();try{perfCount(c,'attempted');const result=renderer(c,cam,history,cut);if(result===true)perfCount(c,'completed');return result}finally{bounded(perf.paints,{ms:performance.now()-started,history})}}
 function drawBaseline(c,cam,history,cut){
 const w=c.clientWidth,h=c.clientHeight;if(!w||!h)return;
 const d=Math.min(devicePixelRatio||1,2);if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){c.width=Math.round(w*d);c.height=Math.round(h*d)}
 const g=c.getContext('2d');g.setTransform(d,0,0,d,0,0);g.fillStyle='#090710';g.fillRect(0,0,w,h);if(!orbits.length){g.fillStyle='#999';g.font='13px system-ui';g.textAlign='center';g.fillText('Ожидаем измерения пульса',w/2,h/2);return}
 const eyes=pair&&!history?2:1;let lo=0,hi=orbits.length;while(lo<hi){const m=(lo+hi)>>1;if(orbits[m].t<cut)lo=m+1;else hi=m}const overview=history&&(c===timelineCanvas||c===expandedCanvas);const count=overview?orbits.length:lo;if(!count)return;const drawCut=overview?end:cut;
 const layoutOrbits=overview?orbits:orbits.slice(0,count);const lastVisible=layoutOrbits.at(-1);if(!overview&&lastVisible)layoutOrbits[layoutOrbits.length-1]={...lastVisible,u:Math.min(lastVisible.u,Math.max(0,(cut-lastVisible.t)/lastVisible.d))};
 const {step,center,angularStep}=bioSpiralLayout(layoutOrbits,w,cam.z,density,overview);
 for(let eye=0;eye<eyes;eye++){const ew=w/eyes,a=(history?0:cam.a)+(eyes===2?(eye-.5)*.13:0),ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(history?cam.a+cam.b:cam.b),sb=Math.sin(history?cam.a+cam.b:cam.b),scale=cam.z*(history?Math.min(ew*.13,h*.22):Math.min(ew,h)*.17);
 g.save();g.beginPath();g.rect(eye*ew,0,ew,h);g.clip();g.lineJoin='round';g.lineCap='round';g.lineWidth=BIO_VISUAL.width/d;
 let start=0,stop=count;if(history&&Math.abs(ca)>.12){const margin=(ew/2+6*scale+Math.abs(cam.x))/(Math.abs(ca)*step);start=Math.max(0,Math.floor(center-margin));stop=Math.min(count,Math.ceil(center+margin))}
 let head=null;
 function project(p,j,i,u){const theta=(i+u)*angularStep,x=history?(overview?((orbits[i].t+u*orbits[i].d-first)/Math.max(1,end-first)-.5)*w*.76/scale:(i+u-center)*step/scale):p[j+3]*Math.cos(theta),y=p[j+1],z=history?p[j+3]:p[j+3]*Math.sin(theta);return [eye*ew+ew/2+cam.x+scale*(x*ca+z*sa),h/2+cam.y-scale*(y*cb-(z*ca-x*sa)*sb)]}
 if(visible.pulse){
 let old=start; // All pulse beats use the same projection and stroke path, including the growing head.
 const batch=Math.max(1,Math.ceil((old-start)/256));
 for(let b=start;b<old;b+=batch){const end=Math.min(old,b+batch);g.beginPath();for(let i=b;i<end;i++){const o=orbits[i],p=points(o),m=Math.floor(o.u*192);for(let j=0;j<=m;j++){const a=project(p,j*4,i,j/192);j?g.lineTo(...a):g.moveTo(...a)}}g.strokeStyle=overview&&orbits[b].t>cut?'rgba(150,100,220,.23)':color((orbits[b].t+orbits[end-1].t+orbits[end-1].d)/2,cut);g.stroke()}
 for(let i=old;i<stop;i++){const o=orbits[i],p=points(o),u=Math.min(o.u,Math.max(0,(drawCut-o.t)/o.d)),m=Math.floor(u*192);
 for(let j=0;j<m;j+=12){const k=Math.min(m,j+12),a=project(p,j*4,i,j/192),b=project(p,k*4,i,k/192),ta=o.t+j/192*o.d,tb=o.t+k/192*o.d,q=Math.exp(-Math.max(0,cut-(ta+tb)/2)/3300);g.beginPath();g.moveTo(...a);for(let z=j+1;z<=k;z++)g.lineTo(...project(p,z*4,i,z/192));g.strokeStyle='rgba(255,38,39,'+(.09*q*q)+')';g.lineWidth=(BIO_VISUAL.width+Math.min(history?step*d*.55:2,2))/d;g.stroke();const grad=g.createLinearGradient(...a,...b);grad.addColorStop(0,color(ta,cut));grad.addColorStop(1,color(tb,cut));g.strokeStyle=grad;g.lineWidth=BIO_VISUAL.width/d;g.stroke()}
 const f=u*192-m,k=Math.min(192,m+1),tail=Array.from({length:4},(_,j)=>p[m*4+j]+(p[k*4+j]-p[m*4+j])*f),a=project(p,m*4,i,m/192),b=project(tail,0,i,u);g.beginPath();g.moveTo(...a);g.lineTo(...b);g.strokeStyle=color(o.t+u*o.d,cut);g.stroke();if(i===count-1)head=b;
 }
 if(head){g.fillStyle='#fff5ef';g.shadowColor='#ff2627';g.shadowBlur=4;g.beginPath();g.arc(...head,Math.max(1,2/d),0,Math.PI*2);g.fill();g.shadowBlur=0}}
 const highlights=history?activeCheckpoints(cut):[];if(history&&visible.pulse)for(const {from,to,id} of highlights.filter(x=>!String(x.id).startsWith('ЭКГ'))){g.save();g.strokeStyle='#ffdc5a';g.lineWidth=3/d;g.shadowColor='#ffdc5a';g.shadowBlur=8;for(let i=start;i<stop;i++){const o=orbits[i];if(o.t>to||o.t+o.d<from)continue;const p=points(o),m=Math.floor(Math.min(o.u,Math.max(0,(drawCut-o.t)/o.d))*192);g.beginPath();for(let j=0;j<=m;j++){const a=project(p,j*4,i,j/192);j?g.lineTo(...a):g.moveTo(...a)}g.stroke()}g.restore()}
 if(visible.ecg){const readVoltage=voltageReader(currentPackets());g.strokeStyle='#56e6d4';g.lineWidth=1.3/d;g.lineJoin='miter';for(let i=start;i<stop;i++){const o=orbits[i],u=Math.min(o.u,Math.max(0,(drawCut-o.t)/o.d)),n=Math.max(2,Math.ceil(o.d*.13)),A=heart(0),r=72/o.h;for(const side of [-1,1]){g.strokeStyle=history&&highlights.some(x=>String(x.id).startsWith('ЭКГ')&&x.from<=o.t+o.d&&x.to>=o.t)?'#ffdc5a':overview&&o.t>cut?'rgba(86,230,212,.22)':'#56e6d4';g.beginPath();let pen=false;for(let j=0;j<=Math.floor(u*n);j++){const v=j/n,signal=readVoltage(o.t+v*o.d);if(signal===null){pen=false;continue}const q=heart(v*.5-.5),a=heart(Math.max(0,v-.001)*.5-.5),b=heart(Math.min(1,v+.001)*.5-.5),dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;const x=side*(Math.abs(q[0]-A[0])*r*1.16+Math.abs(dy/l)*signal*.00048),y=(q[1]-A[1])*r*1.16+A[1]+.78-dx/l*signal*.00048;const p=project([0,y,0,x],0,i,v);pen?g.lineTo(...p):g.moveTo(...p);pen=true}g.stroke()}}}
 g.restore();
 }

 return true;
 }

 function drawOriginalSphere(c,cam,history,cut){
 hideGpuLayer(c);hideEcgGpu(c);
 const w=c.clientWidth,h=c.clientHeight;if(!w||!h)return;
 const d=Math.min(devicePixelRatio||1,orbits.length>1000?1:2);if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){c.width=Math.round(w*d);c.height=Math.round(h*d)}
 const g=c.getContext('2d');g.setTransform(d,0,0,d,0,0);g.fillStyle='#090710';g.fillRect(0,0,w,h);if(!orbits.length){g.fillStyle='#999';g.font='13px system-ui';g.textAlign='center';g.fillText('Ожидаем измерения пульса',w/2,h/2);return}
 const eyes=pair&&!history?2:1;let lo=0,hi=orbits.length;while(lo<hi){const m=(lo+hi)>>1;if(orbits[m].t<cut)lo=m+1;else hi=m}const overview=history&&(c===timelineCanvas||c===expandedCanvas);const count=overview?orbits.length:lo;if(!count)return;const drawCut=overview?end:cut;
 const last=orbits[count-1],progress=count-1+Math.min(last.u,Math.max(0,(drawCut-last.t)/last.d)),natural=Math.max(2.5,15*cam.z/1.75)*(.8+density[1]*.065),minStep=2.5+density[1]*.055,free=natural/Math.sqrt(1+(progress*natural/(w*.76))**2),step=overview?Math.max(.001,w*.76/Math.max(1,progress)):smoothMax(free,minStep,.65),travel=overview?0:smoothMax(0,progress*step-w*.76,w*.06),center=progress/2+travel/(2*step);
 const angularStart=.5+density[0]*.3,angularFloor=.1+density[0]*.035,angularStep=smoothMax(angularStart/Math.sqrt(1+(progress*angularStart/180)**2),angularFloor,.1)*Math.PI/180;
 const orbitCos=new Float64Array(count),orbitSin=new Float64Array(count);
 for(let i=0;i<count;i++){orbitCos[i]=Math.cos(i*angularStep);orbitSin[i]=Math.sin(i*angularStep)}
 const phaseCos=new Float64Array(193),phaseSin=new Float64Array(193);
 for(let j=0;j<=192;j++){phaseCos[j]=Math.cos(j/192*angularStep);phaseSin[j]=Math.sin(j/192*angularStep)}
 const spherePackets=visible.ecg?currentPackets():[];const sphereVoltage=new Map(),readSphereVoltage=voltageReader(spherePackets);
 for(let eye=0;eye<eyes;eye++){const ew=w/eyes,a=cam.a+(eyes===2?(eye-.5)*.13:0),ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(cam.b),sb=Math.sin(cam.b),scale=cam.z*(history?Math.min(ew*.13,h*.22):Math.min(ew,h)*.17);
 g.save();g.beginPath();g.rect(eye*ew,0,ew,h);g.clip();g.lineJoin='round';g.lineCap='round';g.lineWidth=BIO_VISUAL.width/d;
 let start=0,stop=count;if(history&&!overview&&Math.abs(ca)>.12){const margin=(ew/2+6*scale+Math.abs(cam.x))/(Math.abs(ca)*step);start=Math.max(0,Math.floor(center-margin));stop=Math.min(count,Math.ceil(center+margin))}
 let head=null;
 function projectPoint(radial,y,i,u,index=-1){
 const cu=index<0?Math.cos(u*angularStep):phaseCos[index];
 const su=index<0?Math.sin(u*angularStep):phaseSin[index];
 const x=radial*(orbitCos[i]*cu-orbitSin[i]*su);
 const z=radial*(orbitSin[i]*cu+orbitCos[i]*su);
 return [eye*ew+ew/2+cam.x+scale*(x*ca+z*sa),h/2+cam.y-scale*(y*cb-(z*ca-x*sa)*sb)];
 }
 function project(p,j,i,u){return projectPoint(p[j+3],p[j+1],i,u,p.length===4?-1:j/4)}

 if(visible.pulse){
 let old=start;while(old<stop&&(overview||cut-orbits[old].t-orbits[old].d>33000))old++;
 const batch=Math.max(1,Math.ceil((old-start)/256));
 // Use fewer archived points only when the sampled chord stays subpixel.
 const ox=eye*ew+ew/2+cam.x,oy=h/2+cam.y;
 for(let b=start;b<old;b+=batch){
  const end=Math.min(old,b+batch);
  g.beginPath();
  for(let i=b;i<end;i++){
   const o=orbits[i],p=points(o),m=Math.floor(o.u*192);
   const indices=angularStep<=Math.PI/90?archivedPulseIndices(scale*72/o.h*d):allPulseIndices;
   const ia=i*angularStep-a;
   const ca=Math.cos(ia),sa=Math.sin(ia);
   let lastIndex=0;
   for(const j of indices){
    if(j>m)break;
    lastIndex=j;
    const radial=p[j*4+3]*scale;
    const px=ox+radial*(ca*phaseCos[j]-sa*phaseSin[j]);
    const py=oy-p[j*4+1]*scale*cb+radial*(sa*phaseCos[j]+ca*phaseSin[j])*sb;
    if(j)g.lineTo(px,py);else g.moveTo(px,py);
   }
   if(lastIndex!==m)g.lineTo(...project(p,m*4,i,m/192));
   if(o.u*192>m){
    const f=o.u*192-m;
    g.lineTo(...projectPoint(p[m*4+3]+(p[m*4+7]-p[m*4+3])*f,p[m*4+1]+(p[m*4+5]-p[m*4+1])*f,i,o.u));
   }
  }
  g.strokeStyle=overview&&orbits[b].t>cut?'rgba(150,100,220,.23)':color((orbits[b].t+orbits[end-1].t+orbits[end-1].d)/2,cut);
  g.stroke();
 }
 for(let i=old;i<stop;i++){const o=orbits[i],p=points(o),u=Math.min(o.u,Math.max(0,(cut-o.t)/o.d)),m=Math.floor(u*192);
 for(let j=0;j<m;j+=12){const k=Math.min(m,j+12),a=project(p,j*4,i,j/192),b=project(p,k*4,i,k/192),ta=o.t+j/192*o.d,tb=o.t+k/192*o.d,q=Math.exp(-Math.max(0,cut-(ta+tb)/2)/3300);g.beginPath();g.moveTo(...a);for(let z=j+1;z<=k;z++)g.lineTo(...project(p,z*4,i,z/192));g.strokeStyle='rgba(255,38,39,'+(.09*q*q)+')';g.lineWidth=(BIO_VISUAL.width+Math.min(history?step*d*.55:2,2))/d;g.stroke();const grad=g.createLinearGradient(...a,...b);grad.addColorStop(0,color(ta,cut));grad.addColorStop(1,color(tb,cut));g.strokeStyle=grad;g.lineWidth=BIO_VISUAL.width/d;g.stroke()}
 const f=u*192-m,k=Math.min(192,m+1),tail=Array.from({length:4},(_,j)=>p[m*4+j]+(p[k*4+j]-p[m*4+j])*f),a=project(p,m*4,i,m/192),b=project(tail,0,i,u);g.beginPath();g.moveTo(...a);g.lineTo(...b);g.strokeStyle=color(o.t+u*o.d,cut);g.stroke();if(i===count-1)head=b;
 }
 if(head){g.fillStyle='#fff5ef';g.shadowColor='#ff2627';g.shadowBlur=4;g.beginPath();g.arc(...head,Math.max(1,2/d),0,Math.PI*2);g.fill();g.shadowBlur=0}}
 const highlights=history?lightCheckpoints(cut):[];if(history&&visible.pulse)for(const {from,to,id} of highlights.filter(x=>!String(x.id).startsWith('ЭКГ'))){g.save();g.strokeStyle='#ffdc5a';g.lineWidth=3/d;g.shadowColor='#ffdc5a';g.shadowBlur=8;for(let i=start;i<stop;i++){const o=orbits[i];if(o.t>to||o.t+o.d<from)continue;const p=points(o),m=Math.floor(Math.min(o.u,Math.max(0,(drawCut-o.t)/o.d))*192);g.beginPath();for(let j=0;j<=m;j++){const a=project(p,j*4,i,j/192);j?g.lineTo(...a):g.moveTo(...a)}g.stroke()}g.restore()}
 if(visible.ecg&&spherePackets.length){g.strokeStyle='#56e6d4';g.lineWidth=1.3/d;g.lineJoin='miter';for(let i=start;i<stop;i++){const o=orbits[i],u=Math.min(o.u,Math.max(0,(drawCut-o.t)/o.d)),n=Math.max(2,Math.ceil(o.d*.13)),A=heart(0),r=72/o.h;for(const side of [-1,1]){g.strokeStyle=history&&highlights.some(x=>String(x.id).startsWith('ЭКГ')&&x.from<=o.t+o.d&&x.to>=o.t)?'#ffdc5a':overview&&o.t>cut?'rgba(86,230,212,.22)':'#56e6d4';g.beginPath();let pen=false;for(let j=0;j<=Math.floor(u*n);j++){const v=j/n,sampleTime=o.t+v*o.d,signal=sphereVoltage.has(sampleTime)?sphereVoltage.get(sampleTime):readSphereVoltage(sampleTime);sphereVoltage.set(sampleTime,signal);if(signal===null){pen=false;continue}const {q,dx,dy,l}=ecgTemplate(n,j);const x=side*(Math.abs(q[0]-A[0])*r*1.16+Math.abs(dy/l)*signal*.00048),y=(q[1]-A[1])*r*1.16+A[1]+.78-dx/l*signal*.00048;const p=projectPoint(x,y,i,v);pen?g.lineTo(...p):g.moveTo(...p);pen=true}g.stroke()}}}
 g.restore();
 }

 return true;
 }
 function drawCore(c,cam,history,cut){
 if(!c.isConnected||!c.getClientRects().length){perfCount(c,'hidden');return;}const rect=c.getBoundingClientRect();if(rect.bottom<0||rect.top>innerHeight||rect.right<0||rect.left>innerWidth){perfCount(c,'offscreen');return;}const stamp=[first,end,Math.floor(cut/16),cam.a,cam.b,cam.roll,cam.z,cam.x,cam.y,visible.pulse,visible.ecg,pair,String(density),selectedObservation?.id,c.clientWidth,c.clientHeight].join('|');if(canvasPaint.get(c)===stamp){perfCount(c,'unchanged');return;}canvasPaint.set(c,stamp);
 if(!history)return drawOriginalSphere(c,cam,history,cut);
 const w=c.clientWidth,h=c.clientHeight;if(!w||!h)return;
 const d=Math.min(devicePixelRatio||1,orbits.length>1000?1:2);if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){c.width=Math.round(w*d);c.height=Math.round(h*d)}
 const g=c.getContext('2d');g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);if(gpuEnabled()){if(c.parentElement?.style.isolation!=='isolate')c.style.background='#090710'}else{g.fillStyle='#090710';g.fillRect(0,0,w,h)}if(!orbits.length){hideGpuLayer(c);hideEcgGpu(c);g.fillStyle='#999';g.font='13px system-ui';g.textAlign='center';g.fillText('Ожидаем измерения пульса',w/2,h/2);return}
 const eyes=pair&&!history?2:1;let lo=0,hi=orbits.length;while(lo<hi){const m=(lo+hi)>>1;if(orbits[m].t<cut)lo=m+1;else hi=m}const overview=history&&(c===timelineCanvas||c===expandedCanvas);const count=overview?orbits.length:lo;if(!count){hideGpuLayer(c);hideEcgGpu(c);return}const drawCut=overview?end:cut;
 const layoutOrbits=overview?orbits:orbits.slice(0,count);const lastVisible=layoutOrbits.at(-1);if(!overview&&lastVisible)layoutOrbits[layoutOrbits.length-1]={...lastVisible,u:Math.min(lastVisible.u,Math.max(0,(cut-lastVisible.t)/lastVisible.d))};
 const {step,center,angularStep}=bioSpiralLayout(layoutOrbits,w,cam.z,density,overview);
 const framePackets=visible.ecg?currentPackets():[],ecgFrameGeometry=new Map(),readVoltage=voltageReader(framePackets);const epoch=String(first)+':'+String(chosen)+':'+String((selectedDemo||recordingDemo)?.id)+':'+demo;if(epoch!==ecgArchiveEpoch){ecgArchiveGeometry.clear();ecgArchiveEpoch=epoch}
 hideGpuLayer(c);if(!visible.ecg||overview||!gpuEnabled()||!history)hideEcgGpu(c);const frameHighlights=history?activeCheckpoints(cut):[];const frameColors=new Map();function paintColor(t){let value=frameColors.get(t);if(value===undefined){value=color(t,cut);frameColors.set(t,value)}return value}
 for(let eye=0;eye<eyes;eye++){const ew=w/eyes,a=cam.a+(eyes===2?(eye-.5)*.13:0),ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(cam.b),sb=Math.sin(cam.b),axis=chronologyProjection(a,cam.b,cam.roll||0),scale=cam.z*(history?Math.min(ew*.13,h*.22):Math.min(ew,h)*.17);
 g.save();g.beginPath();g.rect(eye*ew,0,ew,h);g.clip();g.lineJoin='round';g.lineCap='round';g.lineWidth=BIO_VISUAL.width/d;
 let start=0,stop=count;if(history&&!overview&&Math.abs(ca)>.12){const margin=(ew/2+6*scale+Math.abs(cam.x))/(Math.abs(ca)*step);start=Math.max(0,Math.floor(center-margin));stop=Math.min(count,Math.ceil(center+margin))}
 let head=null;
 function projectXY(radial,y,i,u,pen=null,target=g){const x=overview?((orbits[i].t+u*orbits[i].d-first)/Math.max(1,end-first)-.5)*w*.76/scale:(i+u-center)*step/scale,z=radial;const px=eye*ew+ew/2+cam.x+scale*(axis.x[0]*x+axis.x[1]*y+axis.x[2]*z),py=h/2+cam.y+scale*(axis.y[0]*x+axis.y[1]*y+axis.y[2]*z);if(pen!==null){if(pen)target.lineTo(px,py);else target.moveTo(px,py);return}return [px,py]}
 function project(p,j,i,u){return projectXY(p[j+3],p[j+1],i,u)}
 if(visible.pulse){
 let old=start;while(old<stop&&cut-orbits[old].t-orbits[old].d>33000)old++;
 const future=Math.min(stop,lo);
 const archiveRanges=overview?[[start,old],[future,stop]]:[[start,old]];
 const batch=Math.max(1,Math.ceil((old-start)/64));
 const archiveStride=2; // Preserve heart curvature regardless of session length.
 if(old===start||!history||cam.a!==0||!gpuArchive(c,g,orbits,points,start,old,archiveStride,batch,cut,paintColor,{width:w,height:h,origin:[eye*ew+ew/2+cam.x,h/2+cam.y],rotation:[ca,sa],tilt:[Math.cos(cam.b+(cam.roll||0)),Math.sin(cam.b+(cam.roll||0))],scale,angularStep,step,center,history,overview,epoch,first,end,eyes,left:eye*ew,right:(eye+1)*ew,lineWidth:BIO_VISUAL.width/d})){const archiveKey=[epoch,eye,eyes,w,h,d,cam.a,cam.b,cam.roll,cam.z,cam.x,cam.y,history,overview,history?step:0,history?center:0,history?0:angularStep,overview?first:0,overview?end:0,start,old,future,stop,batch,archiveStride].join('|');let cached=archivePaths.get(c);if(!cached){cached=new Map();archivePaths.set(c,cached)}let paths=cached.get(eye);if(!paths||paths.key!==archiveKey||paths.orbits.length!==stop-start||paths.orbits.some((o,k)=>{const n=orbits[start+k];return o[0]!==n.t||o[1]!==n.d||o[2]!==n.h||o[3]!==n.u})){const items=[];for(const [from,to] of archiveRanges)for(let b=from;b<to;b+=batch){const end=Math.min(to,b+batch),path=new Path2D();for(let i=b;i<end;i++){const o=orbits[i],p=points(o),m=Math.floor(o.u*192);for(let j=0;j<=m;j+=archiveStride){const a=project(p,j*4,i,j/192);j?path.lineTo(...a):path.moveTo(...a)}if(m%archiveStride)path.lineTo(...project(p,m*4,i,m/192));if(o.u*192>m){const f=o.u*192-m;projectXY(p[m*4+3]+(p[m*4+7]-p[m*4+3])*f,p[m*4+1]+(p[m*4+5]-p[m*4+1])*f,i,o.u,true,path)}}items.push({b,end,path})}paths={key:archiveKey,items,orbits:orbits.slice(start,stop).map(o=>[o.t,o.d,o.h,o.u])};cached.set(eye,paths)}for(const {b,end,path} of paths.items){g.strokeStyle=overview&&b>=future?'rgba(150,100,220,.23)':paintColor((orbits[b].t+orbits[end-1].t+orbits[end-1].d)/2);g.stroke(path)}}
 for(let i=old;i<future;i++){const o=orbits[i],p=points(o),u=Math.min(o.u,Math.max(0,(cut-o.t)/o.d)),m=Math.floor(u*192);
 const last=project(p,m*4,i,m/192);
 const strokeChunk=12; // The approved chronology cools along the contour, not across a whole beat.
 for(let j=0;j<m;j+=strokeChunk){
  const k=Math.min(m,j+strokeChunk),a=project(p,j*4,i,j/192),b=project(p,k*4,i,k/192);
  const ta=o.t+j/192*o.d,tb=o.t+k/192*o.d,glowAlpha=chronologyGlow(cut-(ta+tb)/2);
  g.beginPath();g.moveTo(...a);
  for(let z=j+1;z<k;z++)projectXY(p[z*4+3],p[z*4+1],i,z/192,true);
  g.lineTo(...b);
  if(glowAlpha>=1/510){
   g.strokeStyle='rgba(255,38,39,'+glowAlpha+')';
   g.lineWidth=(BIO_VISUAL.width+Math.min(step*d*.55,2))/d;g.stroke();
  }
  const from=paintColor(ta),to=paintColor(tb);
  if(from===to)g.strokeStyle=from;
  else {
   const grad=g.createLinearGradient(...a,...b);
   grad.addColorStop(0,from);grad.addColorStop(1,to);
   g.strokeStyle=grad;
  }
  g.lineWidth=BIO_VISUAL.width/d;g.stroke();
 }
 const f=u*192-m,k=Math.min(192,m+1),tail=Array.from({length:4},(_,j)=>p[m*4+j]+(p[k*4+j]-p[m*4+j])*f),b=project(tail,0,i,u);g.beginPath();g.moveTo(...last);g.lineTo(...b);g.strokeStyle=paintColor(o.t+u*o.d);g.stroke();if(i===future-1)head={point:b,opacity:chronologyGlow(cut-o.t-u*o.d)/.09};
 }
 if(head?.opacity>0){g.save();g.globalAlpha=head.opacity;g.fillStyle='#fff5ef';g.shadowColor='#ff2627';g.shadowBlur=4;g.beginPath();g.arc(...head.point,Math.max(1,2/d),0,Math.PI*2);g.fill();g.restore()}}
 const highlights=frameHighlights;if(history&&visible.pulse)for(const {from,to,id} of highlights.filter(x=>!String(x.id).startsWith('ЭКГ'))){g.save();g.strokeStyle='#ffdc5a';g.lineWidth=3/d;g.shadowColor='#ffdc5a';g.shadowBlur=8;for(let i=start;i<stop;i++){const o=orbits[i];if(o.t>to||o.t+o.d<from)continue;const p=points(o),m=Math.floor(Math.min(o.u,Math.max(0,(drawCut-o.t)/o.d))*192);g.beginPath();for(let j=0;j<=m;j++){const a=project(p,j*4,i,j/192);j?g.lineTo(...a):g.moveTo(...a)}g.stroke()}g.restore()}
 if(visible.ecg){const packets=framePackets;if(packets.length){const ecgStride=overview?archiveEcgStride(stop-start,cam.z):Math.max(1,Math.ceil((stop-start)*130/3000));let oldECGBoundary=start;while(oldECGBoundary<stop&&drawCut-orbits[oldECGBoundary].t>15000)oldECGBoundary++;g.strokeStyle='#56e6d4';g.lineWidth=1.3/d;g.lineJoin=overview?'round':'miter';const gpuEcg=!!gpuEnabled()&&!overview&&history&&cam.a===0;const gpuEntries=[];let ecgInk=null,ecgOpen=false;for(let i=start;i<stop;i++){const o=orbits[i],u=Math.min(o.u,Math.max(0,(drawCut-o.t)/o.d)),n=Math.max(2,Math.ceil(o.d*.13)),A=heart(0),r=72/o.h;const key=i+':'+Math.floor(u*n)+':'+(i<oldECGBoundary?ecgStride:1);const archiveKey=u===1?ecgArchiveKey(o,Math.floor(u*n),i<oldECGBoundary?ecgStride:1,packets):null;let geometry=ecgFrameGeometry.get(key)||(archiveKey?ecgArchiveGeometry.get(archiveKey):null);if(!geometry){geometry=[];for(const [j,signal] of ecgExtrema(Math.floor(u*n),i<oldECGBoundary?ecgStride:1,j=>readVoltage(o.t+j/n*o.d))){const v=j/n;if(signal===null){geometry.push(null);continue}const {q,dx,dy,l}=ecgTemplate(n,j);const x=(Math.abs(q[0]-A[0])*r*1.16+Math.abs(dy/l)*signal*.00048),y=(q[1]-A[1])*r*1.16+A[1]+.78-dx/l*signal*.00048;geometry.push([v,x,y])}if(archiveKey){if(ecgArchiveGeometry.size>=8192)ecgArchiveGeometry.delete(ecgArchiveGeometry.keys().next().value);ecgArchiveGeometry.set(archiveKey,geometry)}}ecgFrameGeometry.set(key,geometry);if(gpuEcg&&i<oldECGBoundary&&u===1&&(!overview||o.t<=cut)&&(!history||!highlights.some(x=>String(x.id).startsWith('ЭКГ')&&x.from<=o.t+o.d&&x.to>=o.t))){gpuEntries.push({index:i,geometry});continue}for(const side of [-1,1]){const ink=history&&highlights.some(x=>String(x.id).startsWith('ЭКГ')&&x.from<=o.t+o.d&&x.to>=o.t)?'#ffdc5a':overview&&o.t>cut?'rgba(86,230,212,.22)':'#56e6d4';if(!ecgOpen||ink!==ecgInk){if(ecgOpen)g.stroke();g.strokeStyle=ink;g.beginPath();ecgInk=ink;ecgOpen=true}let pen=false;for(const point of geometry){if(!point){pen=false;continue}const [v,x,y]=point;projectXY(side*x,y,i,v,pen);pen=true}}}if(ecgOpen)g.stroke();if(gpuEcg){const origin=[ew/2+cam.x,h/2+cam.y],rotation=[ca,sa];const views=eyes===2?[{origin,rotation,left:0,right:ew},{origin:[origin[0]+ew,origin[1]],rotation:[ca*Math.cos(.13)-sa*Math.sin(.13),sa*Math.cos(.13)+ca*Math.sin(.13)],left:ew,right:w}]:null;const state=ecgGpuLayers.get(c);const ok=eye===0?drawEcgGpu(c,gpuEntries,{width:w,height:h,origin,rotation,tilt:[Math.cos(cam.b+(cam.roll||0)),Math.sin(cam.b+(cam.roll||0))],scale,angularStep,center:overview ? .5 : center,step:overview?w*.76:step,history,lineWidth:1.3/d,views},overview?(i,u)=>(orbits[i].t+u*orbits[i].d-first)/Math.max(1,end-first):undefined,overview?first+':'+end:''):!!state?.ready;if(!ok){g.strokeStyle='#56e6d4';g.beginPath();for(const {index,geometry} of gpuEntries)for(const side of [-1,1]){let pen=false;for(const point of geometry){if(!point){pen=false;continue}const [v,x,y]=point;projectXY(side*x,y,index,v,pen);pen=true}}g.stroke()}}else hideEcgGpu(c);}else hideEcgGpu(c);}
 g.restore();
 }

 return true;
 }

 function updateReadouts(cut){const o=orbits.find(x=>x.t<=cut&&x.t+x.d>cut)||orbits.filter(x=>x.t<=cut).at(-1);const packets=visible.ecg?currentPackets():[];let v=null;if(packets.length){let l=0,h=packets.length;while(l<h){const m=(l+h)>>1;if(packets[m].end<cut)l=m+1;else h=m}const p=packets[l]||packets.at(-1);const j=Math.min(p.samples.length-1,Math.floor((cut-p.end)*.13+p.samples.length-1));if(j>=0&&cut-p.end<1000)v=p.samples[j]}for(const {bpm,trace} of readouts){bpm.hidden=!visible.pulse;bpm.textContent=o?Math.round(o.h)+' уд/мин':'—';trace.hidden=!visible.ecg;trace.style.display=visible.ecg?'block':'none';trace.textContent=Number.isFinite(v)?(v>0?'+':'')+Math.round(v)+' мкВ':'— мкВ'}}
 for(const [fixed,c] of [[0,bio],[1,hist],[0,historyBio],[1,timelineCanvas],[null,expandedCanvas]]){const cameraIndex=()=>fixed??(expanded==='timeline'?1:0);c.style.touchAction='none';
 const points=new Map();let distance=0,mid=null;
 const span=()=>{const [a,b]=points.values();return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0};
 const midpoint=()=>{const [a,b]=points.values();return a&&b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2}:null};
 c.onpointerdown=e=>{if(c===expandedCanvas&&expanded==='squish')return;e.preventDefault();points.set(e.pointerId,{x:e.clientX,y:e.clientY});c.setPointerCapture(e.pointerId);distance=span();mid=midpoint()};
 c.onpointermove=e=>{if(c===expandedCanvas&&expanded==='squish')return;const i=cameraIndex();const p=points.get(e.pointerId);if(!p)return;e.preventDefault();paintCosts.delete(c);canvasPaint.delete(c);points.set(e.pointerId,{x:e.clientX,y:e.clientY});if(points.size>=2){const next=span(),m=midpoint(),cam=cams[i];if(mid&&m){cam.x+=m.x-mid.x;cam.y+=m.y-mid.y}if(distance>0&&next>0){const old=cam.z;cam.z=Math.max(.2,Math.min(8,old*next/distance));const rect=c.getBoundingClientRect(),ratio=cam.z/old;if(m){const x=m.x-rect.left-rect.width/2,y=m.y-rect.top-rect.height/2;cam.x=x+(cam.x-x)*ratio;cam.y=y+(cam.y-y)*ratio}}distance=next;mid=m;return}cams[i].a+=(e.clientX-p.x)*.012;cams[i].b+=(e.clientY-p.y)*.012;if(i===0){rotating=false;spin.setAttribute("aria-pressed","false");styleControls()}else{historySpin=false;hs.setAttribute("aria-pressed","false");styleControls()}};
 c.onpointerup=c.onpointercancel=c.onlostpointercapture=e=>{points.delete(e.pointerId);distance=span();mid=midpoint()};
 c.addEventListener('wheel',e=>{if(c===expandedCanvas&&expanded==='squish')return;const i=cameraIndex();e.preventDefault();cams[i].z=Math.max(.2,Math.min(8,cams[i].z*Math.exp(-e.deltaY*.002)))},{passive:false});
 }
 let lastPaint=0,lastDetails=-Infinity;function frame(now){if(!panel.isConnected){if(expandedDialog.open)expandedDialog.close();stopReplayAudio();audioEnabled=false;audioToggle.textContent='▶ Воспроизвести звук';raf=0;return}const visibleRect=panel.getBoundingClientRect(),visibleStyle=getComputedStyle(panel);const historyRect=historyPanel.getBoundingClientRect();const historyOnscreen=historyRect.width>0&&historyRect.height>0&&historyRect.bottom>0&&historyRect.top<innerHeight; if(document.hidden||(!historyOnscreen&&!sessionsPanel.open&&!expandedDialog.open&&(!visibleRect.width||!visibleRect.height||visibleStyle.display==='none'||visibleStyle.visibility==='hidden'||Number(visibleStyle.opacity)<=.01||visibleRect.bottom<=0||visibleRect.top>=innerHeight||visibleRect.right<=0||visibleRect.left>=innerWidth))){perf.last=0;previousFrame=0;raf=requestAnimationFrame(frame);return}perfTick(now);if(now-lastPaint<15){raf=requestAnimationFrame(frame);return}lastPaint=now;if(now-lastUpdate>500){update();lastUpdate=now}if(liveSession)end=Math.min(demoLiveSince===null?Date.now():presetDemo.start+Date.now()-demoLiveSince,liveUntil);const dt=previousFrame?Math.min(50,Math.max(0,now-previousFrame)):16;previousFrame=now;if(rotating)cams[0].a+=.00048*dt;if(historySpin)cams[1].roll+=.00048*dt; const cut=playbackTime(first,end,playAt,paused?0:now-playWall);if(!paused&&playAt!==null&&cut>=end){if(liveSession)playAt=null;else{playAt=end;paused=true}}const jobs=expandedDialog.open
 ? (expanded==='squish'?[]:[[expandedCanvas,cams[expanded==='timeline'?1:0],expanded==='timeline']])
 : [[bio,cams[0],false],[hist,cams[1],true],...(sessionsPanel.open?[[historyBio,cams[0],false],[timelineCanvas,cams[1],true]]:[])].filter(([canvas])=>canvasOnscreen(canvas));
 const turn=jobs.length?paintTurn++%jobs.length:0,paintStart=performance.now();
 for(let index=0;index<jobs.length;index++){
 const [canvas,cam,history]=jobs[(index+turn)%jobs.length];
 if(index&&performance.now()-paintStart>=12){perfCount(canvas,'budgetSkipped');break}
 scheduledDraw(canvas,cam,history,cut,now);
 }
 if(now-lastDetails>=100){lastDetails=now;const sec=Math.max(0,Math.floor((end-first)/1000));for(const label of [historyPanel,bioTime,sessionTime].map(x=>x.querySelector('[data-duration]')))label.textContent=String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0');
syncPlaybackButtons();const elapsed=Math.max(0,Math.floor((cut-first)/1000));const startLabel=sessionTime.querySelector('span');if(startLabel)startLabel.textContent=String(Math.floor(elapsed/60)).padStart(2,'0')+':'+String(elapsed%60).padStart(2,'0');cursor=end>first?Math.round(1000*(cut-first)/(end-first)):1000;for(const range of sliders)range.value=String(cursor);if(expanded)expandedRange.value=String(cursor);showObservations();lightCheckpoints(cut);updateReadouts(cut);renderReplay(cut);
 const currentDemo=demo?orbits.findLast(o=>o.t<=cut):null;const top=document.querySelector('[data-pulse-top]');if(top){const value=top.querySelector('[data-demo-bpm]');if(value){value.hidden=!demo;value.textContent=demo?Math.round(currentDemo?.h||72)+' уд/мин · Демо':'';}const real=top.querySelector('[data-real-bpm]');if(real)real.hidden=demo;}
 const s=rows.findLast(s=>Date.parse(s.observedAt)<=cut);historyPanel.querySelector('[data-context]').textContent=demo?('Демо · '+Math.round((cut-first)/1000)+' с · '+Math.round(currentDemo?.h||72)+' уд/мин'):s?Math.round((cut-first)/1000)+' с · '+s.value+' уд/мин · '+(s.patternId||'Сквиш не зафиксирован'):'Нет измерений в сессии';
 }raf=requestAnimationFrame(frame)}
 return {panel,historyPanel,sessionsPanel,demoButton,benchmarkSetup:perfEnabled?((target)=>{rotating=true;historySpin=true;spin.setAttribute('aria-pressed','true');hs.setAttribute('aria-pressed','true');styleControls();Object.assign(cams[0],{a:0,b:0,z:1.8,x:0,y:0});Object.assign(cams[1],{a:0,b:.12,roll:0,z:.74,x:0,y:0});const c=target==='history'?hist:bio;for(const canvas of [bio,hist,historyBio,timelineCanvas,expandedCanvas]){canvasPaint.delete(canvas);paintCosts.delete(canvas)}c.scrollIntoView({block:'center',behavior:'instant'});perfReset(performance.now());return c}):undefined,openMoment(ref){if(recordingDemo)return false;if(ref?.type==='bio_demo'){const rec=demoOptions().find(x=>x.id===ref.id);if(!rec)return false;stopReplayAudio();audioEnabled=false;audioToggle.textContent='▶ Воспроизвести звук';demoLiveSince=null;demoButton.setAttribute('aria-pressed','false');styleControls();selectedDemo=rec;demo=true;demoStart=rec.start;orbits=[];update();seekMoment(first+(Number(ref.offsetMs)||0));sessionsPanel.open=true;panel.querySelector('[data-demo-label]').hidden=false;return true}if(ref?.type!=='physio_connection')return false;const found=(C.getData().physio?.samples||[]).some(s=>s.metric==='heart_rate'&&s.sourceType==='ble_heart_rate'&&s.quality==='ok'&&(s.payload?.connectionId||s.sessionId)===ref.id);if(!found)return false;panel.querySelector('[data-demo-label]').hidden=true;stopReplayAudio();audioEnabled=false;audioToggle.textContent='▶ Воспроизвести звук';demoLiveSince=null;demoButton.setAttribute('aria-pressed','false');styleControls();demo=false;selectedDemo=null;chosen=ref.id;select.dataset.manual='1';select.dataset.ids='';selectedObservation=null;observationKey='';update();const at=Date.parse(ref.observedAt);playAt=Math.max(first,Math.min(end,Number.isFinite(at)?at:first+(Number(ref.offsetMs)||0)));paused=true;playWall=performance.now();syncPlaybackButtons();sessionsPanel.open=true;renderReplay(playAt);return true},start(){if(!raf){lastUpdate=-Infinity;previousFrame=0;raf=requestAnimationFrame(frame)}}};
}
