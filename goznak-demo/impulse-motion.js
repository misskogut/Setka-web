/* Spatial playback along recorded parent-growth edges. Playback time is synthetic;
   native node coordinates, parent links and snapshots are immutable. */
(function(root){
  const k=(a,b)=>JSON.stringify([a,b].sort());
  function plan(s){
    const nodes=new Map(s.nodes.map(n=>[n.id,n])), real=new Set(s.edges.map(e=>k(e.a,e.b)));
    const arrival=new Map(), pending=new Set(nodes.keys()), tracks=[];
    while(pending.size){
      let advanced=0;
      for(const id of [...pending]){
        const n=nodes.get(id);if(n.parent&&!arrival.has(n.parent))continue;
        if(n.parent&&(!nodes.has(n.parent)||!real.has(k(n.id,n.parent))))throw Error('Native parent link missing: '+n.id);
        const from=n.parent?arrival.get(n.parent):0;
        const distance=n.parent?Math.hypot(...n.xyz.map((x,i)=>x-nodes.get(n.parent).xyz[i])):0;
        const duration=n.parent?Math.max(.08,distance):0, to=from+duration;
        arrival.set(id,to);pending.delete(id);advanced++;
        if(n.parent)tracks.push({a:n.parent,b:id,from,to,p:nodes.get(n.parent).xyz,q:n.xyz});
      }
      if(!advanced)throw Error('Disconnected or cyclic native body');
    }
    return {s,arrival,tracks,total:Math.max(.01,...arrival.values())};
  }
  function sample(p,ratio){
    const t=Math.max(0,Math.min(1,ratio))*p.total;
    const nodes=p.s.nodes.filter(n=>p.arrival.get(n.id)<=t).map(n=>({...n,alpha:1}));
    const visible=new Set(nodes.map(n=>n.id));
    const edges=p.s.edges.filter(e=>visible.has(e.a)&&visible.has(e.b)).map(e=>({...e,alpha:1}));
    const fronts=p.tracks.filter(e=>e.from<=t&&e.to>t).map(e=>{
      const f=(t-e.from)/(e.to-e.from),tip=e.p.map((x,i)=>x+(e.q[i]-x)*f);
      const tail=e.p.map((x,i)=>x+(e.q[i]-x)*Math.max(0,f-.17));
      return {...e,tip,tail};
    });
    const grown=p.tracks.filter(e=>e.to<=t).length;
    return {nodes,edges,fronts,grown,highlight:new Set(nodes.filter(n=>t-p.arrival.get(n.id)<p.total*.018).map(n=>n.id))};
  }
  const api={plan,sample};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ImpulseMotion=api;
})(globalThis);
