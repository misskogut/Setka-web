/* Pure renderer interpolation between recorded native graph states.
 * It does not execute growth or fabricate edges or canonical snapshots. */
(function (root) {
  const clamp=x=>Math.max(0,Math.min(1,x));
  const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
  const blend=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
  const key=e=>JSON.stringify([e.a,e.b,e.kind]);
  const frame=s=>({nodes:s.nodes.map(n=>({...n,alpha:1})),edges:s.edges.map(e=>({...e,alpha:1})),trails:[]});
  function transition(from,to){
    const a=new Map(from.nodes.map(n=>[n.id,n])),b=new Map(to.nodes.map(n=>[n.id,n]));
    const ae=new Map(from.edges.map(e=>[key(e),e])),be=new Map(to.edges.map(e=>[key(e),e]));
    const entries=[];
    function anchor(node,side,other){
      let p=node.parent,depth=1;const seen=new Set([node.id]);
      while(p&&!seen.has(p)){
        if(other.has(p))return {xyz:other.get(p).xyz,depth};
        seen.add(p);p=side.get(p)?.parent;depth++;
      }
      return {xyz:[...other.values()].find(n=>n.kind==='ROOT')?.xyz||[0,0,0],depth};
    }
    for(const n of to.nodes){
      const prev=a.get(n.id);
      if(prev){entries.push({node:n,from:prev.xyz,to:n.xyz,alpha0:prev.alpha,alpha1:1,kind:'stable',delay:0,changed:prev.xyz.some((v,i)=>v!==n.xyz[i])});}
      else {const q=anchor(n,b,a);entries.push({node:n,from:q.xyz,to:n.xyz,alpha0:0,alpha1:1,kind:'born',delay:Math.min(.48,(q.depth-1)*.09),changed:false});}
    }
    for(const old of from.nodes){if(b.has(old.id))continue;const q=anchor(old,a,b);entries.push({node:old,from:old.xyz,to:q.xyz,alpha0:old.alpha,alpha1:0,kind:'leave',delay:0,changed:false});}
    const edges=[];
    for(const e of to.edges)edges.push({edge:e,alpha0:ae.get(key(e))?.alpha??0,alpha1:1});
    for(const e of from.edges)if(!be.has(key(e)))edges.push({edge:e,alpha0:e.alpha,alpha1:0});
    return {entries,edges};
  }
  function sample(t,p){
    p=clamp(p);const nodes=t.entries.map(e=>{
      let progress=ease((p-e.delay)/(1-e.delay));if(p===1)progress=1;
      return {...e.node,xyz:p===0?e.from:p===1?e.to:blend(e.from,e.to,progress),alpha:p===0?e.alpha0:p===1?e.alpha1:e.alpha0+(e.alpha1-e.alpha0)*progress};
    }).filter(n=>n.alpha>0 || p===1&&n.alpha===1);
    const byId=new Map(nodes.map(n=>[n.id,n]));
    const edges=t.edges.map(e=>({...e.edge,alpha:e.alpha0+(e.alpha1-e.alpha0)*ease(p)})).filter(e=>byId.has(e.a)&&byId.has(e.b)&&e.alpha>0);
    const trails=t.entries.filter(e=>e.kind==='stable'&&e.changed).map(e=>({id:e.node.id,from:e.from,to:byId.get(e.node.id)?.xyz||e.to}));
    return {nodes,edges,trails};
  }
  const api={frame,transition,sample,key};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.BodyMotion=api;
})(globalThis);
