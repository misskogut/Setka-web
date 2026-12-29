import {savedReport,reportRows,reportCounts,exportReport,csvReport,classLabel} from './report-workspace.js?v=10';
const $=id=>document.getElementById(id),holder=$('viewport3d');
const data=await fetch('excursion.json').then(r=>{if(!r.ok)throw Error('Нет слепков');return r.json()});
const query=new URLSearchParams(location.search);
let snapshot=Math.max(0,Math.min(data.stages.length-1,Number(query.get('stage')??10)||0));
let mode=['tour','life','pulse','impulse'].includes(query.get('mode'))?query.get('mode'):'tour',step=mode==='life'?snapshot:0,playing=false,timer=null,anim=null,animId=null,visual=null,selected=null,renderer,flowRAF=null,flowPlan=null,flowSnap=-1;
let hair=true,full=false,pointsOnly=false,rotate=false;if(mode==='tour')snapshot=0;
const allNodes=data.stages.flatMap(s=>s.nodes),R=Math.max(1,...allNodes.map(x=>Math.hypot(...x.xyz))),maxDegree=Math.max(1,...allNodes.map(x=>x.degree));
const stage=()=>data.stages[snapshot],generationMax=()=>stage().generationFrames.at(-1).generation;
const edgeKey=(a,b)=>JSON.stringify([a,b].sort());
const colorHex=(g)=>`hsl(${((.58+g*.11)%1)*360} 72% 58%)`; // generation palette
const plainFrame=()=>BodyMotion.frame(stage());
const FIRST={nodes:data.stages[0].nodes.filter(n=>!n.parent),edges:[]};
const tourPlans=data.stages.map((s,i)=>TourMotion.plan(i?data.stages[i-1]:FIRST,s)),tourMax=tourPlans.length*1000;
const tourIndex=()=>Math.min(tourPlans.length-1,Math.floor(step/1000));
const tourRatio=()=>Math.min(1,Math.max(0,(step-tourIndex()*1000)/720));
function tourFrame(){return TourMotion.sample(tourPlans[tourIndex()],tourRatio())}
function tourComment(){const s=stage();return tourIndex()===0?'Начальная структура разворачивается от корневой точки. Измерений ещё нет: они появятся на следующем этапе.':s.description+' '+s.benefit}

function flow(){if(flowSnap!==snapshot){flowPlan=ImpulseMotion.plan(stage());flowSnap=snapshot}return flowPlan}
const parents=s=>s.nodes.filter(n=>n.parent).sort((a,b)=>a.generation-b.generation||a.id.localeCompare(b.id)).map(n=>({a:n.parent,b:n.id,generation:n.generation,id:n.id,kind:'PARENT',alpha:1}));
function viewFrame(){
 let f=visual||plainFrame();let highlight=new Set(),fronts=[];
 if(mode==='tour'){f=tourFrame();highlight=f.highlight;fronts=f.fronts;}else if(mode==='pulse'){
   const g=stage().generationFrames[step].generation;const nodes=f.nodes.filter(n=>n.generation<=g),ids=new Set(nodes.map(n=>n.id));
   highlight=new Set(nodes.filter(n=>n.generation===g).map(n=>n.id));
   f={nodes,edges:f.edges.filter(e=>ids.has(e.a)&&ids.has(e.b))};
 } else if(mode==='impulse'){
   f=ImpulseMotion.sample(flow(),step/1000);highlight=f.highlight;fronts=f.fronts;
 }
 let map=new Map(f.nodes.map(n=>[n.id,n])),real=new Set(f.edges.map(e=>edgeKey(e.a,e.b)));const grow=f.nodes.filter(n=>n.parent&&map.has(n.parent)&&real.has(edgeKey(n.id,n.parent))).map(n=>({a:n.parent,b:n.id,alpha:Math.min(n.alpha,map.get(n.parent).alpha)}));
 return {...f,grow,highlight,fronts,map};
}
function showSelected(id){
 selected=id;$('selectedMarker').hidden=true;const n=stage().nodes.find(x=>x.id===id),p=$('selected');if(!n){p.hidden=true;return}p.hidden=false;p.replaceChildren();
 const h=document.createElement('strong');h.textContent=data.details[id]?.label||n.label;p.append(h);
 const t=document.createElement('div');t.textContent='Уровень '+n.generation+' · связей '+n.degree;p.append(t);
 const d=document.createElement('div');d.textContent=data.details[id]?.description||'Родитель: '+(n.parent||'корень');p.append(d);
}
// A screen-space locator follows the original selected coordinate; no data mutation.
function positionSelected(point,w,h){const marker=$('selectedMarker');if(!selected||!point||!Number.isFinite(point.x)||!Number.isFinite(point.y)||point.x<0||point.x>w||point.y<0||point.y>h){marker.hidden=true;return}const n=stage().nodes.find(x=>x.id===selected);if(!n){marker.hidden=true;return}marker.hidden=false;marker.style.left=point.x+'px';marker.style.top=point.y+'px';marker.classList.toggle('align-left',point.x>w*.66);marker.classList.toggle('align-above',point.y>h*.78);$('selectedMarkerLabel').textContent=data.details[selected]?.label||n.label;}
function maxStep(){return mode==='tour'?tourMax:mode==='life'?data.stages.length-1:mode==='pulse'?stage().generationFrames.length-1:1000}
function state(){
 document.body.classList.toggle('research-mode',mode!=='tour');
 const s=stage(),n=maxStep();$('scrub').max=n;$('scrub').value=step;$('snap').value=snapshot;$('play').textContent=playing?'Пауза':'Воспроизвести';$('prev').disabled=step===0;$('next').disabled=step===n;
 $('modeSelect').value=mode;$('snapWrap').hidden=mode==='tour';$('modeExplanation').hidden=mode==='tour';
 $('currentTitle').textContent=s.time+' · '+s.title;
 $('tourCaption').hidden=mode!=='tour';
 if(mode==='tour'){const f=tourFrame(),i=tourIndex(),complete=tourRatio()>=1;const p=tourPlans[i];$('clockText').textContent='Время сценария '+s.time+' · номер события '+s.tick+' · '+f.nodes.length+' узлов';$('frameLabel').textContent='Этап '+(i+1)+' / '+data.stages.length;$('explainTitle').textContent='Как формируется структура';$('explainText').textContent='Каждая остановка — зафиксированный слепок. Между ними свет показывает рост по фактическим связям происхождения, скорость просмотра условная. Прежние координаты сохраняются, кроме изменений, зафиксированных при расчёте.';$('tourTitle').textContent= s.time+' · '+s.title;$('tourDesc').textContent=tourComment();$('tourCount').textContent=p.from.nodes.length+' → '+s.nodes.length+' узлов';const results={4:'Результат: 1 из 24 измерений вне диапазона',7:'Результат: отклонений нет, прежняя оценка сохранена',9:'Результат: 9 измерений вне нового диапазона',10:'Результат: 10 отклонений на историческом наборе'};const badge=$('resultBadge');if(badge){badge.hidden=!complete||!(i in results);badge.textContent=complete?(results[i]||''):''}}
 if(mode==='life'){$('clockText').textContent='Время сценария '+s.time+' · номер события '+s.tick+' · '+s.nodes.length+' узлов';$('frameLabel').textContent=`Слепок ${snapshot+1} / ${data.stages.length} · ${anim?'переход между состояниями':'сохранённые координаты'}`; $('explainTitle').textContent='Хронология работы';$('explainText').textContent=s.description+' '+s.benefit;}
 if(mode==='pulse'){const f=s.generationFrames[step];$('clockText').textContent='Уровень '+f.generation;$('frameLabel').textContent=`Уровень ${f.generation}/${generationMax()} · добавлено +${f.bornNodes} · всего ${f.cumulativeNodes}/${s.nodes.length}`;$('explainTitle').textContent='Развитие структуры по уровням';$('explainText').textContent='Отдельный выбранный слепок раскрывается от корня. Для всех узлов каждого поколения используются зафиксированные координаты. Жёлтые точки принадлежат текущему поколению. Порядок появления внутри уровня не выдаётся за измеренное время.';}
 if(mode==='impulse'){const f=ImpulseMotion.sample(flow(),step/1000);$('clockText').textContent='Такт сохранённого состояния '+s.tick+' · добавлено '+f.nodes.length+' / '+s.nodes.length;$('frameLabel').textContent=`Пройдено ветвей: ${f.grown} / ${flow().tracks.length} · импульсов: ${f.fronts.length} · ${(step/10).toFixed(0)}%`;$('explainTitle').textContent='Непрерывный фронт роста';$('explainText').textContent='Световой импульс движется от корня по сохранённым связям происхождения. Когда он доходит до точки ветвления, из неё продолжается движение по дочерним связям. Точки остаются на координатах, зафиксированных при расчёте. Скорость и время пробега показаны для наблюдения, а не измерены при вычислении.';}
 $('bars').replaceChildren();if(mode==='pulse'){const max=Math.max(1,...s.generationFrames.map(f=>f.bornNodes));for(const [i,f] of s.generationFrames.entries()){const b=document.createElement('button');b.style.height=Math.max(4,45*f.bornNodes/max)+'px';b.classList.toggle('now',i===step);b.title='Уровень '+f.generation+' · '+f.bornNodes+' узлов';b.setAttribute('aria-label',b.title);let l=document.createElement('small');l.textContent=f.generation;b.append(l);b.onclick=()=>seek(i);$('bars').append(b)}}
}
function pause(){playing=false;clearTimeout(timer);timer=null;cancelAnimationFrame(flowRAF);flowRAF=null;state()}
function settle(){cancelAnimationFrame(animId);animId=null;anim=null;visual=plainFrame()}
function chooseSnap(i,animate=true){i=Math.max(0,Math.min(data.stages.length-1,i));if(i===snapshot)return;let from=visual||plainFrame();snapshot=i;selected=null;showSelected(null);cancelAnimationFrame(animId);anim=null;if(animate&&mode==='life'){anim={plan:BodyMotion.transition(from,stage()),started:performance.now()};visual=BodyMotion.sample(anim.plan,0);animId=requestAnimationFrame(move)}else settle()}
function move(ts){if(!anim)return;let t=Math.min(1,(ts-anim.started)/1500);if(t===1){settle();state();return}visual=BodyMotion.sample(anim.plan,t);animId=requestAnimationFrame(move)}
function seek(i,manual=true){if(manual)pause();i=Math.max(0,Math.min(maxStep(),i));if(mode==='tour'){step=i;snapshot=tourIndex();if(selected&&!tourFrame().nodes.some(n=>n.id===selected))showSelected(null)}else if(mode==='life'){chooseSnap(i,true);step=snapshot}else step=i;state()}
function setMode(m){pause();settle();mode=m;step=m==='life'?snapshot:0;if(m==='tour'){snapshot=0;selected=null;showSelected(null);setView('branches')}state()}
function play(){if(playing){pause();return}if(step>=maxStep())seek(0,false);playing=true;state();if(mode==='tour'){const begin=step,t0=performance.now(),duration=5300;let last=-1;function run(now){if(!playing||mode!=='tour')return;step=Math.min(tourMax,begin+(now-t0)*1000/duration);snapshot=tourIndex();if(selected&&!tourFrame().nodes.some(n=>n.id===selected))showSelected(null);if(Math.floor(step/25)!==last){last=Math.floor(step/25);state()}if(step>=tourMax){pause();return}flowRAF=requestAnimationFrame(run)}flowRAF=requestAnimationFrame(run);return}if(mode==='impulse'){const start=step,t0=performance.now(),duration=18000;let last=-1;function run(now){if(!playing||mode!=='impulse')return;step=Math.min(1000,start+(now-t0)*1000/duration);if(Math.floor(step/10)!==last){last=Math.floor(step/10);state()}if(step>=1000){pause();return}flowRAF=requestAnimationFrame(run)}flowRAF=requestAnimationFrame(run);return}const advance=()=>{if(!playing)return;if(step>=maxStep()){pause();return}seek(step+1,false);timer=setTimeout(advance,mode==='life'?3800:mode==='pulse'?880:125)};timer=setTimeout(advance,mode==='life'?1700:mode==='pulse'?650:100)}
for(let [i,s] of data.stages.entries()){let o=document.createElement('option');o.value=i;o.textContent=s.time+' · '+s.title+' ('+s.nodes.length+' узлов)';$('snap').append(o)}
$('snap').onchange=e=>{const target=Number(e.target.value);pause();if(mode==='tour'){seek(Math.min(tourMax,target*1000+720),false)}else{chooseSnap(target,mode==='life');step=mode==='life'?snapshot:0;state()}};
$('modeSelect').onchange=e=>setMode(e.target.value);$('play').onclick=play;$('prev').onclick=()=>seek(mode==='tour'?(tourIndex()===0?0:(tourIndex()-1)*1000+720):step-(mode==='impulse'?50:1));$('next').onclick=()=>seek(mode==='tour'?(tourIndex()>=tourPlans.length-1?tourMax:(tourIndex()+1)*1000+720):step+(mode==='impulse'?50:1));$('scrub').oninput=e=>seek(Number(e.target.value));
function setView(v){hair=v!=='points';full=v==='links';pointsOnly=v==='points';$('styleSelect').value=v}
$('styleSelect').onchange=e=>setView(e.target.value);
$('rotateToggle').onclick=()=>{rotate=!rotate;$('rotateToggle').setAttribute('aria-pressed',String(rotate));};$('reset').onclick=()=>renderer?.reset();
let currentReport=null;
const el=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt!=null)e.textContent=txt;if(cls)e.className=cls;return e};
function chooseReport(s){if(!s?.analysis)return;$('reportVersion').value=s.analysis.sourceVersion;$('reportRule').value=s.analysis.rule.min+'-'+s.analysis.rule.max}
function setPanel(panel){const report=panel==='report';if(report){pause();const s=data.stages.slice(0,snapshot+1).reverse().find(x=>x.analysis);if(s)chooseReport(s);renderReport()}$('graphPanel').hidden=report;$('reportPanel').hidden=!report;$('graphTab').setAttribute('aria-selected',String(!report));$('reportTab').setAttribute('aria-selected',String(report));if(report)$('reportTab').parentElement.scrollIntoView({block:'start',behavior:'instant'});else requestAnimationFrame(()=>renderer?.draw(viewFrame()));}
function renderReport(){const s=savedReport(data.stages,$('reportVersion').value,$('reportRule').value);currentReport=s;const a=s.analysis,doc=$('reportDoc'),old=doc.value,docs=[...new Set(a.rows.map(r=>r.document))].sort();doc.replaceChildren(new Option('Все документы','ALL'),...docs.map(x=>new Option(x,x)));doc.value=docs.includes(old)?old:'ALL';
 const counts=reportCounts(s),st=$('reportStats');st.replaceChildren();for(const [label,value,cls] of [['Проверено',counts.total,''],['Вне диапазона',counts.hard,'hard'],['У границы',counts.near,'near'],['В диапазоне',counts.within,'within']]){const x=el('div',null,cls);x.append(el('small',label),el('strong',String(value)));st.append(x)}
 $('reportMeta').textContent=s.title+' · '+s.time+' · версия '+a.sourceVersion+' · диапазон '+a.rule.min+'–'+a.rule.max+' г/м² · номер события '+s.tick;
 const rows=reportRows(s,$('reportFilter').value,doc.value);$('filterSummary').textContent='Показано '+rows.length+' из '+counts.total;
 const tb=$('reportRows');tb.replaceChildren();for(const r of rows){const tr=el('tr');tr.append(el('td',r.id),el('td',String(r.value)),el('td',classLabel(r.class),r.class==='HARD_RANGE_VIOLATION'?'bad':r.class==='NEAR_BOUNDARY'?'near-text':''),el('td',r.document));const td=el('td'),b=el('button','В графе');b.type='button';b.onclick=()=>{setPanel('graph');setMode('tour');seek(data.stages.indexOf(s)*1000+720);showSelected(r.graphRef);$('scene').scrollIntoView({block:'center',behavior:'smooth'})};td.append(b);tr.append(td);tb.append(tr)}if(!rows.length){const tr=el('tr'),td=el('td','Нет строк по выбранному фильтру');td.colSpan=5;tr.append(td);tb.append(tr)}
}
function download(text,mime,extension){const blob=new Blob([text],{type:mime}),url=URL.createObjectURL(blob),link=el('a');link.href=url;link.download='qc-demo-'+currentReport.analysis.version+'-'+$('reportFilter').value.toLowerCase()+'.'+extension;document.body.append(link);link.click();setTimeout(()=>{URL.revokeObjectURL(url);link.remove()},3000)}
$('graphTab').onclick=()=>setPanel('graph');$('reportTab').onclick=$('openReport').onclick=()=>setPanel('report');$('backGraph').onclick=()=>setPanel('graph');
for(const id of ['reportVersion','reportRule','reportFilter','reportDoc'])$(id).onchange=renderReport;
$('exportCsv').onclick=()=>download(csvReport(currentReport,$('reportFilter').value,$('reportDoc').value),'text/csv;charset=utf-8','csv');
$('exportJson').onclick=()=>download(JSON.stringify(exportReport(currentReport,$('reportFilter').value,$('reportDoc').value),null,2),'application/json;charset=utf-8','json');

visual=plainFrame();state();
// Offline-compatible perspective projection fallback with the same native coordinates/generation/parent semantics.
function canvasRenderer(){
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');holder.append(canvas);let yaw=.51,pitch=.25,distance=R*2.9,points=[],drag=null,active=new Map(),pinch=0;
 function project(v,w,h){let [x,y,z]=v,a=x*Math.cos(yaw)-z*Math.sin(yaw),b=x*Math.sin(yaw)+z*Math.cos(yaw),c=y*Math.cos(pitch)-b*Math.sin(pitch),d=y*Math.sin(pitch)+b*Math.cos(pitch),f=Math.min(w,h)*1.15/Math.max(distance-d,.1);return{x:w/2+a*f,y:h/2-c*f,z:d,f}}
 const reset=()=>{yaw=.51;pitch=.25;distance=R*2.9};
 canvas.addEventListener('pointerdown',e=>{active.set(e.pointerId,{x:e.clientX,y:e.clientY});canvas.setPointerCapture(e.pointerId);if(active.size===1)drag={x:e.clientX,y:e.clientY,dist:0};if(active.size===2){drag=null;let p=[...active.values()];pinch=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y)}});
 canvas.addEventListener('pointermove',e=>{if(!active.has(e.pointerId))return;active.set(e.pointerId,{x:e.clientX,y:e.clientY});if(active.size===2){let p=[...active.values()],d=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);if(pinch>1)distance=Math.max(R*.4,Math.min(R*8,distance*pinch/d));pinch=d;return}if(!drag)return;let dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.dist+=Math.abs(dx)+Math.abs(dy);drag.x=e.clientX;drag.y=e.clientY;yaw+=dx*.009;pitch+=dy*.009});
 canvas.addEventListener('pointerup',e=>{active.delete(e.pointerId);if(drag&&drag.dist<6){let r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,o=points.reduce((a,p)=>Math.hypot(p.x-x,p.y-y)<(a?Math.hypot(a.x-x,a.y-y):14)?p:a,null);if(o)showSelected(o.n.id);else showSelected(null)}drag=null;pinch=0});canvas.addEventListener('pointercancel',()=>{active.clear();drag=null});
 canvas.addEventListener('wheel',e=>{e.preventDefault();distance=Math.max(R*.4,Math.min(R*8,distance*Math.exp(e.deltaY*.001)))},{passive:false});
 let alive=true;
 return {reset,dispose(){alive=false;canvas.remove()},draw(f){if(!alive)return;const rect=holder.getBoundingClientRect(),w=Math.max(1,rect.width),h=Math.max(1,rect.height),D=Math.min(2,devicePixelRatio);if(canvas.width!==Math.round(w*D)||canvas.height!==Math.round(h*D)){canvas.width=Math.round(w*D);canvas.height=Math.round(h*D)}ctx.setTransform(D,0,0,D,0,0);ctx.clearRect(0,0,w,h);if(rotate)yaw+=.003;
  const p=new Map(f.nodes.map(n=>[n.id,{...project(n.xyz,w,h),n}]));positionSelected(p.get(selected),w,h);
  function lines(es,stroke,alpha){ctx.strokeStyle=stroke;ctx.lineWidth=1;for(const e of es){let a=p.get(e.a),b=p.get(e.b);if(!a||!b)continue;ctx.globalAlpha=alpha*(e.alpha??1);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke()}ctx.globalAlpha=1}
  if(!pointsOnly&&full)lines(f.edges,'#9b73ba',.22);
  if(!pointsOnly&&hair)lines(f.grow,'#b77bd0',.60);
  for(const x of (pointsOnly?[]:f.fronts)){const a=project(x.p,w,h),b=project(x.tip,w,h),c=project(x.tail,w,h);ctx.strokeStyle='#b77bd0';ctx.globalAlpha=.7;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();ctx.strokeStyle='#ffda83';ctx.globalAlpha=1;ctx.lineWidth=2.4;ctx.beginPath();ctx.moveTo(c.x,c.y);ctx.lineTo(b.x,b.y);ctx.stroke();ctx.fillStyle='#fffbea';ctx.shadowColor='#ffd984';ctx.shadowBlur=10;ctx.beginPath();ctx.arc(b.x,b.y,2.6,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0}ctx.globalAlpha=1;
  points=[...p.values()].sort((a,b)=>a.z-b.z);for(const a of points){let hi=f.highlight.has(a.n.id),rr=a.n.kind==='ROOT'?4.5:hi?3.7:1.7+1.2*Math.log1p(a.n.degree)/Math.log1p(maxDegree);ctx.globalAlpha=(a.n.alpha??1)*(hi?1:.80);ctx.fillStyle=hi?'#ffef9a':colorHex(a.n.generation);ctx.beginPath();ctx.arc(a.x,a.y,rr,0,Math.PI*2);ctx.fill();if(a.n.id===selected){ctx.strokeStyle='#fff';ctx.lineWidth=1;ctx.beginPath();ctx.arc(a.x,a.y,rr+4,0,Math.PI*2);ctx.stroke()}}ctx.globalAlpha=1;
 }};
}
// Original WebGL viewer's rendering parameters: generation HSL, parent hair, full optional links,
// points and highlighted births. The data provider is replaced with local sanitized snapshots.
async function threeRenderer(){
 const THREE=await import('three'),{OrbitControls}=await import('three/addons/controls/OrbitControls.js');
 const web=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});web.setPixelRatio(Math.min(devicePixelRatio,1.35));web.setClearColor(0x030814,1);holder.append(web.domElement);
 const scene=new THREE.Scene();scene.fog=new THREE.FogExp2(0x030814,.014);
 const camera=new THREE.PerspectiveCamera(48,1,.03,400);const controls=new OrbitControls(camera,web.domElement);controls.enableDamping=true;controls.autoRotateSpeed=.22;controls.minDistance=.5;controls.maxDistance=Math.max(220,R*8);
 function reset(){controls.target.set(0,0,0);const aspect=holder.clientWidth/Math.max(holder.clientHeight,1),dist=R*3.15/Math.min(1,aspect);camera.position.set(.56,.28,1).normalize().multiplyScalar(dist);controls.update()}reset();
 const point=new THREE.Points(new THREE.BufferGeometry(),new THREE.PointsMaterial({size:.125,vertexColors:true,transparent:true,opacity:.88,sizeAttenuation:true,depthWrite:false}));
 const bright=new THREE.Points(new THREE.BufferGeometry(),new THREE.PointsMaterial({size:.25,color:0xffef9a,transparent:true,opacity:.98,depthWrite:false,sizeAttenuation:true}));
 const hubs=new THREE.Points(new THREE.BufferGeometry(),new THREE.PointsMaterial({size:.19,vertexColors:true,transparent:true,opacity:.92,depthWrite:false}));
 const grow=new THREE.LineSegments(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:0xb77bd0,transparent:true,opacity:.42,depthWrite:false}));
 const graph=new THREE.LineSegments(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:0x9b73ba,transparent:true,opacity:.12,depthWrite:false}));
 const imp=new THREE.LineSegments(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:0xffdc86,transparent:true,opacity:1,depthWrite:false}));
 const frontBase=new THREE.LineSegments(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:0xb77bd0,transparent:true,opacity:.65,depthWrite:false}));const frontTips=new THREE.Points(new THREE.BufferGeometry(),new THREE.PointsMaterial({size:.20,color:0xfff6bf,transparent:true,opacity:1,depthWrite:false,blending:THREE.AdditiveBlending}));scene.add(point,grow,graph,hubs,bright,frontBase,imp,frontTips);
 const ray=new THREE.Raycaster();ray.params.Points.threshold=.35;const pointer=new THREE.Vector2();let nodes=[],start=null,lastW=0,lastH=0,lastSig='';
 web.domElement.addEventListener('pointerdown',e=>start=[e.clientX,e.clientY]);web.domElement.addEventListener('pointerup',e=>{if(!start||Math.hypot(e.clientX-start[0],e.clientY-start[1])>6)return;const r=web.domElement.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);ray.setFromCamera(pointer,camera);const h=ray.intersectObject(point)[0];if(h)showSelected(nodes[h.index]?.id);else showSelected(null)});
 function replace(o,arr,cols){const g=new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(arr,3));if(cols)g.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));o.geometry.dispose();o.geometry=g}
 return {reset,dispose(){controls.dispose();web.dispose();web.domElement.remove()},draw(f){const w=holder.clientWidth,h=holder.clientHeight;if(w!==lastW||h!==lastH){lastW=w;lastH=h;web.setSize(w,h,false);camera.aspect=w/Math.max(h,1);camera.updateProjectionMatrix()}
  const signature=JSON.stringify([f.nodes.map(n=>[n.id,n.xyz,n.alpha]),f.edges.map(e=>[e.a,e.b,e.alpha]),[...f.highlight],selected,f.fronts.map(e=>[e.b,e.tip])]);if(signature!==lastSig){lastSig=signature;nodes=f.nodes;const pos=[],colors=[],hpos=[],hcol=[],bpos=[],top=new Set(nodes.slice().sort((a,b)=>b.degree-a.degree).slice(0,90).map(n=>n.id));for(const n of nodes){const c=new THREE.Color().setHSL((.58+n.generation*.11)%1,.72,.58),boost=(.62+.38*Math.min(1,Math.log1p(n.degree)/Math.log1p(maxDegree)))*(n.alpha??1);pos.push(...n.xyz);colors.push(c.r*boost,c.g*boost,c.b*boost);if(top.has(n.id)){hpos.push(...n.xyz);hcol.push(c.r*boost,c.g*boost,c.b*boost)}if(f.highlight.has(n.id)||n.id===selected)bpos.push(...n.xyz)}
   const lines=es=>es.flatMap(e=>{let a=f.map.get(e.a),b=f.map.get(e.b);return a&&b?[...a.xyz,...b.xyz]:[]});
   replace(point,pos,colors);replace(hubs,hpos,hcol);replace(bright,bpos);replace(grow,lines(f.grow));replace(graph,lines(f.edges));replace(frontBase,f.fronts.flatMap(e=>[...e.p,...e.tip]));replace(imp,f.fronts.flatMap(e=>[...e.tail,...e.tip]));replace(frontTips,f.fronts.flatMap(e=>e.tip));
  } grow.visible=hair&&!pointsOnly;graph.visible=full&&!pointsOnly;imp.visible=frontBase.visible=!pointsOnly&&f.fronts.length>0;frontTips.visible=f.fronts.length>0;controls.autoRotate=rotate;controls.update();camera.updateMatrixWorld();const n=f.map.get(selected);if(n){const q=new THREE.Vector3(...n.xyz).project(camera);positionSelected(q.z>=-1&&q.z<=1?{x:(q.x+1)*w/2,y:(1-q.y)*h/2}:null,w,h)}else positionSelected(null,w,h);web.render(scene,camera);
 }};
}
renderer=canvasRenderer();$('engine').textContent='Пространственная проекция · лёгкий режим';
let allowUpgrade=true;const freezeRenderer=()=>{allowUpgrade=false};holder.addEventListener('pointerdown',freezeRenderer,{once:true});holder.addEventListener('wheel',freezeRenderer,{once:true});setTimeout(freezeRenderer,2200);threeRenderer().then(web=>{if(!allowUpgrade){web.dispose();$('engine').textContent='Пространственная проекция · лёгкий режим';return}renderer.dispose();renderer=web;$('engine').textContent='3D · логика оригинального визуализатора'}).catch(()=>{$('engine').textContent='Пространственная проекция · лёгкий режим (3D-модуль недоступен)'});
function animation(){requestAnimationFrame(animation);if(!$('graphPanel').hidden)renderer.draw(viewFrame())}animation();
