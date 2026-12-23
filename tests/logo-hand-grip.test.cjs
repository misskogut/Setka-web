const assert=require("node:assert/strict");
const M=require("../experiments/setka-metaball-mesh-v1.js");
const base=M.create({time:0});
const off=M.create({time:0,grip:{x:0,y:0,axisX:1,axisY:0,strength:0}});
assert.deepEqual(base.vertices,off.vertices);
const x=M.create({time:0,grip:{x:0,y:0,axisX:1,axisY:0,strength:1}});
const y=M.create({time:0,grip:{x:0,y:0,axisX:0,axisY:1,strength:1}});
const half=M.create({time:0,grip:{x:0,y:0,axisX:1,axisY:0,strength:.5}});
const width=(m,a)=>m.bounds.max[a]-m.bounds.min[a];
assert(width(x,0)<width(half,0)&&width(half,0)<width(base,0));
assert(width(y,1)<width(base,1)&&width(x,1)>width(y,1));
assert(width(x,2)>width(base,2));
for(const m of [x,y,half]){
 assert(m.triangleCount>1000);assert(m.vertices.every(Number.isFinite));
 for(let i=0;i<3;i++){let offset=i===2?110:0;assert(m.bounds.min[i]>offset-1.48*94&&m.bounds.max[i]<offset+1.48*94);}
 // Each edge of the closed triangular surface occurs exactly twice.
 const counts=new Map();for(let i=0;i<m.vertices.length;i+=18){
 const p=[0,6,12].map(j=>Array.from(m.vertices.slice(i+j,i+j+3)).map(v=>Math.round(v*1e4)).join(","));
 for(let j=0;j<3;j++){const k=[p[j],p[(j+1)%3]].sort().join("|");counts.set(k,(counts.get(k)||0)+1);}
 }assert([...counts.values()].every(n=>n===2),"watertight mesh");
}
const p=Array.from({length:21},()=>({x:.5,y:.5}));
Object.assign(p,{0:{x:.5,y:.72},4:{x:.42,y:.43},5:{x:.43,y:.53},8:{x:.43,y:.43},9:{x:.5,y:.5},12:{x:.51,y:.22},13:{x:.55,y:.52},16:{x:.56,y:.22},17:{x:.60,y:.56},20:{x:.62,y:.29}});
const pinch=M.gripFromLandmarks(p);assert(pinch.strength>.75);assert(Math.abs(pinch.axisX)>.9);
p[4]={x:.25,y:.44};p[8]={x:.43,y:.20};assert(!M.gripFromLandmarks(p));assert(!M.gripFromLandmarks([]));
console.log("PASS: original identity, grip strength/direction/depth, closed geometry, landmark mapping and release");
