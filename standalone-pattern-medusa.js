/* SETKA_PATTERN_DESCRIPTOR
{
  "id": "medusa",
  "title": "Медузы · Medusa",
  "version": 2,
  "introducedAt": "2026-11-03T21:47:43.000Z",
  "schemaVersion": 2,
  "legacyVersions": [1],
  "module": "standalone-pattern-medusa.js",
  "colorModes": 9,
  "palettes": [
    [255,255,255], [80,242,221], [98,139,255],
    [195,140,255], [255,131,187], [255,209,118],
    [255,255,255], [255,255,255], [255,255,255]
  ],
  "defaults": {
    "patternId": "medusa",
    "medusaCount": 3,
    "tentacleCount": 10,
    "tentacleLength": 50,
    "speed": 0.35,
    "sizeFactor": 1,
    "swayStrength": 1,
    "seed": 2011,
    "dragIndex": -1,
    "dragX": 300,
    "dragY": 300,
    "dragFrame": 0,
    "dragReleaseFrame": 0,
    "dragOffsetX": 0,
    "dragOffsetY": 0,
    "dragActive": false,
    "colorModeIndex": 0
  },
  "controls": [
    ["Количество медуз", "medusaCount", 1, 30, 1, "Ползунок", 0],
    ["Щупальца", "tentacleCount", 6, 16, 1, "Ползунок", 0],
    ["Длина щупалец", "tentacleLength", 20, 70, 1, "Ползунок", 0],
    ["Скорость плавания", "speed", 0.05, 2, 0.05, "Ползунок", 0],
    ["Размер медузы", "sizeFactor", 0.5, 2, 0.01, "Ползунок", 0],
    ["Колебание щупалец", "swayStrength", 0.2, 2, 0.01, "Ползунок", 0]
  ],
  "schema": {
    "seed": {"type":"number","min":0,"max":4294967295,"integer":true},
    "dragIndex":{"type":"number","min":-1,"max":29,"integer":true},
    "dragX":{"type":"number","min":0,"max":600},
    "dragY":{"type":"number","min":0,"max":600},
    "dragFrame":{"type":"number","min":0,"max":1000000000},
    "dragReleaseFrame":{"type":"number","min":0,"max":1000000000},
    "dragOffsetX":{"type":"number","min":-600,"max":600},
    "dragOffsetY":{"type":"number","min":-600,"max":600},
    "dragActive":{"type":"boolean"}
  },
  "keyFields": ["medusaCount","tentacleCount","tentacleLength","speed","sizeFactor","swayStrength","seed","dragIndex","dragX","dragY","dragFrame","dragReleaseFrame","dragOffsetX","dragOffsetY","dragActive","colorModeIndex"]
}
END_SETKA_PATTERN_DESCRIPTOR */
/*
 * Medusa, Denis Hovart, 2011 — CC BY 2.0.
 * https://creativecommons.org/licenses/by/2.0/
 * Processing / PVector / Penner physics adapted to deterministic SETKA Canvas 2D.
 * All bodies are seeded independently: adding a 4th–30th medusa leaves the
 * trajectories and tentacles of the original three unchanged.
 */
(()=>{
"use strict";
if(typeof window!=="object"||typeof document!=="object")return;
const registry=window.SetkaPatternRegistryV1;
const id=document.currentScript?.dataset.patternId;
if(!id||!registry?.has(id))return;
const TAU=Math.PI*2,SPACE=3,HEAD=12,PART_SIZE=10;
const palettes=registry.get(id).palettes;
const states=new WeakMap();
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
function hash(n){
 n=Math.imul(n^(n>>>16),0x7feb352d);
 n=Math.imul(n^(n>>>15),0x846ca68b);
 return ((n^(n>>>16))>>>0)/4294967296;
}
function rnd(seed,index,salt){return hash((seed^Math.imul(index+1,0x9e3779b1)^salt)>>>0)}
function expo(t,d){
 if(t<=0)return 0;
 if(t>=d)return 1;
 const n=t/(d/2);
 return n<1?.5*Math.pow(2,10*(n-1)):.5*(-Math.pow(2,-10*(n-1))+2);
}
function newCreature(index,c,spatial=false){
 const seed=c.seed>>>0;
 const x=rnd(seed,index,0x12481bcb)*600;
 const y=rnd(seed,index,0x3b7c33ee)*300;
  const body={
  index,seed,spatial,paths:[],pathEnd:0,lastX:x,lastY:y,
  distance:190+140*rnd(seed,index,0x478d3711),
  arms:[],len:c.tentacleLength
 };
 const arms=c.tentacleCount,len=c.tentacleLength;
 for(let a=0;a<arms;a++){
  const angle=a*TAU/arms;
  if(spatial){body.arms.push(new Float32Array(len*3));continue}
  const coords=new Float32Array(len*2);
  const px=x+Math.cos(angle)*HEAD/2,py=y+Math.sin(angle)*HEAD/2;
  for(let k=0;k<len;k++){coords[k*2]=px+SPACE*k*Math.cos(angle);coords[k*2+1]=py+SPACE*k*Math.sin(angle);}
  body.arms.push(coords);
 }
 return body;
}
// Deterministic rest -> swim cycles. Tentacles keep stepping at 60 Hz.
function restFrames(speed,initial,index,seed){
 if(initial)return Math.max(1,Math.round(60*(.15+.65*rnd(seed,index,0x1494a7f1))));
 return Math.max(1,Math.round(60*clamp(.9+.65/speed,.8,14)));
}
function pathThrough(b,t,c){
 const speed=clamp(c.speed,.05,2);
 while(b.pathEnd<=t){
  const ordinal=b.paths.length/2;
  const n=Math.imul(ordinal+1,0x85ebca6b)^Math.imul(b.index+1,0x27d4eb2d)^b.seed;
  const rest=restFrames(speed,ordinal===0,b.index,b.seed);
  b.paths.push({kind:"rest",start:b.pathEnd,duration:rest,x:b.lastX,y:b.lastY,dx:0,dy:0});
  b.pathEnd+=rest;
  const swim=Math.max(1,Math.round(60*(.95+.6*hash(n^0x3912cc1d))/speed));
  const ang=TAU*hash(n^0x42a7d9e7);
  let dx=Math.cos(ang)*b.distance,dy=Math.sin(ang)*b.distance;
  if(b.lastX+dx>575)dx=-Math.abs(dx);else if(b.lastX+dx<25)dx=Math.abs(dx);
  if(b.lastY+dy>575)dy=-Math.abs(dy);else if(b.lastY+dy<25)dy=Math.abs(dy);
  b.paths.push({kind:"swim",start:b.pathEnd,duration:swim,x:b.lastX,y:b.lastY,dx,dy});
  b.lastX+=dx;b.lastY+=dy;b.pathEnd+=swim;
 }
}
function positionAt(b,t,c){
 pathThrough(b,t,c);
 // Segment search is small for gameplay; binary search also covers long
 // sessions opened directly from an immutable note/replay snapshot.
 let left=0,right=b.paths.length-1;
 while(left<right){
  const mid=(left+right+1)>>1;
  if(b.paths[mid].start<=t)left=mid;else right=mid-1;
 }
 const p=b.paths[left],factor=p.kind==="rest"?0:expo(t-p.start,p.duration);
 const head={x:p.x+factor*p.dx,y:p.y+factor*p.dy};
 if(b.spatial){
  const depth=i=>360*(rnd(b.seed,b.index,Math.imul(i+1,0x53e9a117))-.5);
  const i=left>>1,z=depth(i);
  head.z=z+(depth(i+1)-z)*factor;
 }
 return head;
}
// Match the approved source: animate every tentacle from the PREVIOUS
// head location, then advance the body. The one-frame spatial lag creates
// the trailing wake and prevents reorienting the whole arm fan each tick.
function headAt(b,frame,c){
 const base=positionAt(b,frame,c);
 if(b.index!==c.dragIndex)return base;
 if(c.dragActive&&frame>=c.dragFrame)return {...base,x:c.dragX,y:c.dragY};
 if(!c.dragActive&&c.dragReleaseFrame>0&&frame>=c.dragReleaseFrame){
  const fade=Math.max(0,1-(frame-c.dragReleaseFrame)/180);
  return {...base,x:base.x+c.dragOffsetX*fade,y:base.y+c.dragOffsetY*fade};
 }
 return base;
}
// The camera never enters the solver. Roots surround the head, and the
// trailing links keep the same rest length in all three dimensions.
function stepSpatial(b,frame,c,init=false){
 const head=headAt(b,Math.max(0,frame-1),c);
 const n=b.arms.length;
 const drift=(.055*Math.sin(frame*.017+b.index*.77)+.032*Math.sin(frame*.039+b.index))*c.swayStrength;
 for(let a=0;a<n;a++){
  const angle=a*TAU/n+drift;
  const elevation=.66*Math.sin(2*angle+.8*b.index+.4)+drift;
  const dx=Math.cos(angle)*Math.cos(elevation),dy=Math.sin(angle)*Math.cos(elevation),dz=Math.sin(elevation);
  const p=b.arms[a];
  for(let k=0;k<(init?b.len:2);k++){
   const r=HEAD*c.sizeFactor/2+SPACE*k;
   p[3*k]=head.x+dx*r;p[3*k+1]=head.y+dy*r;p[3*k+2]=head.z+dz*r;
  }
  for(let o=6;!init&&o<p.length;o+=3){
   let x=p[o]-p[o-6],y=p[o+1]-p[o-5],z=p[o+2]-p[o-4];
   if(x*x+y*y+z*z<1e-12){x=dx;y=dy;z=dz}
   const s=SPACE/Math.sqrt(x*x+y*y+z*z);
   p[o]=p[o-3]+x*s;p[o+1]=p[o-2]+y*s;p[o+2]=p[o-1]+z*s;
  }
 }
}
function renderSpatial(view,w,h,c,target){
 const ctx=view.ctx,scale=Math.min(w,h)/600;
 const state=stateFor(ctx,c,target,true);
 view.native=view.managed=true;
 const cy=Math.cos(view.yaw),sy=Math.sin(view.yaw),cx=Math.cos(view.pitch),sx=Math.sin(view.pitch);
 const mode=clamp(Math.round(c.colorModeIndex),0,8);
 // Each style moves the entire swimmer together. Only the travelling
 // pulse changes bead sizes along individual arms.
 const school=state.bodies.map(b=>{
  const head=headAt(b,Math.max(0,target-1),c);
  const x=head.x-300,y=head.y-300,r=Math.hypot(x,y,head.z)/300;
  const e=view.flow(r,r),[X,Y]=view.applyFlow(x,y,e,300),Z=head.z+300*e.dz;
  return {b,ox:X-head.x,oy:Y-head.y,oz:Z-head.z,depth:Y*sx+(Z*cy-X*sy)*cx};
 }).sort((a,b)=>a.depth-b.depth);
 ctx.save();
 ctx.fillStyle='#000';ctx.fillRect(0,0,w,h);
 ctx.translate(w/2,h/2);ctx.scale(scale,scale);
 ctx.lineWidth=1.25;ctx.lineCap='round';ctx.lineJoin='round';
 for(const {b,ox,oy,oz} of school){
  for(let j=b.len-1;j>=0;j--){
   const u=j/b.len;
   const size=PART_SIZE*c.sizeFactor*(1-u)*(view.motion===6?view.flow(u,u).size:1);
   if(size*scale<.42)continue;
   ctx.fillStyle=color(mode,b.index,1-u,target);
   ctx.beginPath();
   for(const p of b.arms){
    const x=p[3*j]+ox,y=p[3*j+1]+oy,z=p[3*j+2]+oz;
    const d=z*cy-x*sy,depth=y*sx+d*cx;
    const k=.86/(1-depth/1450);
    const X=(x*cy+z*sy)*k,Y=(y*cx-d*sx)*k,r=size*k/2;
    if(view.custom)view.mark(X,Y,r,target/60);
    else{ctx.moveTo(X+r,Y);ctx.arc(X,Y,r,0,TAU)}
   }
   if(view.custom){ctx.strokeStyle=ctx.fillStyle;ctx.stroke()}else ctx.fill();
  }
 }
 ctx.restore();
}
function stepBody(b,frame,c){
 if(b.spatial)return stepSpatial(b,frame,c);
 const head=headAt(b,Math.max(0,frame-1),c);
 const n=b.arms.length;
 // The source drifts angularly by tiny stochastic increments. A seeded
 // smooth drift avoids non-reproducible random() calls between snapshots.
 const drift=(.055*Math.sin(frame*.017+b.index*.77)+.032*Math.sin(frame*.039+b.index))*c.swayStrength;
 for(let a=0;a<n;a++){
  const angle=a*TAU/n+drift;
  const px=head.x+Math.cos(angle)*HEAD*c.sizeFactor/2,py=head.y+Math.sin(angle)*HEAD*c.sizeFactor/2;
  const p=b.arms[a];
  p[0]=px;p[1]=py;
  p[2]=px+SPACE*Math.cos(angle);p[3]=py+SPACE*Math.sin(angle);
  for(let k=2;k<b.len;k++){
   const o=k*2,prev=o-2,previousTwo=o-4;
   const vx=p[o]-p[previousTwo],vy=p[o+1]-p[previousTwo+1];
   const inv=SPACE/(Math.hypot(vx,vy)||1);
   p[o]=p[prev]+vx*inv;p[o+1]=p[prev+1]+vy*inv;
  }
 }
}
function warm(body,target,c){
 // A direct-open note may seek thousands of frames forward: reconstruct
 // head path analytically, then warm all physical tentacle links locally.
 // Live playback steps every frame without dropping any intermediate states.
 const begin=Math.max(0,target-220);
 if(body.spatial)stepSpatial(body,begin,c,true);
 else if(begin){
  const head=positionAt(body,begin,c);
  for(let a=0;a<body.arms.length;a++){
   const angle=a*TAU/body.arms.length,coords=body.arms[a];
   const px=head.x+Math.cos(angle)*HEAD*c.sizeFactor/2,py=head.y+Math.sin(angle)*HEAD*c.sizeFactor/2;
   for(let k=0;k<body.len;k++){
    const o=k*2;
    coords[o]=px+SPACE*k*Math.cos(angle);
    coords[o+1]=py+SPACE*k*Math.sin(angle);
   }
  }
 }
 for(let k=begin;k<=target;k++)stepBody(body,k,c);
}
function stateFor(ctx,c,target,spatial=false){
 const signature=[spatial,c.seed,c.tentacleCount,c.tentacleLength,c.speed].join("|");
 let s=states.get(ctx);
 if(!s||s.signature!==signature||s.frame>target||target-s.frame>500){
  s={signature,frame:target,bodies:[]};
  for(let i=0;i<c.medusaCount;i++){
   const b=newCreature(i,c,spatial);
   warm(b,target,c);
   s.bodies.push(b);
  }
  states.set(ctx,s);
  return s;
 }
 // Adding one or many medusae retains all old trajectories in-place.
 while(s.bodies.length<c.medusaCount){
  const b=newCreature(s.bodies.length,c,spatial);
  warm(b,s.frame,c);
  s.bodies.push(b);
 }
 if(s.bodies.length>c.medusaCount)s.bodies.length=c.medusaCount;
 for(let k=s.frame+1;k<=target;k++)for(const b of s.bodies)stepBody(b,k,c);
 s.frame=target;
 return s;
}
function color(mode,index,alpha,frame){
 if(mode<6){
  const [r,g,b]=palettes[mode];
  return "rgba("+r+","+g+","+b+","+alpha.toFixed(4)+")";
 }
 const hue=(mode===6?index*41+frame*.16:
            mode===7?index*49+frame*.05:index*69+frame*.47)%360;
 const sat=mode===7?68:mode===8?100:94;
 const light=mode===7?78:mode===8?63:71;
 return "hsla("+hue+","+sat+"%,"+light+"%,"+alpha.toFixed(4)+")";
}
function render(ctx,width,height,c,frame,preview=false){
 const w=Math.max(1,width),h=Math.max(1,height);
 // Physics stays at 60 Hz. Speed controls swim and rest durations instead.
 const target=Math.max(0,Math.floor(Math.max(0,Number(frame)||0)));
 if(ctx.setkaView?.space)return renderSpatial(ctx.setkaView,w,h,c,target);
 const state=stateFor(ctx,c,target);
 const scale=Math.min(w,h)/600;
 const mode=clamp(Math.round(c.colorModeIndex),0,8);
 const skip=preview&&scale<.48&&state.bodies.length>12?2:1;
 ctx.save();
 ctx.fillStyle="#000";ctx.fillRect(0,0,w,h);
 ctx.translate(w/2,h/2);ctx.scale(scale,scale);ctx.translate(-300,-300);
 for(let i=0;i<state.bodies.length;i++){
  const b=state.bodies[i],len=b.len;
  for(let j=len-1;j>=0;j-=skip){
   const size=PART_SIZE*c.sizeFactor*(len-j)/len;
   if(size*scale<.42)continue;
   ctx.fillStyle=color(mode,i,1-j/len,target);
   ctx.beginPath();
   for(const p of b.arms){
    const x=p[j*2],y=p[j*2+1],r=size/2;
    ctx.moveTo(x+r,y);
    ctx.arc(x,y,r,0,TAU);
   }
   ctx.fill();
  }
 }
 ctx.restore();
}
// The generic pointer pipeline supplies start / move / end for all
// interaction-enabled packages. This reducer has no host-specific IDs.
function interact(c,e){
 if(e?.type==="patch")return {...c,...(e.patch||{})};
 if(e?.type!=="gesture"||e.fingers!==1)return c;
 const w=Math.max(1,Number(e.width)||600),h=Math.max(1,Number(e.height)||600),scale=Math.min(w,h)/600;
 const x=clamp(300+(Number(e.x)-w/2)/scale,0,600);
 const y=clamp(300+(Number(e.y)-h/2)/scale,0,600);
 if(!Number.isFinite(x)||!Number.isFinite(y))return c;
 const frame=Math.max(0,Math.floor(Number(e.frame)||0));
 if(e.phase==="start"){
  let nearest=-1,best=(85*c.sizeFactor)**2;
  for(let i=0;i<c.medusaCount;i++){
   const p=headAt(newCreature(i,c),frame,c);
   const d=(p.x-x)**2+(p.y-y)**2;
   if(d<best){best=d;nearest=i;}
  }
  return {...c,dragIndex:nearest,dragActive:false,dragX:x,dragY:y,dragFrame:frame};
 }
 if(e.phase==="move"){
  // A swipe that starts off a creature does not change settings.
  if(c.dragIndex<0)return c;
  return {...c,dragActive:true,dragX:x,dragY:y};
 }
 if(e.phase==="end"){
  if(c.dragIndex<0||!c.dragActive)return {...c,dragIndex:-1,dragActive:false};
  const p=positionAt(newCreature(c.dragIndex,c),frame,c);
  return {...c,dragActive:false,dragReleaseFrame:frame,
   dragOffsetX:clamp(c.dragX-p.x,-600,600),
   dragOffsetY:clamp(c.dragY-p.y,-600,600)};
 }
 return c;
}
registry.bindInteraction(id,interact);
registry.bindRenderer(id,render);
})();