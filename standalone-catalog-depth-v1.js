(()=>{
'use strict';
// A view preference only. One catalogue, one tile canvas/recipe, one renderer clock.
const button=document.getElementById('setkaCatalogDepth'),app=document.getElementById('app'),library=document.getElementById('libraryScreen');
if(!button||!app||!library||window.SetkaCatalogDepthV1)return;
const KEY='setka:catalog-preview-dimension:v1',D=1450,RAD=Math.PI/180;
let enabled=false,transition=null,angle=0,queued=0;
try{enabled=localStorage.getItem(KEY)==='3d'}catch(_){}
const style=document.createElement('style');
style.textContent=`
#setkaCatalogDepth{position:absolute;z-index:6;top:calc(var(--safe-top,0px) + 101px);right:max(14px,calc((100% - 432px)/2 + 12px));isolation:isolate;display:grid;grid-template-columns:1fr 1fr;align-items:center;width:66px;height:26px;padding:2px;box-sizing:border-box;border:1px solid #454348;border-radius:14px;background:#151417;color:#99959f;font:600 10px/1 system-ui;cursor:pointer;touch-action:manipulation}
#setkaCatalogDepth span{z-index:1;text-align:center;pointer-events:none}
#setkaCatalogDepth i{position:absolute;top:2px;bottom:2px;left:2px;width:calc(50% - 2px);border-radius:12px;background:#414047;transition:transform .18s ease;pointer-events:none}
#setkaCatalogDepth[aria-checked=true] i{transform:translateX(100%)}
#setkaCatalogDepth[aria-checked=false] span:first-child,#setkaCatalogDepth[aria-checked=true] span:nth-child(2){color:#fff}
#setkaCatalogDepth:focus-visible{outline:2px solid #a592bc;outline-offset:2px}
#libraryScreen.setka-music-open #setkaCatalogDepth,#libraryScreen.setka-music-active #setkaCatalogDepth{display:none}
#libraryScreen.setka-catalog-depth #librarySwipeArea{max-width:432px;margin-inline:auto;width:100%}
#libraryScreen.setka-catalog-depth .pattern-panel{grid-template-columns:repeat(4,minmax(0,1fr))!important}\n/* Glass is a separate optical layer, not the pattern's geometry. */
#libraryScreen.setka-catalog-depth .pattern-tile:not(.unavailable-pattern){isolation:isolate}
#libraryScreen.setka-catalog-depth .pattern-tile:not(.unavailable-pattern)::before{content:"";position:absolute;inset:3%;border-radius:50%;pointer-events:none;background:radial-gradient(ellipse at 27% 18%,rgba(235,246,255,.48),transparent 25%),radial-gradient(ellipse at 68% 83%,rgba(130,177,225,.25),transparent 34%),radial-gradient(circle at 38% 32%,#202c3b 0%,#10151e 42%,#06080d 68%,#33465e 91%,#111721 100%);border:1px solid rgba(167,187,214,.42);box-shadow:inset 0 0 8px rgba(174,203,243,.24),0 7px 5px -3px #000e,0 12px 13px -5px #8bbce94d;z-index:0}
#libraryScreen.setka-catalog-depth .pattern-tile .thumb-canvas{position:relative;z-index:1;width:78%;height:78%;border-radius:50%!important;border:0!important;background:transparent;mix-blend-mode:screen;transform:translateY(-2%);box-shadow:none!important;object-fit:contain}
#libraryScreen.setka-catalog-depth .pattern-tile:not(.unavailable-pattern)::after{inset:3%;z-index:2;pointer-events:none;border-radius:50%;background:radial-gradient(ellipse at 26% 18%,rgba(255,255,255,.65),transparent 15%),radial-gradient(ellipse at 72% 87%,rgba(175,214,255,.27),transparent 19%);box-shadow:inset 0 2px 4px rgba(239,247,255,.55),inset 0 -3px 5px #a9caff44}
#libraryScreen.setka-catalog-depth .pattern-tile .mini-heart,#libraryScreen.setka-catalog-depth .pattern-tile .recommendation-mark{z-index:3}
#libraryScreen.setka-catalog-depth .pattern-tile:not(.unavailable-pattern){background:transparent!important;border-color:transparent!important;box-shadow:none!important}
#libraryScreen.setka-catalog-depth-turn .pattern-tile .thumb-canvas,#libraryScreen.setka-catalog-depth-turn .pattern-tile:not(.unavailable-pattern)::before,#libraryScreen.setka-catalog-depth-turn .pattern-tile:not(.unavailable-pattern)::after{opacity:0!important}
#setkaCatalogDepthLayer{position:fixed;inset:0;width:100%;height:100%;z-index:143;pointer-events:none;mix-blend-mode:screen}
@media(prefers-reduced-motion:reduce){#setkaCatalogDepth i{transition:none}}
`;
document.head.appendChild(style);
const layer=document.createElement('canvas');layer.id='setkaCatalogDepthLayer';layer.hidden=true;layer.setAttribute('aria-hidden','true');document.body.appendChild(layer);
const ctx=layer.getContext('2d');
const isThumb=el=>el?.classList?.contains('thumb-canvas')&&!!el.closest('.pattern-tile');
const activePanel=()=>library.querySelector('.pattern-panel:not(.hidden-left):not(.hidden-right)');
const max=(x,y)=>Math.max(x,y);
function state(){
 button.setAttribute('aria-checked',String(enabled));
 library.classList.toggle('setka-catalog-depth',enabled);
}
function setMode(value){
 if(transition)return false;
 enabled=!!value;state();
 try{localStorage.setItem(KEY,enabled?'3d':'2d')}catch(_){}
 window.dispatchEvent(new Event('setka:catalog-depth'));
 return true;
}
button.addEventListener('click',()=>setMode(!enabled));
state();
// CSS 3D and the canvas layer use the same perspective and card pivot.
// A preview is mounted above the front surface, not extruded from its bitmap.
function project(x,y,z,pivot,axis,degrees){
 const a=degrees*RAD,c=Math.cos(a),s=Math.sin(a);
 let X=x-pivot.x,Y=y-pivot.y,Z=z;
 if(axis==='x'){const nextY=Y*c-Z*s;Z=Y*s+Z*c;Y=nextY}
 else{const nextX=X*c+Z*s;Z=-X*s+Z*c;X=nextX}
 const k=D/max(200,D-Z);
 return {x:pivot.x+X*k,y:pivot.y+Y*k,k,z:Z};
}
function poseFor(el){
 if(!enabled||!isThumb(el))return null;
 const a=transition&&transition.items.has(el)?angle*RAD:0;
 return {yaw:.4+(transition?.axis==='y'?a:0),pitch:.31+(transition?.axis==='x'?a:0)};
}
function beginTurn(axis,pivotRect){
 if(!enabled||!ctx||!library.classList.contains('active'))return false;
 endTurn();
 const panel=activePanel();if(!panel)return false;
 const bounds=panel.getBoundingClientRect(),origin=pivotRect||app.getBoundingClientRect();
 const items=new Map();
 for(const el of panel.querySelectorAll('.pattern-tile .thumb-canvas')){
  const r=el.getBoundingClientRect();
  if(r.width<4||r.height<4||r.bottom<=max(0,bounds.top)||r.top>=Math.min(innerHeight,bounds.bottom)||r.right<=0||r.left>=innerWidth)continue;
  const tile=el.closest('.pattern-tile').getBoundingClientRect();
  items.set(el,{rect:r,x:(tile.left+tile.right)/2,y:(tile.top+tile.bottom)/2,size:Math.min(tile.width,tile.height)*.94});
 }
 if(!items.size)return false;
 transition={axis,pivot:{x:(origin.left+origin.right)/2,y:(origin.top+origin.bottom)/2},items};
 const dpr=Math.min(devicePixelRatio||1,2);layer.width=Math.round(innerWidth*dpr);layer.height=Math.round(innerHeight*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
 angle=0;layer.hidden=false;library.classList.add('setka-catalog-depth-turn');draw();return true;
}
function draw(){
 if(!transition)return;
 ctx.clearRect(0,0,innerWidth,innerHeight);
 // The front mounted objects reach edge-on as volumes. Once the card turns
 // away, only their short near-edge crossover can be visible.
 const face=Math.abs(angle);
 if(face>104)return;
 const opacity=Math.min(1,max(0,(104-face)/14));
 const items=[];
 for(const [canvas,item] of transition.items){
  if(!canvas.isConnected)continue;
  const p=project(item.x,item.y,item.size*.60,transition.pivot,transition.axis,angle);
  items.push({canvas,item,p});
 }
 items.sort((a,b)=>a.p.z-b.p.z);
 for(const {canvas,item,p} of items){
  const size=item.size*p.k;
  // Render a spherical shell with its own lighting and a separate, smaller
  // camera-rendered object inside it. The rim stays round at edge-on angles.
  const r=size*.5,inside=size*(.78/.94);
  ctx.save();ctx.globalAlpha=opacity;
  const base=project(item.x,item.y,0,transition.pivot,transition.axis,angle);
  ctx.save();ctx.translate(base.x,base.y);ctx.scale(1,Math.max(.12,Math.abs(Math.cos(angle*RAD))));const glow=ctx.createRadialGradient(0,0,0,0,0,r*1.25);glow.addColorStop(0,"rgba(132,183,240,.32)");glow.addColorStop(1,"rgba(132,183,240,0)");ctx.fillStyle=glow;ctx.fillRect(-r*1.25,-r*1.25,r*2.5,r*2.5);ctx.restore();
  ctx.beginPath();ctx.arc(p.x,p.y,r,0,Math.PI*2);
  const glass=ctx.createRadialGradient(p.x-r*.37,p.y-r*.42,0,p.x,p.y,r);
  glass.addColorStop(0,'rgba(220,239,255,.48)');glass.addColorStop(.62,'rgba(8,12,19,.85)');glass.addColorStop(.91,'rgba(85,113,148,.55)');glass.addColorStop(1,'rgba(202,225,255,.36)');
  ctx.fillStyle=glass;ctx.fill();ctx.clip();
  ctx.globalCompositeOperation='screen';
  ctx.save();ctx.beginPath();ctx.arc(p.x,p.y,inside*.5,0,Math.PI*2);ctx.clip();
  ctx.drawImage(canvas,p.x-inside/2,p.y-inside/2,inside,inside);ctx.restore();
  ctx.globalCompositeOperation='source-over';ctx.beginPath();ctx.arc(p.x,p.y,r-.6,0,Math.PI*2);
  ctx.strokeStyle='rgba(184,205,235,.48)';ctx.lineWidth=1;ctx.stroke();
  ctx.beginPath();ctx.ellipse(p.x-r*.32,p.y-r*.43,r*.35,r*.13,-.6,0,Math.PI*2);
  ctx.fillStyle='rgba(245,250,255,.48)';ctx.fill();ctx.restore();
 }
}
function turn(degrees){if(!transition)return;angle=Number(degrees)||0;draw()}
function painted(el){if(!transition?.items.has(el)||queued)return;queued=requestAnimationFrame(()=>{queued=0;draw()})}
function previewBounds(el){return transition?.items.get(el)?.rect||null}
function endTurn(){
 if(queued)cancelAnimationFrame(queued);queued=0;
 if(!transition)return;
 transition=null;angle=0;layer.hidden=true;library.classList.remove('setka-catalog-depth-turn');
 // The next normal library paint uses the original camera automatically.
 requestAnimationFrame(()=>window.dispatchEvent(new Event('setka:catalog-depth')));
}
window.addEventListener('setka:view',e=>{if(e.detail?.view!=='library')endTurn()});
window.addEventListener('pagehide',endTurn);
window.addEventListener('resize',endTurn);
window.SetkaCatalogDepthV1={setMode,poseFor,beginTurn,turn,endTurn,painted,previewBounds,project,getState:()=>({enabled,angle,turning:!!transition,visible:transition?.items.size||0})};
})();
