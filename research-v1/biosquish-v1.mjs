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
export function createBioPanel(C){
 const panel=document.createElement('article');panel.className='st-card';
 panel.style.cssText='padding:12px;border-radius:18px';
 const historyPanel=document.createElement('article');historyPanel.className='st-card';historyPanel.style.cssText=panel.style.cssText;
 const sessionsPanel=document.createElement('details');sessionsPanel.className='st-card';sessionsPanel.innerHTML='<summary>История сессий</summary><select aria-label="Сессия"></select>';
 panel.innerHTML='<div style="display:flex;align-items:center;justify-content:space-between;gap:6px"><b>Биосквиш</b><div data-bio-controls style="display:flex;gap:6px;align-items:center"><button type="button" title="Автовращение" aria-label="Автовращение" aria-pressed="true">↻</button><button type="button" title="Стереопара" aria-label="Стереопара" aria-pressed="false">◉◉</button><button type="button" aria-pressed="false">Демо</button></div></div><canvas style="width:100%;height:260px;touch-action:none"></canvas><div style="text-align:center;color:#999;font-size:12px">Визуализация сердечного ритма</div><small data-demo-label hidden style="color:#c9aaff">Демо · синтетический пульс, не сохраняется</small>';
 historyPanel.innerHTML='<div style="display:flex;align-items:center;justify-content:space-between"><b>Хронология</b><button type="button" data-history-spin aria-label="Автовращение хронологии" aria-pressed="false" style="border:0;background:transparent;color:#999;font-size:20px">↻</button></div><canvas style="width:100%;height:180px;touch-action:none"></canvas><input aria-label="Момент сессии" type="range" min="0" max="1000" value="1000" style="width:100%"><div style="display:flex;justify-content:space-between;color:#999;font-size:12px"><span>00:00</span><span data-duration>00:00</span></div><p class="st-muted" data-context></p>';

 const bio=panel.querySelector('canvas'),hist=historyPanel.querySelector('canvas'),[spin,stereo,demoButton]=panel.querySelectorAll('button'),select=sessionsPanel.querySelector('select'),slider=historyPanel.querySelector('input');
 const density=[4,3];
 function addDensity(card,index){const wrap=document.createElement('div');wrap.style.cssText='padding:6px 0 10px;color:#aaa;font-size:12px';wrap.innerHTML='<div style="text-align:center">Расстояние между '+(index?'витками':'орбитами')+'</div><input type="range" min="0" max="100" step="1" value="'+density[index]+'" aria-label="Расстояние между '+(index?'витками':'орбитами')+'" style="width:100%;accent-color:#b99ce8"><div style="display:flex;justify-content:space-between"><span>Сжать</span><span>Растянуть</span></div>';card.querySelector('canvas').after(wrap);wrap.querySelector('input').oninput=e=>{density[index]=+e.target.value}}
 addDensity(panel,0);addDensity(historyPanel,1);
 function addInfo(card,description){const title=card.querySelector('b'),button=document.createElement('button'),info=document.createElement('p');button.type='button';button.textContent='ⓘ';button.setAttribute('aria-label','О визуализации');button.setAttribute('aria-expanded','false');button.style.cssText='border:0;background:transparent;color:#aaa;padding:3px 7px;font-size:16px;box-shadow:none';title.after(button);info.hidden=true;info.className='st-muted';info.style.cssText='font-size:12px;line-height:1.45;margin:8px 0';info.style.whiteSpace='pre-line';info.textContent=description;card.querySelector('canvas').before(info);button.onclick=()=>{info.hidden=!info.hidden;button.setAttribute('aria-expanded',String(!info.hidden))}}
 addInfo(panel,'Биосквиш — интерактивная визуализация твоего сердцебиения. Один полный виток соответствует одному удару сердца по измеренной частоте пульса. Чем выше пульс, тем быстрее формируется рисунок и тем меньше размер каждого витка.\n\nУправление:\n↻ — автоматическое вращение вокруг своей оси.\n◉◉ — стереопара: объёмное восприятие при расфокусировке взгляда.\nБегунок — сжатие и растяжение рисунка.\nОдин палец — вращение, два пальца — приближение и отдаление.\nДемо — визуализация на примере искусственного пульса.');
 addInfo(historyPanel,'История твоего сердцебиения в виде непрерывного рисунка. Здесь можно наблюдать, как менялась частота сердечных сокращений на протяжении всей сессии.\n\nУправление:\n↻ — автоматическое вращение вокруг своей оси.\nБегунок расстояния — сжатие и растяжение рисунка.\nБегунок времени — возвращение к моменту сессии и продолжение наблюдения с него.\nОдин палец — вращение, два пальца — приближение и отдаление.');
 let historySpin=false;const hs=historyPanel.querySelector('[data-history-spin]');hs.onclick=()=>{historySpin=!historySpin;hs.setAttribute('aria-pressed',String(historySpin));hs.style.color=historySpin?'#d4baff':'#999'};
 let demo=false,demoStart=0;
 const controls=panel.querySelector("[data-bio-controls]");
 function styleControls(){for(const b of controls.querySelectorAll("button")){const on=b.getAttribute("aria-pressed")==="true";b.style.cssText="font:inherit;font-size:11px;line-height:1.2;padding:5px 9px;min-height:28px;width:auto;flex:0 0 auto;border-radius:20px;border:1px solid "+(on?"#a58ad0":"#45414e")+";background:"+(on?"#332647":"transparent")+";color:"+(on?"#e3d2ff":"#aaa")+";box-shadow:none"}}
 styleControls();
 demoButton.onclick=()=>{demo=!demo;demoStart=Date.now();cursor=1000;playAt=null;slider.value="1000";demoButton.setAttribute("aria-pressed",String(demo));panel.querySelector("[data-demo-label]").hidden=!demo;select.disabled=demo;update();styleControls()};
 let rotating=true,pair=false,chosen='',cursor=1000,raf=0,rows=[],orbits=[],first=0,end=0,lastUpdate=-Infinity,liveSession=false,liveUntil=0,previousFrame=0,playAt=null,playWall=0;
 const cams=[{a:0,b:0,z:1.8},{a:0,b:.12,z:.74}];
 spin.onclick=()=>{rotating=!rotating;spin.setAttribute('aria-pressed',String(rotating));styleControls()};
 stereo.onclick=()=>{pair=!pair;stereo.setAttribute('aria-pressed',String(pair));styleControls()};
 select.onchange=()=>{chosen=select.value;playAt=null;cursor=1000;slider.value='1000';lastUpdate=-Infinity};slider.oninput=()=>{cursor=+slider.value;playAt=cursor===1000?null:first+(end-first)*cursor/1000;playWall=performance.now()};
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
 g.save();g.beginPath();g.rect(eye*ew,0,ew,h);g.clip();g.lineJoin='round';g.lineCap='round';g.lineWidth=2;
 let start=0,stop=count;if(history&&Math.abs(ca)>.12){const margin=(ew/2+6*scale)/(Math.abs(ca)*step);start=Math.max(0,Math.floor(center-margin));stop=Math.min(count,Math.ceil(center+margin))}
 let head=null;
 function project(p,j,i,u){const theta=(i+u)*angularStep,x=history?(i+u-center)*step/scale:p[j+3]*Math.cos(theta),y=p[j+1],z=history?p[j+3]:p[j+3]*Math.sin(theta);return [eye*ew+ew/2+scale*(x*ca+z*sa),h/2-scale*(y*cb-(z*ca-x*sa)*sb)]}
 let old=start;while(old<stop&&cut-orbits[old].t-orbits[old].d>33000)old++;
 const batch=Math.max(1,Math.ceil((old-start)/256));
 for(let b=start;b<old;b+=batch){const end=Math.min(old,b+batch);g.beginPath();for(let i=b;i<end;i++){const o=orbits[i],p=points(o),m=Math.floor(o.u*192);for(let j=0;j<=m;j++){const a=project(p,j*4,i,j/192);j?g.lineTo(...a):g.moveTo(...a)}}g.strokeStyle=color((orbits[b].t+orbits[end-1].t+orbits[end-1].d)/2,cut);g.stroke()}
 for(let i=old;i<stop;i++){const o=orbits[i],p=points(o),u=Math.min(o.u,Math.max(0,(cut-o.t)/o.d)),m=Math.floor(u*192);
 for(let j=0;j<m;j+=12){const k=Math.min(m,j+12),a=project(p,j*4,i,j/192),b=project(p,k*4,i,k/192),ta=o.t+j/192*o.d,tb=o.t+k/192*o.d,q=Math.exp(-Math.max(0,cut-(ta+tb)/2)/3300);g.beginPath();g.moveTo(...a);for(let z=j+1;z<=k;z++)g.lineTo(...project(p,z*4,i,z/192));g.strokeStyle='rgba(255,38,39,'+(.09*q*q)+')';g.lineWidth=2+Math.min(history?step*.55:4,4);g.stroke();const grad=g.createLinearGradient(...a,...b);grad.addColorStop(0,color(ta,cut));grad.addColorStop(1,color(tb,cut));g.strokeStyle=grad;g.lineWidth=2;g.stroke()}
 const f=u*192-m,k=Math.min(192,m+1),tail=Array.from({length:4},(_,j)=>p[m*4+j]+(p[k*4+j]-p[m*4+j])*f),a=project(p,m*4,i,m/192),b=project(tail,0,i,u);g.beginPath();g.moveTo(...a);g.lineTo(...b);g.strokeStyle=color(o.t+u*o.d,cut);g.stroke();if(i===count-1)head=b;
 }
 if(head){g.fillStyle='#fff5ef';g.shadowColor='#ff2627';g.shadowBlur=8;g.beginPath();g.arc(...head,1.8,0,Math.PI*2);g.fill();g.shadowBlur=0}g.restore();
 }
 }

 for(const [i,c] of [bio,hist].entries()){
 const points=new Map();let distance=0;
 const span=()=>{const [a,b]=points.values();return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0};
 c.onpointerdown=e=>{points.set(e.pointerId,{x:e.clientX,y:e.clientY});c.setPointerCapture(e.pointerId);distance=span()};
 c.onpointermove=e=>{const p=points.get(e.pointerId);if(!p)return;points.set(e.pointerId,{x:e.clientX,y:e.clientY});if(points.size>=2){const next=span();if(distance>0&&next>0)cams[i].z=Math.max(.2,Math.min(8,cams[i].z*next/distance));distance=next;return}cams[i].a+=(e.clientX-p.x)*.012;cams[i].b+=(e.clientY-p.y)*.012;if(i===0){rotating=false;spin.setAttribute("aria-pressed","false");styleControls()}else{historySpin=false;hs.setAttribute("aria-pressed","false");hs.style.color="#999"}};
 c.onpointerup=c.onpointercancel=c.onlostpointercapture=e=>{points.delete(e.pointerId);distance=span()};
 c.addEventListener('wheel',e=>{e.preventDefault();cams[i].z=Math.max(.2,Math.min(8,cams[i].z*Math.exp(-e.deltaY*.002)))},{passive:false});
 }
 function frame(now){if(!panel.isConnected){raf=0;return}if(now-lastUpdate>250){update();lastUpdate=now}if(liveSession)end=Math.min(Date.now(),liveUntil);const dt=previousFrame?Math.max(0,now-previousFrame):16;previousFrame=now;if(rotating)cams[0].a+=.00048*dt;if(historySpin)cams[1].a+=.00048*dt;const sec=Math.max(0,Math.floor((end-first)/1000));historyPanel.querySelector('[data-duration]').textContent=String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0');
 const cut=playbackTime(first,end,playAt,now-playWall);if(playAt!==null&&cut>=end&&liveSession)playAt=null;cursor=end>first?Math.round(1000*(cut-first)/(end-first)):1000;if(document.activeElement!==slider)slider.value=String(cursor);draw(bio,cams[0],false,cut);draw(hist,cams[1],true,cut);
 const currentDemo=demo?orbits.find(o=>o.t<=cut&&o.t+o.d>cut)||orbits.filter(o=>o.t<=cut).at(-1):null;const top=document.querySelector('[data-pulse-top]');if(top){const value=top.querySelector('[data-demo-bpm]');if(value){value.hidden=!demo;value.textContent=demo?Math.round(currentDemo?.h||72)+' уд/мин · Демо':'';}const real=top.querySelector('[data-real-bpm]');if(real)real.hidden=demo;}
 const s=rows.filter(s=>Date.parse(s.observedAt)<=cut).at(-1);historyPanel.querySelector('[data-context]').textContent=demo?('Демо · '+Math.round((cut-first)/1000)+' с · '+Math.round(orbits.filter(o=>o.t<=cut).at(-1)?.h||72)+' уд/мин'):s?Math.round((cut-first)/1000)+' с · '+s.value+' уд/мин · '+(s.patternId||'Сквиш не зафиксирован'):'Нет измерений в сессии';
 raf=requestAnimationFrame(frame)}
 return {panel,historyPanel,sessionsPanel,start(){if(!raf){lastUpdate=-Infinity;previousFrame=0;raf=requestAnimationFrame(frame)}}};
}
