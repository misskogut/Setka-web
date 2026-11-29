export function playbackTime(first,end,anchor,elapsed){return anchor===null?end:Math.min(end,Math.max(first,anchor+Math.max(0,elapsed)))}
export function heart(u){
 const p=(.7+.6*u)*2*Math.PI;
 return [-Math.sin(3*p)+Math.sin(2*p),-Math.cos(3*p)+Math.cos(2*p)+(1+Math.sqrt(5))/2];
}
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
 let historySpin=false;const hs=historyPanel.querySelector('[data-history-spin]');hs.onclick=()=>{historySpin=!historySpin;hs.setAttribute('aria-pressed',String(historySpin));hs.style.color=historySpin?'#d4baff':'#999'};
 let demo=false,demoStart=0;
 const controls=panel.querySelector("[data-bio-controls]");
 function styleControls(){for(const b of controls.querySelectorAll("button")){const on=b.getAttribute("aria-pressed")==="true";b.style.cssText="font:inherit;font-size:11px;line-height:1.2;padding:5px 9px;min-height:28px;width:auto;flex:0 0 auto;border-radius:20px;border:1px solid "+(on?"#a58ad0":"#45414e")+";background:"+(on?"#332647":"transparent")+";color:"+(on?"#e3d2ff":"#aaa")+";box-shadow:none"}}
 styleControls();
 demoButton.onclick=()=>{demo=!demo;demoStart=Date.now();cursor=1000;playAt=null;slider.value="1000";demoButton.setAttribute("aria-pressed",String(demo));panel.querySelector("[data-demo-label]").hidden=!demo;select.disabled=demo;update();styleControls()};
 let rotating=true,pair=false,chosen='',cursor=1000,raf=0,rows=[],orbits=[],first=0,end=0,lastUpdate=-Infinity,liveSession=false,liveUntil=0,previousFrame=0,playAt=null,playWall=0;
 const cams=[{a:0,b:0,z:1},{a:.25,b:.15,z:1}];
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
 function draw(c,cam,history,cut){
 const w=c.clientWidth,h=c.clientHeight;if(!w||!h)return;
 const d=Math.min(devicePixelRatio||1,2);if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){c.width=Math.round(w*d);c.height=Math.round(h*d)}
 const g=c.getContext('2d');g.setTransform(d,0,0,d,0,0);g.fillStyle='#090710';g.fillRect(0,0,w,h);if(!orbits.length){g.fillStyle='#999';g.font='13px system-ui';g.textAlign='center';g.fillText('Ожидаем измерения пульса',w/2,h/2);return}
 const eyes=pair&&!history?2:1;
 for(let eye=0;eye<eyes;eye++){
 const ew=w/eyes,a=cam.a+(eyes===2?(eye-.5)*.12:0),length=Math.max(0,cut-first)*4.8/180000,fit=history?Math.min(1.8,Math.min(ew,h)*.84/(Math.min(ew,h)*.17*Math.max(2.8,length+2.8))):1,scale=Math.min(ew,h)*.17*cam.z*fit;
 g.save();g.beginPath();g.rect(eye*ew,0,ew,h);g.clip();
 let head=null;
 for(const o of orbits){if(o.t>=cut)break;const limit=Math.min(o.u,(cut-o.t)/o.d),n=Math.max(1,Math.ceil(limit*64));let prev;
 for(let j=0;j<=n;j++){const u=limit*j/n,[rx,ry]=heart(u),r=72/o.h,s=(o.t+u*o.d-first)/180000,x=rx*r,y=ry*r-1.4,theta=s*Math.PI;
 const X=history?(o.t+u*o.d-first)*4.8/180000-length/2:x*Math.cos(theta),Z=history?x:x*Math.sin(theta),xx=X*Math.cos(a)+Z*Math.sin(a),zz=Z*Math.cos(a)-X*Math.sin(a),p=[eye*ew+ew/2+scale*xx,h/2-scale*(y*Math.cos(cam.b)-zz*Math.sin(cam.b))];
 if(j===0||j===1||Math.floor((u-limit/n)*3)!==Math.floor(u*3)){if(j>1){g.stroke()}g.beginPath();g.moveTo(...(prev||p));g.strokeStyle=u>1/3&&u<2/3?'#b78bff':'#ff4265';g.globalAlpha=.3+.7*Math.exp(-Math.max(0,cut-o.t-u*o.d)/4000);g.lineWidth=.8;}g.lineTo(...p);if(j===n)g.stroke();prev=p;head=p;
 }}
 if(head){g.globalAlpha=1;g.fillStyle='#fff';g.shadowColor='#ff8bb0';g.shadowBlur=7;g.beginPath();g.arc(head[0],head[1],2.1,0,Math.PI*2);g.fill();g.shadowBlur=0;}
 g.restore();g.globalAlpha=1;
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
