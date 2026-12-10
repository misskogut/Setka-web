/* SETKA mood miniatures. The original #08 geometry stays in
 * setka-metaball-mesh-v1.js; its original gold shader is reused below.
 * One small offscreen renderer, one cached rest pose, five face overlays.
 * Only the selected live Today face can advance the fluid simulation. */
(function(){
"use strict";
const mesh=window.SETKA_METABALL_MESH;
if(!mesh)return;
const SIZE=128,ZOOM=1.27,STEPS=14,FRAME_MS=100,HOME=mesh.homes.map(h=>h.slice(0,3));
const VERT="precision highp float;attribute vec3 aPosition,aNormal;varying vec3 vN;varying float vAngle;void main(){vN=aNormal;vAngle=aPosition.x*5.+aPosition.y*7.;gl_Position=vec4(aPosition.xy/"+ZOOM+",-aPosition.z*.5,1.);}";
const FRAG="precision highp float;\nvarying vec3 vN;varying float vAngle;uniform float uTime;\nvoid main(){\n vec3 n=normalize(vN);\n vec3 light=normalize(vec3(-.52,.77,.95));\n vec3 specLight=normalize(vec3(-.30,.42,1.19));\n float lam=max(dot(n,light),0.);\n float rim=pow(1.-abs(n.z),2.4);\n float spec=pow(max(dot(n,specLight),0.),27.);\n float env=pow(abs(sin((n.x*.71+n.y*.23+n.z*.37)*10.8+uTime*.33)),13.)\n          +.38*pow(abs(sin((n.x*1.2+n.z*.13)*3.9+2.)),12.);\n float flick=.16*max(0.,sin(vAngle+uTime*.39));\n vec3 rgb=vec3(87.+127.*lam+115.*env+40.*spec+flick*30.,\n               37.+104.*lam+86.*env+37.*spec+flick*18.,\n               4.+45.*lam+28.*env+20.*spec+flick*4.);\n gl_FragColor=vec4(clamp(rgb/255.,0.,1.),1.);\n}";
let source=null,gl=null,prog=null,buffer=null,rest=null,rendered=null,root=null,buttons=[],selected=null,liveKey=null,observer=null,loop=0,last=0,lastMesh=0,phase=0,movers=null,blocked=false,meshBuilds=0,liveBuilds=0,reduceMotion=window.matchMedia?.("(prefers-reduced-motion: reduce)");
function makeCanvas(){const c=document.createElement("canvas");c.width=c.height=SIZE;return c}
function shader(type,code){const sh=gl.createShader(type);gl.shaderSource(sh,code);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS)){const msg=gl.getShaderInfoLog(sh);gl.deleteShader(sh);throw Error(msg)}return sh}
function setup(){
 if(rest)return true;
 if(blocked)return false;
 try{
  source=makeCanvas();gl=source.getContext("webgl",{alpha:true,depth:true,antialias:true,premultipliedAlpha:true,preserveDrawingBuffer:true,powerPreference:"low-power"});
  if(!gl)throw Error("WebGL unavailable");
  const v=shader(gl.VERTEX_SHADER,VERT),f=shader(gl.FRAGMENT_SHADER,FRAG);
  prog=gl.createProgram();gl.attachShader(prog,v);gl.attachShader(prog,f);gl.linkProgram(prog);gl.deleteShader(v);gl.deleteShader(f);
  if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
  buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.useProgram(prog);
  for(const [name,offset] of [["aPosition",0],["aNormal",12]]){const a=gl.getAttribLocation(prog,name);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,24,offset)}
  gl.viewport(0,0,SIZE,SIZE);gl.clearColor(0,0,0,0);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
  source.addEventListener("webglcontextlost",e=>{e.preventDefault();blocked=true;stop();restoreEmoji();rest=null});
  const cache=makeCanvas(),frame=makeCanvas();renderMesh(0,HOME);cache.getContext("2d").drawImage(source,0,0);rest=cache;rendered=frame;
  return true;
 }catch(e){blocked=true;stop();console.warn("[SETKA mood preview] native emoji fallback",e);return false}
}
function renderMesh(t,centers){
 const m=mesh.create({steps:STEPS,scale:1,zOffset:0,time:t,centers});meshBuilds++;
 gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,m.vertices,gl.DYNAMIC_DRAW);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 gl.uniform1f(gl.getUniformLocation(prog,"uTime"),t);gl.drawArrays(gl.TRIANGLES,0,m.vertices.length/6);
}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function resetSimulation(){
 // Deterministic identical start; subsequent drift follows the logo's
 // original zero-gravity force, spring, drag and bounds at mini scale.
 let seed=608;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const random=(a,b)=>a+(b-a)*rnd();
 movers=HOME.map(h=>({home:h.slice(),p:h.slice(),v:[random(-.13,.13),random(-.13,.13),random(-.13,.13)],target:h.slice(),timer:random(.35,.9)}));
 movers.random=random;phase=0;last=0;lastMesh=0;
}
function advance(dt){
 phase+=dt;const random=movers.random;
 for(const b of movers){
  b.timer-=dt;if(b.timer<=0){b.timer=random(.28,.85);const amplitude=.19*1.5;b.target=b.home.map((x,i)=>x+random(-amplitude*(i===2?.82:1),amplitude*(i===2?.82:1)))}
  for(let i=0;i<3;i++){
   const force=(b.target[i]-b.p[i])*2.35+(b.home[i]-b.p[i])*.48+random(-.50,.50)*1.5;
   b.v[i]=clamp((b.v[i]+force*dt)*Math.exp(-.83*dt),-.43,.43);b.p[i]+=b.v[i]*dt;
   const limit=i===2?.22:.27;b.p[i]=clamp(b.p[i],b.home[i]-limit,b.home[i]+limit);if(Math.abs(b.p[i]-b.home[i])>=limit-.0001)b.v[i]*=-.32;
  }
 }
}
function line(ctx,draw){ctx.beginPath();draw(ctx);ctx.stroke()}
function oval(ctx,x,y,rx,ry,fill){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill()}
function face(ctx,value,live){
 // Expression only: no separate yellow circle. The center and scale are
 // anchored to the live lobes so the facial layer follows the deformation.
 const unit=SIZE/(2*ZOOM),p=live&&movers?movers[4].p:HOME[4];
 const dx=(p[0]-HOME[4][0])*unit*.75,dy=-(p[1]-HOME[4][1])*unit*.75;
 const span=live&&movers?((movers[1].p[0]+movers[3].p[0]-movers[0].p[0]-movers[2].p[0])-(HOME[1][0]+HOME[3][0]-HOME[0][0]-HOME[2][0])):0;
 const tilt=live&&movers?clamp((movers[1].p[1]-movers[0].p[1]-(HOME[1][1]-HOME[0][1]))*.25,-.12,.12):0;
 ctx.save();ctx.translate(SIZE*.49+dx,SIZE*.47+dy);ctx.rotate(-tilt);ctx.scale(.90*clamp(1+span*.13,.9,1.1),.90*clamp(1-span*.08,.93,1.07));
 const ink="#382006";ctx.strokeStyle=ink;ctx.lineWidth=4.7;ctx.lineCap="round";ctx.lineJoin="round";
 if(value===1){
  line(ctx,c=>{c.moveTo(-17,-11);c.lineTo(-8,-5);c.lineTo(-17,1);c.moveTo(17,-11);c.lineTo(8,-5);c.lineTo(17,1)});
  line(ctx,c=>{c.moveTo(-13,17);c.bezierCurveTo(-10,10,-7,10,-4,13);c.quadraticCurveTo(0,7,4,13);c.bezierCurveTo(7,10,10,10,13,17)});
 }else if(value===5){
  line(ctx,c=>{c.moveTo(-18,-4);c.quadraticCurveTo(-13,-13,-8,-4);c.moveTo(8,-4);c.quadraticCurveTo(13,-13,18,-4)});
  ctx.beginPath();ctx.moveTo(-16,7);ctx.quadraticCurveTo(0,11,16,7);ctx.quadraticCurveTo(13,24,0,25);ctx.quadraticCurveTo(-13,24,-16,7);ctx.fillStyle=ink;ctx.fill();
  ctx.beginPath();ctx.moveTo(-12,9);ctx.quadraticCurveTo(0,12,12,9);ctx.lineTo(10,14);ctx.quadraticCurveTo(0,17,-10,14);ctx.closePath();ctx.fillStyle="#fff8e8";ctx.fill();
 }else{
  oval(ctx,-13,-5,4.2,4.8,ink);oval(ctx,13,-5,4.2,4.8,ink);
  if(value===2)line(ctx,c=>{c.moveTo(-10,17);c.quadraticCurveTo(0,6,10,17)});
  else if(value===3)line(ctx,c=>{c.moveTo(-8,13);c.lineTo(8,13)});
  else line(ctx,c=>{c.moveTo(-12,9);c.quadraticCurveTo(0,24,12,9)});
 }
 ctx.restore();
}
function draw(btn,live=false){
 const canvas=btn?.querySelector("canvas.st-day-squish-face");if(!canvas||!rest)return;
 const ctx=canvas.getContext("2d");ctx.clearRect(0,0,SIZE,SIZE);ctx.drawImage(live?rendered:rest,0,0);face(ctx,Number(btn.dataset.value),live);
}
function restoreEmoji(){for(const b of buttons){const fallback=b.querySelector(".st-day-native-face");if(fallback)fallback.hidden=false;b.querySelector("canvas.st-day-squish-face")?.remove()}}
function stop(){if(loop)cancelAnimationFrame(loop);loop=0;last=0}
function visible(){
 if(!root?.isConnected||document.hidden||blocked||reduceMotion?.matches)return false;
 const layer=root.closest("#st34Layer");if(layer?.classList.contains("hidden")||layer?.hidden)return false;
 const r=root.getBoundingClientRect();return r.width>0&&r.height>0&&r.bottom>0&&r.top<window.innerHeight;
}
let activeId=null;
function activeButton(){return buttons.find(b=>activeId!==null?b.dataset.moodId===activeId:Number(b.dataset.value)===selected)}
const contextFaces=new Map();
 let contextObserver=null;
 function activeContextFaces(){
  const out=[];
  for(const [canvas,value] of contextFaces){if(!canvas.isConnected){contextObserver?.unobserve(canvas);contextFaces.delete(canvas);continue}
   const r=canvas.getBoundingClientRect(),layer=canvas.closest("#st34Layer"),scroll=canvas.closest("#stNotesFeed")?.closest(".st-wrap");
   if(layer?.classList.contains("hidden")||layer?.hidden||!r.width||!r.height||r.bottom<=0||r.top>=innerHeight)continue;
   if(scroll){const bounds=scroll.getBoundingClientRect();if(r.bottom<=bounds.top||r.top>=bounds.bottom)continue}
   out.push([canvas,value])
  }return out
 }
 function contextVisible(){return !document.hidden&&!blocked&&!reduceMotion?.matches&&activeContextFaces().length>0}
 function drawContextFaces(){for(const [canvas,value] of activeContextFaces()){const c=canvas.getContext("2d");c.clearRect(0,0,SIZE,SIZE);c.drawImage(rendered,0,0);face(c,value,true)}}
 function registerLiveFace(canvas,value){
  if(!canvas||![1,2,3,4,5].includes(value)||!setup())return;
  contextFaces.set(canvas,value);
  if(typeof IntersectionObserver==="function"){contextObserver??=new IntersectionObserver(()=>wake());contextObserver.observe(canvas)}
  if(!movers)resetSimulation();requestAnimationFrame(wake)
 }
 function tick(now){
 loop=0;const todayLive=visible()&&liveKey&&activeButton();if(!todayLive&&!contextVisible())return;
 const dt=last?Math.min(.05,(now-last)/1000):.016;last=now;advance(dt);
 if(!lastMesh||now-lastMesh>=FRAME_MS){
  try{renderMesh(phase,movers.map(m=>m.p));liveBuilds++;const ctx=rendered.getContext("2d");ctx.clearRect(0,0,SIZE,SIZE);ctx.drawImage(source,0,0);if(todayLive)draw(activeButton(),true);drawContextFaces();lastMesh=now}
  catch(e){blocked=true;stop();restoreEmoji();console.warn("[SETKA mood preview] live frame failed",e);return}
 }
 loop=requestAnimationFrame(tick);
}
function wake(){if(!loop&&((liveKey&&visible())||contextVisible())){if(!movers)resetSimulation();last=0;loop=requestAnimationFrame(tick)}}
function update(nextRoot,value,options={}){
 const nextSelected=Number.isInteger(value)&&value>=1&&value<=5?value:null;
 const nextId=options.activeId==null?null:String(options.activeId);
 const key=options.live===true&&nextSelected!==null?String(options.day||"")+":"+(nextId??nextSelected):null;
 const rootChanged=root!==nextRoot,changed=key!==liveKey;
 if(rootChanged||changed)stop();
 if(rootChanged){
  observer?.disconnect();root=nextRoot;buttons=[...root.querySelectorAll("button[data-value]")];
  if(!setup())return;
  for(const b of buttons){const fallback=b.querySelector(".st-day-native-face");const canvas=b.querySelector("canvas.st-day-squish-face")||makeCanvas();canvas.className="st-day-squish-face";canvas.setAttribute("aria-hidden","true");b.append(canvas);if(fallback)fallback.hidden=true;draw(b)}
  if(typeof IntersectionObserver==="function"){observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting))wake();else stop()});observer.observe(root)}
 }else if(changed&&!options.freezePrevious){for(const b of buttons)draw(b)}
 selected=nextSelected;activeId=nextId;liveKey=key;
 if(changed&&key)resetSimulation();
 if(rootChanged&&!changed&&key&&movers&&lastMesh)draw(activeButton(),true);
 if(key)wake();
}
document.addEventListener("visibilitychange",()=>{if(document.hidden)stop();else wake()});
window.addEventListener("setka:overlay-visibility",e=>{if(e.detail?.visible===false)stop();else wake()});
window.addEventListener("scroll",()=>{wake()},{passive:true,capture:true});
reduceMotion?.addEventListener?.("change",()=>{if(reduceMotion.matches){stop();draw(activeButton())}else wake()});
window.SETKA_MOOD_SQUISH=Object.freeze({update,registerLiveFace,staticFace(value){if(![1,2,3,4,5].includes(value)||!setup())return null;const canvas=makeCanvas(),ctx=canvas.getContext('2d');ctx.drawImage(rest,0,0);face(ctx,value,false);return canvas},getInfo:()=>({active:!!loop,selected,liveKey,meshBuilds,liveBuilds,sharedGeometry:mesh.geometry,material:mesh.material,staticPoseCached:!!rest,previewPixels:SIZE*SIZE,steps:STEPS,liveFrameMs:FRAME_MS,renderers:gl?1:0,blocked})});
})();