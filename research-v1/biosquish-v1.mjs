export function playbackTime(first,end,anchor,elapsed){return anchor===null?end:Math.min(end,Math.max(first,anchor+Math.max(0,elapsed)))}
export const BIO_VISUAL=Object.freeze({anchor:.5,gap:2.5,cool:3.3,floor:.58,gradient:.78,curve:1.25,glow:1,width:2,bioZoom:1.8,historyZoom:.74,cold:[170,80,255],hot:[255,38,39],segments:192,stereo:false});
const segments=[[[100,65],[68,10],[18,34],[18,79]],[[18,79],[18,119],[65,157],[91,177]],[[91,177],[100,184],[109,177]],[[109,177],[135,157],[182,119],[182,79]],[[182,79],[182,34],[132,10],[100,65]]];
const lut=[[0,0,0]];let length=0;
for(const s of segments)for(let j=1;j<=400;j++){const t=j/400,a=1-t,p=[0,1].map(k=>s.length===3?a*a*s[0][k]+2*a*t*s[1][k]+t*t*s[2][k]:a*a*a*s[0][k]+3*a*a*t*s[1][k]+3*a*t*t*s[2][k]+t*t*t*s[3][k]),x=(p[0]-100)/55,y=(65-p[1])/55,q=lut.at(-1);length+=Math.hypot(x-q[0],y-q[1]);lut.push([x,y,length])}
const shape=[];let k=1;for(let j=0;j<=4096;j++){const d=j/4096*length;while(k<lut.length-1&&lut[k][2]<d)k++;const a=lut[k-1],b=lut[k],f=(d-a[2])/(b[2]-a[2]||1);shape.push([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f])}
export function heart(u){const q=((u+.5)%1+1)%1*4096,i=Math.floor(q),f=q-i,a=shape[i],b=shape[i+1];return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]}
export function smoothMax(a,b,k){const h=Math.max(k-Math.abs(a-b),0)/k;return Math.max(a,b)+h*h*k*.25}
export function buildOrbits(samples,end){
 const rows=samples.filter(s=>s.metric==='heart_rate'&&s.sourceType==='ble_heart_rate'&&s.quality==='ok'&&Number.isFinite(+s.value)&&+s.value>0&&Number.isFinite(Date.parse(s.observedAt))).sort((a,b)=>Date.parse(a.observedAt)-Date.parse(b.observedAt));
 const out=[];let t=rows.length?Date.parse(rows[0].observedAt):0,i=0;
 while(i<rows.length&&t<end&&out.length<1000000){
 while(i+1<rows.length&&Date.parse(rows[i+1].observedAt)<=t)i++;
 const s=rows[i],at=Date.parse(s.observedAt);
 if(t>=at+15000){if(++i>=rows.length)break;t=Date.parse(rows[i].observedAt);continue}
 const d=60000/+s.value,stop=Math.min(end,at+15000);
 out.push({t,d,h:+s.value,u:Math.min(1,(stop-t)/d),sample:s});t+=d;
 }
 return out;
}
export function createBioPanel(C,{getECG=()=>[]}={}){
 const panel=document.createElement('article');panel.className='st-card';
 panel.style.cssText='padding:12px;border-radius:18px';
 const historyPanel=document.createElement('article');historyPanel.className='st-card';historyPanel.style.cssText=panel.style.cssText;
 const sessionsPanel=document.createElement('details');sessionsPanel.className='st-card';sessionsPanel.innerHTML='<summary>История сессий</summary><select aria-label="Сессия"></select>';
 panel.innerHTML='<div style="display:flex;align-items:center;justify-content:space-between;gap:6px"><b>Биосквиш</b><div data-bio-controls style="display:flex;gap:6px;align-items:center"><button type="button" title="Автовращение" aria-label="Автовращение" aria-pressed="true">↻</button><button type="button" title="Стереопара" aria-label="Стереопара" aria-pressed="false">◉◉</button><button type="button" aria-pressed="false">Демо</button></div></div><canvas style="width:100%;height:260px;touch-action:none;display:block;max-width:100%"></canvas><div style="text-align:center;color:#999;font-size:12px">Визуализация сердечного ритма</div><small data-demo-label hidden style="color:#c9aaff">Демо · синтетический пульс и ЭКГ, не сохраняются</small>';
 historyPanel.innerHTML='<div style="display:flex;align-items:center;justify-content:space-between"><b>Хронология</b><button type="button" data-history-spin aria-label="Автовращение хронологии" aria-pressed="false" style="border:0;background:transparent;color:#999;font-size:20px">↻</button></div><canvas style="width:100%;height:clamp(180px,32vh,260px);touch-action:none;display:block;max-width:100%"></canvas><input aria-label="Момент сессии" type="range" min="0" max="1000" value="1000" style="width:100%"><div style="display:flex;justify-content:space-between;color:#999;font-size:12px"><span>00:00</span><span data-duration>00:00</span></div><p class="st-muted" data-context></p>';

 const bio=panel.querySelector('canvas'),hist=historyPanel.querySelector('canvas'),[spin,stereo,demoButton]=panel.querySelectorAll('button'),select=sessionsPanel.querySelector('select'),slider=historyPanel.querySelector('input');
 const density=[4,3];
 function addDensity(card,index){const wrap=document.createElement('div');wrap.style.cssText='padding:6px 0 10px;color:#aaa;font-size:12px';wrap.innerHTML='<input type="range" min="0" max="100" step="1" value="'+density[index]+'" aria-label="Расстояние между '+(index?'витками':'орбитами')+'" style="width:100%;accent-color:#999"><div style="display:flex;justify-content:space-between"><span>Сжать</span><span>Растянуть</span></div>';card.querySelector('canvas').after(wrap);wrap.querySelector('input').oninput=e=>{density[index]=+e.target.value}}
 addDensity(panel,0);addDensity(historyPanel,1);
 const visible={pulse:true,ecg:true},layerButtons=[],readouts=[];let selectedObservation=null;
 for(const card of [panel,historyPanel]){const row=document.createElement('div');row.style.cssText='display:flex;justify-content:flex-start;align-items:center;flex-wrap:wrap;gap:6px;padding:6px 0;clear:both';for(const [key,label] of [['pulse','Пульс'],['ecg','ЭКГ']]){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>{visible[key]=!visible[key];styleLayers()};layerButtons.push([b,key]);row.append(b)}const read=document.createElement('div');read.style.cssText='margin-left:auto;display:flex;align-items:center;justify-content:flex-end;gap:6px;flex:1 1 auto;min-width:max-content';const bpm=document.createElement('span');bpm.style.cssText='color:#ff646a;font-size:11px;white-space:nowrap;font-variant-numeric:tabular-nums;flex:0 0 10ch;text-align:right';const trace=document.createElement('span');trace.style.cssText='color:#56e6d4;font-size:11px;white-space:nowrap;font-variant-numeric:tabular-nums;flex:0 0 10ch;text-align:right';trace.setAttribute('aria-label','Текущий электрический потенциал');read.append(bpm,trace);row.append(read);readouts.push({bpm,trace});card.querySelector('canvas').after(row)}
 function styleLayers(){for(const [b,key] of layerButtons){b.setAttribute('aria-pressed',String(visible[key]));b.style.cssText='font:inherit;font-size:11px;padding:5px 12px;border-radius:20px;border:1px solid '+(visible[key]?'#a58ad0':'#45414e')+';background:'+(visible[key]?'#332647':'transparent')+';color:'+(visible[key]?(key==='ecg'?'#56e6d4':'#ff646a'):'#999')}}
 styleLayers();
 const observations=document.createElement('div');observations.style.cssText='display:grid;gap:6px;padding-top:8px';historyPanel.append(observations);
 let observationKey='';
 function showObservations(){const data=demo?orbits.filter(o=>o.t<=end).map(o=>({t:o.t,v:o.h})):rows.map(s=>({t:Date.parse(s.observedAt),v:+s.value})).filter(s=>Number.isFinite(s.t)&&Number.isFinite(s.v)&&s.v>0);if(!data.length){observations.replaceChildren();observationKey='';return}let high=data[0],low=data[0];for(const x of data){if(x.v>high.v)high=x;if(x.v<low.v)low=x}const found=[['Максимальный пульс',high],['Минимальный пульс',low]];let prev=0;for(let i=1;i<data.length;i++){while(prev<i&&data[i].t-data[prev].t>30000)prev++;const a=data[prev],b=data[i];if(b.t-a.t>=10000&&Math.abs(b.v-a.v)>=20){found.push([b.v>a.v?'Учащение пульса':'Замедление пульса',b,a]);prev=i}}const items=found.slice(0,2).concat(found.slice(2).slice(-8)),key=JSON.stringify(items);if(key===observationKey)return;observationKey=key;const title=document.createElement('b');title.textContent='Наблюдения'+(demo?' · Демо':'');observations.replaceChildren(title);for(const [label,b,a] of items){const btn=document.createElement('button');btn.type='button';btn.style.cssText='text-align:left;border:1px solid #45414e;border-radius:12px;background:transparent;color:inherit;padding:8px;font:inherit;font-size:12px';const fmt=t=>{const n=Math.max(0,Math.floor((t-first)/1000));return Math.floor(n/60)+':'+String(n%60).padStart(2,'0')};btn.textContent=(a?fmt(a.t)+'–':'')+fmt(b.t)+' · '+label+' · '+(a?Math.round(a.v)+' → ':'')+Math.round(b.v)+' уд/мин';const id=label+':'+b.t+':'+(a?.t||'');const active=selectedObservation?.id===id;btn.setAttribute('aria-pressed',String(active));if(active)btn.style.borderColor='#ffc477';btn.onclick=()=>{selectedObservation=active?null:{id,from:a?.t??b.t,to:b.t};observationKey='';playAt=null;showObservations()};observations.append(btn)}}
 function demoVoltage(u,o){const g=(c,w)=>Math.exp(-.5*((u-c)/w)**2);return 1000*(.105*g(.15,.035)-.14*g(.35,.012)+1.04*g(.39,.013)-.29*g(.43,.014)+.265*g(.73,.075))*(1+.04*Math.sin((o.t-first)/2100))}
 function voltage(t,o,u,packets){if(demo)return demoVoltage(u,o);let l=0,h=packets.length;while(l<h){const m=(l+h)>>1;if(packets[m].end<t)l=m+1;else h=m}const p=packets[l];if(!p)return null;const j=(t-p.end)*.13+p.samples.length-1;if(j<0||j>p.samples.length-1)return null;const k=Math.floor(j),f=j-k;return p.samples[k]*(1-f)+(p.samples[Math.min(k+1,p.samples.length-1)])*f}

 const bioTime=document.createElement('div');bioTime.innerHTML='<input aria-label="Момент сессии" type="range" min="0" max="1000" value="1000" style="width:100%"><div style="display:flex;justify-content:space-between;color:#999;font-size:12px"><span>00:00</span><span data-duration>00:00</span></div>';panel.querySelector('canvas').nextElementSibling.nextElementSibling.after(bioTime);
 const sessionTime=bioTime.cloneNode(true);sessionsPanel.append(sessionTime);
 const sliders=[slider,bioTime.querySelector('input'),sessionTime.querySelector('input')];



 let historySpin=false;const hs=historyPanel.querySelector('[data-history-spin]');hs.onclick=()=>{historySpin=!historySpin;hs.setAttribute('aria-pressed',String(historySpin));styleControls()};
 let demo=false,demoStart=0;
 const controls=panel.querySelector("[data-bio-controls]");demoButton.remove();
 function styleControls(){for(const b of [spin,stereo,hs,demoButton]){const on=b.getAttribute("aria-pressed")==="true";b.style.cssText="font:inherit;font-size:11px;line-height:1.2;padding:5px 9px;min-height:28px;width:auto;flex:0 0 auto;border-radius:20px;border:1px solid "+(on?"#a58ad0":"#45414e")+";background:"+(on?"#332647":"transparent")+";color:"+(on?"#e3d2ff":"#aaa")+";box-shadow:none";if(b===spin||b===hs)b.style.cssText+=";width:30px;height:30px;padding:0;font-size:18px;display:grid;place-items:center"}}
 styleControls();
 demoButton.onclick=()=>{demo=!demo;selectedObservation=null;observationKey='';demoStart=Date.now();cursor=1000;playAt=null;slider.value="1000";demoButton.setAttribute("aria-pressed",String(demo));panel.querySelector("[data-demo-label]").hidden=!demo;select.disabled=demo;update();styleControls()};
 let rotating=true,pair=false,chosen='',cursor=1000,raf=0,rows=[],orbits=[],first=0,end=0,lastUpdate=-Infinity,liveSession=false,liveUntil=0,previousFrame=0,playAt=null,playWall=0;
 const cams=[{a:0,b:0,z:1.8,x:0,y:0},{a:0,b:.12,z:.74,x:0,y:0}];
 spin.onclick=()=>{rotating=!rotating;spin.setAttribute('aria-pressed',String(rotating));styleControls()};
 stereo.onclick=()=>{pair=!pair;stereo.setAttribute('aria-pressed',String(pair));styleControls()};
 select.onchange=()=>{chosen=select.value;selectedObservation=null;observationKey='';playAt=null;cursor=1000;slider.value='1000';lastUpdate=-Infinity};for(const range of sliders)range.oninput=()=>{cursor=+range.value;for(const other of sliders)other.value=String(cursor);playAt=cursor===1000?null:first+(end-first)*cursor/1000;playWall=performance.now()};
 function update(){
 if(demo){if(first!==demoStart||!orbits.length){first=demoStart;rows=[];orbits=[];}liveSession=true;liveUntil=Date.now()+2000;let t=orbits.length?orbits.at(-1).t+orbits.at(-1).d:first;while(t<liveUntil){const h=72+12*Math.sin((t-first)/14000)+5*Math.sin((t-first)/3900),d=60000/h;orbits.push({t,d,h,u:1});t+=d}return}
 const all=(C.getData().physio?.samples||[]).filter(s=>s.sessionId&&s.metric==='heart_rate'&&s.sourceType==='ble_heart_rate'&&s.quality==='ok');
 const ids=[...new Set(all.map(s=>s.sessionId))];const active=C.getActiveSession()?.id;
 if(!ids.includes(chosen))chosen=ids.includes(active)?active:ids.at(-1)||'';
 if(select.dataset.ids!==JSON.stringify(ids)){select.replaceChildren(...ids.map((id,i)=>new Option('Сессия '+(i+1),id)));select.dataset.ids=JSON.stringify(ids)}
 select.value=chosen;rows=all.filter(s=>s.sessionId===chosen).sort((a,b)=>Date.parse(a.observedAt)-Date.parse(b.observedAt));
 first=Date.parse(rows[0]?.observedAt)||0;end=rows.length?(active===chosen?Math.min(Date.now(),Date.parse(rows.at(-1).observedAt)+15000):Date.parse(rows.at(-1).observedAt)):0;
 liveSession=!!rows.length&&active===chosen;liveUntil=liveSession?Date.parse(rows.at(-1).observedAt)+15000:end;
 orbits=buildOrbits(rows,liveUntil);
 }
 const cache=new Map();let cacheFirst=-1;
 function points(o){if(cacheFirst!==first){cache.clear();cacheFirst=first}const key=o.t+':'+o.h;let p=cache.get(key);if(p)return p;const A=heart(0),r=72/o.h;p=new Float32Array(193*4);for(let j=0;j<=192;j++){const u=j/192,q=heart(u),x=(q[0]-A[0])*r,y=(q[1]-A[1])*r+A[1]+.78,a=(o.t+u*o.d-first)*Math.PI/180000;p.set([x*Math.cos(a),y,x*Math.sin(a),x],j*4)}cache.set(key,p);return p}
 function color(t,cut){const v=BIO_VISUAL,q=Math.exp(-Math.max(0,cut-t)/3300),s=Math.pow(Math.max(0,Math.min(1,(t-first)/Math.max(1,cut-first))),v.curve)*v.gradient,f=s+(1-s)*q**.65,h=q**3.5;return 'rgb('+v.cold.map((x,i)=>Math.round((x*v.floor*(1-f)+v.hot[i]*f)*(1-h)+[255,245,235][i]*h)).join(',')+')'}
 function draw(c,cam,history,cut){
 const w=c.clientWidth,h=c.clientHeight;if(!w||!h)return;
 const d=Math.min(devicePixelRatio||1,2);if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){c.width=Math.round(w*d);c.height=Math.round(h*d)}
 const g=c.getContext('2d');g.setTransform(d,0,0,d,0,0);g.fillStyle='#090710';g.fillRect(0,0,w,h);if(!orbits.length){g.fillStyle='#999';g.font='13px system-ui';g.textAlign='center';g.fillText('Ожидаем измерения пульса',w/2,h/2);return}
 const eyes=pair&&!history?2:1;let lo=0,hi=orbits.length;while(lo<hi){const m=(lo+hi)>>1;if(orbits[m].t<cut)lo=m+1;else hi=m}const count=lo;if(!count)return;
 const last=orbits[count-1],progress=count-1+Math.min(last.u,Math.max(0,(cut-last.t)/last.d)),natural=Math.max(2.5,15*cam.z/1.75)*(.8+density[1]*.065),minStep=2.5+density[1]*.055,free=natural/Math.sqrt(1+(progress*natural/(w*.76))**2),step=smoothMax(free,minStep,.65),travel=smoothMax(0,progress*step-w*.76,w*.06),center=progress/2+travel/(2*step);
 const angularStart=.5+density[0]*.3,angularFloor=.1+density[0]*.035,angularStep=smoothMax(angularStart/Math.sqrt(1+(progress*angularStart/180)**2),angularFloor,.1)*Math.PI/180;
 for(let eye=0;eye<eyes;eye++){const ew=w/eyes,a=cam.a+(eyes===2?(eye-.5)*.13:0),ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(cam.b),sb=Math.sin(cam.b),scale=cam.z*(history?Math.min(ew*.13,h*.22):Math.min(ew,h)*.17);
 g.save();g.beginPath();g.rect(eye*ew,0,ew,h);g.clip();g.lineJoin='round';g.lineCap='round';g.lineWidth=BIO_VISUAL.width/d;
 let start=0,stop=count;if(history&&Math.abs(ca)>.12){const margin=(ew/2+6*scale+Math.abs(cam.x))/(Math.abs(ca)*step);start=Math.max(0,Math.floor(center-margin));stop=Math.min(count,Math.ceil(center+margin))}
 let head=null;
 function project(p,j,i,u){const theta=(i+u)*angularStep,x=history?(i+u-center)*step/scale:p[j+3]*Math.cos(theta),y=p[j+1],z=history?p[j+3]:p[j+3]*Math.sin(theta);return [eye*ew+ew/2+cam.x+scale*(x*ca+z*sa),h/2+cam.y-scale*(y*cb-(z*ca-x*sa)*sb)]}
 if(visible.pulse){
 let old=start;while(old<stop&&cut-orbits[old].t-orbits[old].d>33000)old++;
 const batch=Math.max(1,Math.ceil((old-start)/256));
 for(let b=start;b<old;b+=batch){const end=Math.min(old,b+batch);g.beginPath();for(let i=b;i<end;i++){const o=orbits[i],p=points(o),m=Math.floor(o.u*192);for(let j=0;j<=m;j++){const a=project(p,j*4,i,j/192);j?g.lineTo(...a):g.moveTo(...a)}}g.strokeStyle=color((orbits[b].t+orbits[end-1].t+orbits[end-1].d)/2,cut);g.stroke()}
 for(let i=old;i<stop;i++){const o=orbits[i],p=points(o),u=Math.min(o.u,Math.max(0,(cut-o.t)/o.d)),m=Math.floor(u*192);
 for(let j=0;j<m;j+=12){const k=Math.min(m,j+12),a=project(p,j*4,i,j/192),b=project(p,k*4,i,k/192),ta=o.t+j/192*o.d,tb=o.t+k/192*o.d,q=Math.exp(-Math.max(0,cut-(ta+tb)/2)/3300);g.beginPath();g.moveTo(...a);for(let z=j+1;z<=k;z++)g.lineTo(...project(p,z*4,i,z/192));g.strokeStyle='rgba(255,38,39,'+(.09*q*q)+')';g.lineWidth=(BIO_VISUAL.width+Math.min(history?step*d*.55:2,2))/d;g.stroke();const grad=g.createLinearGradient(...a,...b);grad.addColorStop(0,color(ta,cut));grad.addColorStop(1,color(tb,cut));g.strokeStyle=grad;g.lineWidth=BIO_VISUAL.width/d;g.stroke()}
 const f=u*192-m,k=Math.min(192,m+1),tail=Array.from({length:4},(_,j)=>p[m*4+j]+(p[k*4+j]-p[m*4+j])*f),a=project(p,m*4,i,m/192),b=project(tail,0,i,u);g.beginPath();g.moveTo(...a);g.lineTo(...b);g.strokeStyle=color(o.t+u*o.d,cut);g.stroke();if(i===count-1)head=b;
 }
 if(head){g.fillStyle='#fff5ef';g.shadowColor='#ff2627';g.shadowBlur=4;g.beginPath();g.arc(...head,Math.max(1,2/d),0,Math.PI*2);g.fill();g.shadowBlur=0}}
 if(history&&selectedObservation){const {from,to}=selectedObservation;g.save();g.strokeStyle='#ffc477';g.lineWidth=3/d;g.shadowColor='#ffc477';g.shadowBlur=8;for(let i=start;i<stop;i++){const o=orbits[i];if(o.t>to||o.t+o.d<from)continue;const p=points(o),m=Math.floor(Math.min(o.u,Math.max(0,(cut-o.t)/o.d))*192);g.beginPath();for(let j=0;j<=m;j++){const a=project(p,j*4,i,j/192);j?g.lineTo(...a):g.moveTo(...a)}g.stroke()}g.restore()}
 if(visible.ecg){const packets=demo?[]:getECG().filter(p=>p.sessionId===chosen);g.strokeStyle='#56e6d4';g.lineWidth=1.3/d;g.lineJoin='miter';for(let i=start;i<stop;i++){const o=orbits[i],u=Math.min(o.u,Math.max(0,(cut-o.t)/o.d)),n=Math.max(2,Math.ceil(o.d*.13)),A=heart(0),r=72/o.h;for(const side of [-1,1]){g.beginPath();let pen=false;for(let j=0;j<=Math.floor(u*n);j++){const v=j/n,signal=voltage(o.t+v*o.d,o,v,packets);if(signal===null){pen=false;continue}const q=heart(v*.5-.5),a=heart(Math.max(0,v-.001)*.5-.5),b=heart(Math.min(1,v+.001)*.5-.5),dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;const x=side*(Math.abs(q[0]-A[0])*r*1.16+Math.abs(dy/l)*signal*.00048),y=(q[1]-A[1])*r*1.16+A[1]+.78-dx/l*signal*.00048;const p=project([0,y,0,x],0,i,v);pen?g.lineTo(...p):g.moveTo(...p);pen=true}g.stroke()}}}
 g.restore();
 }
 }

 function updateReadouts(cut){const o=orbits.find(x=>x.t<=cut&&x.t+x.d>cut)||orbits.filter(x=>x.t<=cut).at(-1);const packets=demo?[]:getECG().filter(p=>p.sessionId===chosen);let v=null;if(demo&&o)v=demoVoltage(Math.max(0,Math.min(1,(cut-o.t)/o.d)),o);else if(!demo&&packets.length){let l=0,h=packets.length;while(l<h){const m=(l+h)>>1;if(packets[m].end<cut)l=m+1;else h=m}const p=packets[l]||packets.at(-1);const j=Math.min(p.samples.length-1,Math.floor((cut-p.end)*.13+p.samples.length-1));if(j>=0&&cut-p.end<1000)v=p.samples[j]}for(const {bpm,trace} of readouts){bpm.hidden=!visible.pulse;bpm.textContent=o?Math.round(o.h)+' уд/мин':'—';trace.hidden=!visible.ecg;trace.style.display=visible.ecg?'block':'none';trace.textContent=Number.isFinite(v)?(v>0?'+':'')+Math.round(v)+' мкВ':'— мкВ'}}
 for(const [i,c] of [bio,hist].entries()){
 const points=new Map();let distance=0,mid=null;
 const span=()=>{const [a,b]=points.values();return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0};
 const midpoint=()=>{const [a,b]=points.values();return a&&b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2}:null};
 c.onpointerdown=e=>{points.set(e.pointerId,{x:e.clientX,y:e.clientY});c.setPointerCapture(e.pointerId);distance=span();mid=midpoint()};
 c.onpointermove=e=>{const p=points.get(e.pointerId);if(!p)return;points.set(e.pointerId,{x:e.clientX,y:e.clientY});if(points.size>=2){const next=span(),m=midpoint(),cam=cams[i];if(mid&&m){cam.x+=m.x-mid.x;cam.y+=m.y-mid.y}if(distance>0&&next>0){const old=cam.z;cam.z=Math.max(.2,Math.min(8,old*next/distance));const rect=c.getBoundingClientRect(),ratio=cam.z/old;if(m){const x=m.x-rect.left-rect.width/2,y=m.y-rect.top-rect.height/2;cam.x=x+(cam.x-x)*ratio;cam.y=y+(cam.y-y)*ratio}}distance=next;mid=m;return}cams[i].a+=(e.clientX-p.x)*.012;cams[i].b+=(e.clientY-p.y)*.012;if(i===0){rotating=false;spin.setAttribute("aria-pressed","false");styleControls()}else{historySpin=false;hs.setAttribute("aria-pressed","false");styleControls()}};
 c.onpointerup=c.onpointercancel=c.onlostpointercapture=e=>{points.delete(e.pointerId);distance=span()};
 c.addEventListener('wheel',e=>{e.preventDefault();cams[i].z=Math.max(.2,Math.min(8,cams[i].z*Math.exp(-e.deltaY*.002)))},{passive:false});
 }
 function frame(now){if(!panel.isConnected){raf=0;return}if(now-lastUpdate>250){update();lastUpdate=now}if(liveSession)end=Math.min(Date.now(),liveUntil);const dt=previousFrame?Math.max(0,now-previousFrame):16;previousFrame=now;if(rotating)cams[0].a+=.00048*dt;if(historySpin)cams[1].a+=.00048*dt;const sec=Math.max(0,Math.floor((end-first)/1000));for(const label of [historyPanel,bioTime,sessionTime].map(x=>x.querySelector('[data-duration]')))label.textContent=String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0');
 const cut=playbackTime(first,end,playAt,now-playWall);if(playAt!==null&&cut>=end&&liveSession)playAt=null;cursor=end>first?Math.round(1000*(cut-first)/(end-first)):1000;for(const range of sliders)if(document.activeElement!==range)range.value=String(cursor);draw(bio,cams[0],false,cut);draw(hist,cams[1],true,cut);showObservations();updateReadouts(cut);
 const currentDemo=demo?orbits.find(o=>o.t<=cut&&o.t+o.d>cut)||orbits.filter(o=>o.t<=cut).at(-1):null;const top=document.querySelector('[data-pulse-top]');if(top){const value=top.querySelector('[data-demo-bpm]');if(value){value.hidden=!demo;value.textContent=demo?Math.round(currentDemo?.h||72)+' уд/мин · Демо':'';}const real=top.querySelector('[data-real-bpm]');if(real)real.hidden=demo;}
 const s=rows.filter(s=>Date.parse(s.observedAt)<=cut).at(-1);historyPanel.querySelector('[data-context]').textContent=demo?('Демо · '+Math.round((cut-first)/1000)+' с · '+Math.round(orbits.filter(o=>o.t<=cut).at(-1)?.h||72)+' уд/мин'):s?Math.round((cut-first)/1000)+' с · '+s.value+' уд/мин · '+(s.patternId||'Сквиш не зафиксирован'):'Нет измерений в сессии';
 raf=requestAnimationFrame(frame)}
 return {panel,historyPanel,sessionsPanel,demoButton,start(){if(!raf){lastUpdate=-Infinity;previousFrame=0;raf=requestAnimationFrame(frame)}}};
}
