/* Replay actual recorded adjacent snapshots. Synthetic playback clock, not
   recorded per-edge execution. New tips never become invented graph nodes. */
(function(root){
 const clamp=x=>Math.max(0,Math.min(1,x)), key=e=>JSON.stringify([e.a,e.b,e.kind]), pair=(a,b)=>JSON.stringify([a,b].sort()), mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
 function plan(from,to){
  const A=new Map(from.nodes.map(n=>[n.id,n])),B=new Map(to.nodes.map(n=>[n.id,n])),real=new Set(to.edges.map(e=>pair(e.a,e.b))),arrival=new Map([...A.keys()].filter(id=>B.has(id)).map(id=>[id,0])),pending=new Set([...B.keys()].filter(id=>!arrival.has(id))),tracks=[];
  while(pending.size){let count=0;for(const id of [...pending]){const n=B.get(id);if(!n.parent||!arrival.has(n.parent))continue;if(!real.has(pair(n.id,n.parent)))throw Error('parent link missing');const p=B.get(n.parent),start=arrival.get(n.parent),length=Math.max(.08,Math.hypot(...n.xyz.map((x,i)=>x-p.xyz[i])));arrival.set(id,start+length);pending.delete(id);tracks.push({a:n.parent,b:id,from:start,to:start+length});count++}if(!count)throw Error('unreachable new native node')}
  return {from,to,A,B,arrival,tracks,total:Math.max(.01,...arrival.values()),oldEdges:new Map(from.edges.map(e=>[key(e),e])),newEdges:new Map(to.edges.map(e=>[key(e),e]))};
 }
 function sample(p,ratio){
  ratio=clamp(ratio);const t=ratio*p.total,ease=ratio*ratio*(3-2*ratio);
  const current=p.to.nodes.filter(n=>p.arrival.get(n.id)<=t).map(n=>{
    const old=p.A.get(n.id);return {...n,parent:old&&ratio<.75?old.parent:n.parent,xyz:old?mix(old.xyz,n.xyz,ease):n.xyz,alpha:1};
  });
  const map=new Map(current.map(n=>[n.id,n])),edges=[];
  if(ratio<1)for(const [k,e] of p.oldEdges)if(map.has(e.a)&&map.has(e.b)&&!p.newEdges.has(k))edges.push({...e,alpha:1-ratio});
  for(const [k,e] of p.newEdges)if(map.has(e.a)&&map.has(e.b)&&(ratio>0||p.oldEdges.has(k)))edges.push({...e,alpha:1});
  const fronts=p.tracks.filter(e=>e.from<=t&&e.to>t).map(e=>{
    const a=map.get(e.a)?.xyz||p.B.get(e.a).xyz,b=p.B.get(e.b).xyz,f=(t-e.from)/(e.to-e.from);
    return {...e,p:a,q:b,tip:mix(a,b,f),tail:mix(a,b,Math.max(0,f-.19))}
  });
  const highlight=new Set(current.filter(n=>!p.A.has(n.id)).map(n=>n.id));
  if(ratio===0)return {nodes:p.from.nodes.map(n=>({...n,alpha:1})),edges:p.from.edges.map(e=>({...e,alpha:1})),fronts,highlight:new Set()};
  if(ratio===1)return {nodes:p.to.nodes.map(n=>({...n,alpha:1})),edges:p.to.edges.map(e=>({...e,alpha:1})),fronts:[],highlight};
  return {nodes:current,edges,fronts,highlight};
 }
 const api={plan,sample};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.TourMotion=api;
})(globalThis);
