/* SETKA original approved "ЗОЛОТОЙ МЁД · №08 / ZERO-G 3D".
   Rebuild ONE closed marching-tetrahedra isosurface for each fluid state.
   Never move individual triangles along their flat normals: it tears seams. */
(function(){
"use strict";
const HOME=[[-.52,.34,.04,.59],[.47,.32,-.18,.57],[-.35,-.48,.12,.57],[.52,-.38,.24,.52],[0,-.06,.05,.37]];
const normalize=v=>{const s=Math.hypot(v[0],v[1],v[2])||1;return[v[0]/s,v[1]/s,v[2]/s];};
const sm=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25;};
function sdf(x,y,z){
 let d=100;
 for(const p of HOME)d=sm(d,Math.hypot(x-p[0],y-p[1],z-p[2])-p[3],.23);
 return d;
}
const corners=[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]];
const tets=[[0,5,1,6],[0,1,2,6],[0,2,3,6],[0,3,7,6],[0,7,4,6],[0,4,5,6]];
// One input contract for screen and camera; coordinates in original honey units.
const limit=(v,a,b)=>Math.max(a,Math.min(b,v));
function normalizeGrip(g){
 if(!g||![g.x,g.y,g.axisX,g.axisY,g.strength].every(Number.isFinite))return null;
 const l=Math.hypot(g.axisX,g.axisY);
 if(l<1e-5||g.strength<=0)return null;
 return {x:limit(g.x,-.9,.9),y:limit(g.y,-.9,.9),axisX:g.axisX/l,axisY:g.axisY/l,strength:limit(g.strength,0,1)};
}
function gripFromLandmarks(p){
 if(!Array.isArray(p)||p.length<21||![0,4,5,8,9,12,13,16,17,20].every(i=>Number.isFinite(p[i]?.x)&&Number.isFinite(p[i]?.y)))return null;
 const distance=(a,b)=>Math.hypot(p[a].x-p[b].x,p[a].y-p[b].y);
 const palm=Math.max(distance(5,17),distance(0,9)*.85,.015);
 const pinch=limit((.93-distance(4,8)/palm)/.67,0,1);
 const curl=limit((1.12-(distance(12,9)+distance(16,13)+distance(20,17))/(3*palm))/.77,0,1);
 // Pinch and whole-hand closing both drive the same continuous deformation.
 const fist=curl>pinch+.12;
 const a=fist?p[5]:p[4],b=fist?p[17]:p[8],m=fist?p[9]:{x:(a.x+b.x)/2,y:(a.y+b.y)/2};
 let dx=a.x-b.x,dy=a.y-b.y;
 if(Math.hypot(dx,dy)<.008){dx=p[5].x-p[17].x;dy=p[5].y-p[17].y;}
 return normalizeGrip({x:(.5-m.x)*2.8,y:(.5-m.y)*2.8,axisX:dx,axisY:dy,strength:Math.max(pinch,curl*.86)});
}
function create(opts={}){
 const steps=Math.max(12,Math.min(36,Math.round(opts.steps||23)));
 const unitScale=Number.isFinite(opts.scale)?opts.scale:94;
 const zOffset=Number.isFinite(opts.zOffset)?opts.zOffset:110;
 const centers=Array.isArray(opts.centers)&&opts.centers.length===5
   ? opts.centers.map((p,i)=>[Number(p[0]),Number(p[1]),Number(p[2]),HOME[i][3]])
   : HOME;
 const time=Number.isFinite(opts.time)?opts.time:0;
 const pressing=Number.isFinite(opts.press)?opts.press:0;
 const touch=Array.isArray(opts.contact)?opts.contact:[0,0];
 const grip=normalizeGrip(opts.grip);
 // These are exactly the field/speeds from the approved chat preview #08.
 function field(x,y,z){
  if(grip){
   const dx=x-grip.x,dy=y-grip.y;
   const u=dx*grip.axisX+dy*grip.axisY,v=-dx*grip.axisY+dy*grip.axisX;
   // Inverse deformation of the continuous field: squeeze along the hand's
   // axis and displace material perpendicular to it. Fade at the grid edges.
   const edge=limit((1.48-Math.max(Math.abs(x),Math.abs(y),Math.abs(z)))/.32,0,1);
   const w=grip.strength*Math.exp(-(dx*dx+dy*dy)*.87-z*z*.45)*edge;
   const du=u*(1/(1-.42*w)-1),dv=v*(1/(1+.18*w)-1);
   x+=du*grip.axisX-dv*grip.axisY;
   y+=du*grip.axisY+dv*grip.axisX;
   z/=1+.19*w;
  }
  let d=10;
  for(const b of centers)
   d=sm(d,Math.hypot(x-b[0],y-b[1],z-b[2])-b[3],.23);
  d+=.009*Math.sin(x*7.3+y*4.1+time*.53)*Math.sin(z*6.6-y*3.4-time*.71);
  d+=pressing*.09*Math.exp(-((x-touch[0])**2+(y-touch[1])**2)*9)*Math.max(0,z+.3);
  return d;
 }
 const span=1.48, step=span*2/steps, Q=steps+1;
 const values=new Float32Array(Q*Q*Q);
 const grads=new Float32Array(values.length*3);
 const index=(i,j,k)=>i+Q*(j+Q*k);
 for(let z=0;z<=steps;z++)for(let y=0;y<=steps;y++)for(let x=0;x<=steps;x++)
  values[index(x,y,z)]=field(-span+x*step,-span+y*step,-span+z*step);
 for(let z=0;z<=steps;z++)for(let y=0;y<=steps;y++)for(let x=0;x<=steps;x++){
  const at=index(x,y,z), ix=Math.max(0,x-1),ax=Math.min(steps,x+1),iy=Math.max(0,y-1),ay=Math.min(steps,y+1),iz=Math.max(0,z-1),az=Math.min(steps,z+1);
  const n=normalize([values[index(ax,y,z)]-values[index(ix,y,z)],values[index(x,ay,z)]-values[index(x,iy,z)],values[index(x,y,az)]-values[index(x,y,iz)]]);
  grads.set(n,at*3);
 }
 const vertices=[];
 const boundsMin=[Infinity,Infinity,Infinity],boundsMax=[-Infinity,-Infinity,-Infinity];
 // The original preview used the averaged SDF gradient to shade each face;
 // positions remain shared across all cells. No vertex-normal displacement.
 function record(a,b,c){
  const n=normalize([
   a.n[0]+b.n[0]+c.n[0],
   a.n[1]+b.n[1]+c.n[1],
   a.n[2]+b.n[2]+c.n[2]
  ]);
  for(const vertex of [a,b,c]){
   const p=[vertex.p[0]*unitScale,vertex.p[1]*unitScale,vertex.p[2]*unitScale+zOffset];
   vertices.push(...p,...n);
   for(let i=0;i<3;i++){boundsMin[i]=Math.min(boundsMin[i],p[i]);boundsMax[i]=Math.max(boundsMax[i],p[i]);}
  }
 }
 for(let z=0;z<steps;z++)for(let y=0;y<steps;y++)for(let x=0;x<steps;x++){
  const pts=corners.map(c=>[-span+(x+c[0])*step,-span+(y+c[1])*step,-span+(z+c[2])*step]);
  const vals=corners.map(c=>values[index(x+c[0],y+c[1],z+c[2])]);
  if(vals.every(v=>v>=0)||vals.every(v=>v<0))continue;
  const normals=corners.map(c=>Array.from(grads.slice(index(x+c[0],y+c[1],z+c[2])*3,index(x+c[0],y+c[1],z+c[2])*3+3)));
  function edge(a,b){
   const w=Math.max(0,Math.min(1,vals[a]/(vals[a]-vals[b])));
   return {p:pts[a].map((q,j)=>q+(pts[b][j]-q)*w),n:normalize(normals[a].map((q,j)=>q+(normals[b][j]-q)*w))};
  }
  for(const tet of tets){
   const inside=tet.filter(i=>vals[i]<0),outside=tet.filter(i=>vals[i]>=0);
   if(inside.length===0||outside.length===0)continue;
   if(inside.length===1||outside.length===1){
    const pole=(inside.length===1?inside:outside)[0],others=inside.length===1?outside:inside;
    record(edge(pole,others[0]),edge(pole,others[1]),edge(pole,others[2]));
   }else{
    const a=inside[0],b=inside[1],c=outside[0],d=outside[1];
    const p=edge(a,c),q=edge(a,d),r=edge(b,c),s=edge(b,d);
    record(p,q,r);record(q,s,r);
   }
  }
 }
 return {vertices:new Float32Array(vertices),triangleCount:vertices.length/18,bounds:{min:boundsMin,max:boundsMax},homes:HOME.map(p=>p.slice()),time,fieldMode:"live-rebuilt-isosurface"};
}
const api=Object.freeze({create,sdf,normalizeGrip,gripFromLandmarks,homes:HOME.map(p=>p.slice()),material:"golden-honey-08",geometry:"marching-tetrahedra-smooth-union"});
if(typeof window!=="undefined")window.SETKA_METABALL_MESH=api;
if(typeof module!=="undefined"&&module.exports)module.exports=api;
})();