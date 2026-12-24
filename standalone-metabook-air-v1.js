/* SETKA Metabook modality arbitration: sensor input is transient, the book owns its pose. */
(function(root){
"use strict";
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function describe(points){
 if(!Array.isArray(points)||points.length<21||!points.slice(0,21).every(p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y)))return null;
 const wrist=points[0],palm=points[9];let fingers=0;
 for(const [tip,mcp] of [[8,5],[12,9],[16,13],[20,17]])if(dist(points[tip],wrist)>Math.max(.012,dist(points[mcp],wrist))*1.32)fingers++;
 const span=Math.max(dist(points[5],points[17]),dist(wrist,palm)*.85,.015);
 const pinch=dist(points[4],points[8])/span;
 return {x:clamp(1-palm.x,0,1),y:clamp(palm.y,0,1),open:fingers>=3&&pinch>.70,points:points.slice(0,21)};
}
function create(){
 let enabled=false,until=0,origin=null,previous=null,count=0;
 const contacts=new Set();
 function reset(){origin=null;previous=null;count=0}
 function enable(value){enabled=!!value;contacts.clear();until=0;reset()}
 function down(id,now){contacts.add(id);until=now+600;reset()}
 function up(id,now){contacts.delete(id);until=now+600;reset()}
 function pause(now){contacts.clear();until=now+600;reset()}
 function sample(raw,now,far,blocked=false){
  if(!enabled||blocked||contacts.size||now<until){reset();return null}
  const hands=(Array.isArray(raw)?raw:[]).map(describe).filter(h=>h?.open).slice(0,2);
  if(!hands.length){reset();return null}
  const p={x:hands.reduce((s,h)=>s+h.x,0)/hands.length,y:hands.reduce((s,h)=>s+h.y,0)/hands.length,n:hands.length,span:hands.length===2?dist(hands[0],hands[1]):0};
  if(!previous||previous.n!==p.n||now-previous.time>350){origin=p;previous={...p,time:now};count=1;return null}
  count++;
  const dx=p.x-previous.x,dy=p.y-previous.y,ds=p.span-previous.span;previous={...p,time:now};
  if(!far){
   if(count>=3&&(dist(p,origin)>.035||p.n===2&&Math.abs(p.span-origin.span)>.035)){reset();return {type:"enter"}}
   return null;
  }
  if(Math.abs(dx)+Math.abs(dy)+Math.abs(ds)<.003)return null;
  return {type:"steer",dx:clamp(dx,-.12,.12),dy:clamp(dy,-.12,.12),spread:p.n===2?clamp(ds,-.12,.12):0,hands:p.n};
 }
 return {enable,down,up,pause,reset,sample,get enabled(){return enabled},get touching(){return contacts.size>0}};
}
const api={create,describe};
if(typeof module!=="undefined"&&module.exports)module.exports=api;
if(root)root.SetkaMetabookAir=api;
})(typeof window==="undefined"?null:window);
