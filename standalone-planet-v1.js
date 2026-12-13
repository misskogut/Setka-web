(()=>{ 'use strict';const THREE=window.SetkaPlanetThree,T=THREE,tau=2*Math.PI,vec=(...a)=>new T.Vector3(...a),C=x=>new T.Color(x);const lib={};

;// Six procedural biomes. World-space field and surface samples share one height function.
lib.makeWorld = function(type=0, occupied=[], realistic=false){
  const T=THREE, V=T.Vector3, C=T.Color, group=new T.Group(), tau=2*Math.PI;
  let seed=79012+type*491;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),
    pick=a=>a[Math.floor(random()*a.length)], sin=Math.sin, cos=Math.cos, 
    clamp=x=>Math.max(0,Math.min(1,x)), smooth=t=>(t=clamp(t), t*t*(3-2*t)),
    dir=()=>{const z=2*random()-1,t=tau*random(),r=Math.sqrt(1-z*z);return new V(r*cos(t),r*sin(t),z)},
    mix=(a,b,t)=>new C(a).lerp(new C(b),clamp(t));
  const pits=type===5 ? [{n:new V(-.36,.31,.88).normalize(),r:.225},{n:new V(.4,-.43,.81).normalize(),r:.145}] : [];
  if(type===5) for(let i=0;i<100;i++){
    const n=dir(),r=.055+.185*random()**2;
    if(Math.abs(n.z)>r+.06 && pits.every(p=>p.n.distanceTo(n)>r+p.r+.055))pits.push({n,r});
  }
  // A shallow stream meanders around the hemispheres, leaving the walking belt intact.
  const river=({x,y,z})=>Math.abs(y+.23*sin(4*x+1.6*z)+.11*sin(7*z-3*x)-.07);
  function field(n,color) {
    const {x,y,z}=n, fade=smooth((Math.abs(z)-.055)/.11),
      a=sin(6*x+3*y-2*z)*cos(5*y-3*z+1.2)+.51*sin(10*z+4*y+5*x)+.37*cos(14*x-8*z+3*y),
      b=sin(21*x-10*y+13*z)*cos(17*y+7*x+4*z)+.46*sin(30*z+17*y+5*x),
      grain=.52*sin(37*x+14*y-19*z+4*b)+.37*cos(35*y+21*z-7*x+5*a), v=.68*a+.23*b+.09*grain;
    let h,c;
    switch(type){
      case 0:
      case 1:
        h=(type?.064:.039)*v+.013+.004*grain;
        if(color) {
          c=type ? mix(0x136360,0x96bf52,.46+.38*v) : mix(0x269e7c,0xd0e865,.53+.44*v);
          if(v>.51)c.lerp(new C(type?0xcad179:0xffec9d),clamp(v-.51));
        }
        if(type===0){
          const d=river(n), water=fade*smooth((.086-d)/.035);
          h=h*(1-water)-.011*water;
          if(color && d<.14){
            c.lerp(new C(0xffe796),fade*smooth((.14-d)/.065));
            c.lerp(mix(0x28bfc8,0xacffea,d*13+.08*grain),water);
          }
        }
        break;
      case 2:{
        const stripe=x*7+y*14+z*5+2.8*sin(5*x+z*4)+1.6*sin(6*z-3*y);
        const crest=Math.pow(.5+.5*sin(stripe),2.7);
        h=.019*a+.063*crest+.002*grain;
        if(color)c=mix(0xbf6454,0xffdb91,.4+.18*a+.32*crest+.075*cos(2*stripe)+.04*grain);
        break;
      }
      case 3:
        h=.052*Math.abs(v)+.011*b+.004*grain;
        if(color)c=mix(0x463180,0x87dfed,.32+.42*v+.18*b).lerp(new C(0xf49add),.5*clamp(-v));
        break;
      case 4:{
        // Valleys collect turquoise water between the highlands.
        const d=.54+.55*a+.14*b+.09*grain+.23*sin(9*y+3*z);

        h=.075*Math.max(0,d)+.003*grain;
        if(color){
          c=mix(0x12638f,0x1bdacc,.9+1.6*d+.04*grain);
          if(d>-.085)c.lerp(new C(0xddffef),smooth((d+.085)/.085));
          if(d>0)c=mix(0xffe6ad,0x9ec65b,smooth(d/.28)).lerp(new C(0x207c63),smooth((d-.28)/.57)).lerp(new C(0xa0988a),smooth((d-.85)/.45)).lerp(new C(0xfff8e4),smooth((d-1.25)/.34));
        }
        break;
      }
      case 5:{
        let rim=0,bowl=0;
        for(const p of pits){
          let r=n.distanceToSquared(p.n)/(p.r*p.r);
          if(r>2.6)continue;
          r=Math.sqrt(r);
          rim+=Math.exp(-((r-1)**2)*19)*p.r;
          bowl+=smooth((1-r)/.68)*p.r;
        }
        h=.022*v+.002*grain+.17*rim-.24*bowl;
        if(color)c=mix(0x667092,0xe1e4ff,.51+.31*v+.055*grain+2*rim-3*bowl);
      }
    }
    if(realistic){
      // Broad alpine shelves, smaller stratified ridges and narrow wet shorelines.
      let ridge=Math.pow(1-clamp(Math.abs(b*.85+.27*sin(39*x-12*z))),3),
          ledge=.54*grain+.17*sin(43*y+71*x)*cos(63*z+17*y)+.29*sin(41*z-7*x+17*y),
          crags=clamp(.5+a*.46+.15*b);
      let earth=()=>mix(0x424543,0xc8b595,.42+.34*ledge+.16*ridge);
      if(type===0||type===1){
        const water=type===0?fade*smooth((.081-river(n))/.04):0;
        h+=(.011*ledge+.021*ridge*crags)*(1-water);
        if(color){
          c=type?mix(0x122d2b,0x6e8148,.36+.47*v+.26*ledge):mix(0x22514a,0xa3ae65,.49+.42*v+.29*ledge);
          c.lerp(earth(),smooth((v+.23*ledge-.4)*1.6));
          if(type===0){
            const d=river(n);
            c.lerp(new C(0xc5ad89),fade*smooth((.119-d)*18));
            c.lerp(mix(0x145365,0x79bfb1,d*10.9+.05*grain),water);
          }
        }
      }else if(type===2){
        h+=.005*ledge+.012*ridge*smooth(1.8*a);
        if(color)c=mix(0x8f4935,0xe5bc84,.24+6*h+.06*ledge+.025*sin(77*y+13*x+14*z));
      }else if(type===3){
        h+=.014*ledge+.025*ridge;
        if(color)c=mix(0x121e36,0x497e89,.3+.46*v+.36*ledge).lerp(new C(0x5d4165),.63*clamp(-v)).lerp(new C(0xc2cfca),.45*ridge);
      }else if(type===4){
        const d=.54+.55*a+.14*b+.09*grain+.23*sin(9*y+3*z);
        h+=smooth(d*3)*(.012*ledge+.035*ridge+Math.max(0,d-.8)*.045);
        if(color){
          c=mix(0x123451,0x348981,.8+1.5*d+.04*grain);
          c.lerp(new C(0xcdd7b6),smooth((d+.093)*10));
          if(d>0)c=mix(0xcebc8e,0x637e4b,smooth(d*4.5)).lerp(new C(0x1a4939),smooth((d-.18)*2.6)).lerp(earth(),smooth((d+.15*ledge-.52)*2)).lerp(new C(0xf2f8fc),smooth((d+.16*ridge-1.07)*2.5));
        }
      }else{
        h+=.008*ledge+.003*ridge;
        if(color)c=mix(0x262835,0xd4cfc5,.28+.16*v+.19*ledge+5*h);
      }
    }
    if(color){
      color.copy(c);
      if(realistic)color.lerp(new C([0xc6a675,0xa88b69,0xffe0ad,0x93aec1,0xb9b596,0xb3ada5][type]),.45*smooth((.034-Math.abs(z)+.004*grain)/.019));
      else if(type!==4 && type!==5) color.lerp(new C([0xffdf9a,0xca9e67,0xffdd9e,0xb4bbff][type]),.64*smooth((.043-Math.abs(z)+.003*grain)/.018));
    }
    return 1+fade*h;
  }
  group.radiusAt=n=>field(n);
  // Reuse indexed samples and transforms for all vegetation of each shape.
  const rows={},shadows=[],sites=[],up=new V(0,1,0),basis=new T.Object3D(),local=new T.Object3D();
  function anchor(n,shade=0){
    basis.position.copy(n).multiplyScalar(field(n)-.002);
    basis.quaternion.setFromUnitVectors(up,n);
    basis.updateMatrix();
    if(shade)shadows.push({n,s:shade*shade});
  }
  function part(key,color,x,y,z,w,h,d,rx=0,ry=0,rz=0) {
    local.position.set(x,y,z);local.rotation.set(rx,ry,rz,'YXZ');local.scale.set(w,h,d);local.updateMatrix();
    (rows[key]??=[]).push([new T.Matrix4().multiplyMatrices(basis.matrix,local.matrix),new C(color)]);
  }
  function stem(a,b,r,color){
    const axis=b.clone().sub(a);
    local.position.lerpVectors(a,b,.5);local.scale.set(r,axis.length(),r);
    local.quaternion.setFromUnitVectors(up,axis.normalize());local.updateMatrix();
    (rows.twig??=[]).push([new T.Matrix4().multiplyMatrices(basis.matrix,local.matrix),new C(color)]);
  }
  function cherry(s){
    const top=new V(.05*s,.63*s,0);
    stem(new V(0,-.09*s,0),top,.095*s,0x77404a);
    for(let i=0;i<5;i++){
      let t=i*2.4,r=i===4?0:.32*s;
      let tip=new V(r*cos(t),s*(i===4?1:.58+i*.08),r*sin(t));
      stem(new V(.03*s,.32*s,0),tip,.052*s,0x8e4951);
      let shade=pick([0xff87a6,0xff97b4,0xf9779a,0xffb1ba]);
      part('cloud',shade,tip.x,tip.y,tip.z,.39*s,.34*s,.38*s,.2,t,.12);
      for(let j=0;j<4;j++){
        let u=j*1.57+t;
        part('bud',mix(shade,0xffeee0,.25+.37*random()),tip.x+.22*s*sin(u),tip.y+s*(.08+random()*.14),tip.z+.22*s*cos(u),.16*s,.145*s,.16*s,0,u);
      }
    }
  }
  function pine(s){
    part('twig',0x7c4c38,0,.17*s,0,.07*s,.45*s,.07*s);
    let c=pick([0x135756,0x148377,0x447b44,0x579978]);
    for(let i=0;i<3;i++){
      let r=s*(.39-.068*i)*(realistic?.84:1);
      part('pine',mix(c,0xb0d965,.16*i),0,s*(.41+i*.21),0,r,s*(.56-.04*i),r,0,i*1.2);
    }
  }
  function cactus(s){
    let green=pick([0x50a780,0x81a76d,0x248e81]);
    part('bud',green,0,s*.45,0,s*.155,s*.59,s*.155);
    for(let i of [-1,1]){
      let h=i===1?.36:.55;
      part('bud',green,i*.17*s,h*s,0,.24*s,.096*s,.102*s,0,0,i*.35);
      part('bud',green,i*.313*s,(h+.18)*s,0,.104*s,.187*s,.104*s);
    }
    part('bud',0xf74c5b,0,s*1.04,0,s*.088,s*.07,s*.088);
  }
  function mineral(s){
    for(let i=0;i<6;i++) {
      let t=i*2.4,r=i?.21*s:0,h=i?s*(.36+.48*random()):s;
      const color=pick([0x76f9ff,0xb99cff,0xe5b4ff,0x6db4ff,0xffc6f9]);
      part('prism',color,r*sin(t),h*.4,r*cos(t),s*.17,h,s*.17,i?.42:.08,t);
    }
  }
  function palm(s){
    let end=new V(.2*s,.72*s,0);
    stem(new V(0,-.07*s,0),new V(.05*s,.4*s,0),s*.048,0xb46e44);
    stem(new V(.05*s,.39*s,0),end,s*.042,0xcc8d52);
    for(let i=0;i<9;i++){
      const t=i*2.4;
      part('leaf',pick([0x388e57,0x71bd45,0xb0da4b]),end.x,end.y,0,.11*s,.18*s,.51*s,i%2?.25:-.48,t);
    }
  }
  const total=(realistic?[16,84,12,35,30,0]:[19,68,16,34,22,0])[type];
  for(let i=0;i<total*20 && sites.length<total;i++){
    let n=dir(),s=[.099,.123,.103,.135,.123,0][type]*(.59+random()*.62),gap=s*(type===1?.48:.61)+.048;
    if(Math.abs(n.z)<gap+.055 || sites.some(p=>p.n.distanceTo(n)<p.gap+gap)||occupied.some(v=>v.distanceTo(n)<gap+.157))continue;
    if(type===4&&field(n)<1.026 || type===0 && river(n)<gap*.87)continue;
    sites.push({n,gap});anchor(n,gap*1.32);[cherry,pine,cactus,mineral,realistic?pine:palm][type](s);
  }
  for(let i=0;i<[400,290,120,100,240,110][type];i++){
    const n=dir(); if(Math.abs(n.z)<.063||occupied.some(v=>v.distanceTo(n)<.18))continue;
    if(type===4&&field(n)<1.004 || type===0&&river(n)<.07){
      anchor(n);
      part('grain',0xacfafe,0,.005,0,.004,.002,.012+random()*.024,0,random()*tau);
      continue;
    }
    let s=.014+random()**3*.048;
    if(type<2 && random()<.84){
      anchor(n);
      let shade=pick([0x85c14a,0x308548,0x61ad58,0xb1d451]);
      for(let j=-1;j<=1;j++)part('grain',shade,.4*j*s,.32*s,0,s*.28,s*.78,s*.22,.2,j*.33,-.61*j);
      if(type===0||random()<.29) {
        const petal=pick([0xfffaf9,0xffdc50,0xff768d,0xffacca,0xf5f7ff,0xce92ff]);
        s=.012+random()*.016;
        for(let j=0;j<5;j++){
          let t=tau*j/5;
          part('petal',petal,s*.66*cos(t),s*1.29,s*.66*sin(t),s*.59,s*.38,s*.59);
        }
        part('petal',0xffaa11,0,s*1.56,0,s*.52,s*.45,s*.52);
      }
    } else {
      anchor(n,s*1.36);
      const rock=pick([[0x77bc5e,0x529c57],[0x758878,0x607677],[0xa44d39,0xc87144],[0x7874c3,0x9ec9f1],[0xe6a870,0x4aac66],[0x777e90,0xa6b1c8]][type]);
      part(realistic?'rock':'bud',realistic?pick([0x746e63,0x958878,0x726c62,0x626868]):rock,0,s*.1,0,s,s*.66,s*.72,.3,random()*tau);
    }
  }
  // Symmetric icosahedral mesh avoids texture seams and singular polar normals.
  const base=new T.IcosahedronGeometry(1,0), attr=base.getAttribute('position');
  let verts=[],idx=[];
  const lookup=new Map();
  for(let i=0;i<attr.count;i++){
    let v=new V().fromBufferAttribute(attr,i),key=v.toArray().join();
    if(!lookup.has(key))lookup.set(key,verts.push(v.normalize())-1);
    idx.push(lookup.get(key));
  }
  base.dispose();
  for(let k=0;k<5;k++){
    let next=[],edge=new Map();
    function split(i,j){
      const id=Math.min(i,j)*65536+Math.max(i,j);
      if(!edge.has(id))edge.set(id,verts.push(verts[i].clone().add(verts[j]).normalize())-1);
      return edge.get(id);
    }
    for(let i=0;i<idx.length;i+=3){
      const a=idx[i],b=idx[i+1],c=idx[i+2],ab=split(a,b),bc=split(b,c),ca=split(c,a);
      next.push(a,ab,ca, ab,b,bc, ca,bc,c, ab,bc,ca);
    }
    idx=next;
  }
  const geo=new T.BufferGeometry(),positions=new Float32Array(verts.length*3),colors=new Float32Array(verts.length*3);
  verts.forEach((n,i)=>{
    const c=new C(),h=field(n,c);
    let ao=1;
    for(let j=0;j<shadows.length;j++){
      const p=shadows[j],d=p.n.distanceToSquared(n);
      if(d<p.s)ao*=1-.69*(1-d/p.s)**1.65;
    }
    c.multiplyScalar(Math.max(.3,ao)).toArray(colors,3*i);
    n.multiplyScalar(h).toArray(positions,3*i);
  });
  geo.setAttribute('position',new T.BufferAttribute(positions,3));
  geo.setAttribute('color',new T.BufferAttribute(colors,3));
  geo.setIndex(idx);geo.computeVertexNormals();
  const ground=new T.Mesh(geo,new T.MeshPhongMaterial({vertexColors:true,
    specular:[0x142015,0x121807,0x28140a,0x7b7cd2,0x244238,0x393c5f][type],
    shininess:[13,18,10,26,76,19][type]}));
  if(realistic){
    // One small periodic octave tile, projected on three axes to avoid UV seams.
    // The texture is shared by every fragment. No extra pass or render target.
    const side=128;
    let texels=lib.makeWorld.noiseTile;
    if(!texels){
      let state=4742;
      const sample=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)-.5;
      const raw=new Float32Array(side*side);
      for(let f=4;f<=side;f*=2){
        let field=Float32Array.from({length:f*f},sample);
        const val=(x,y)=>field[(x%f)+(y%f)*f];
        for(let y=0;y<side;y++)for(let x=0;x<side;x++){
          const X=x*f/side,Y=y*f/side,i=X|0,j=Y|0,u=smooth(X-i),v=smooth(Y-j);
          raw[x+side*y]+=((1-v)*((1-u)*val(i,j)+u*val(i+1,j))+v*((1-u)*val(i,j+1)+u*val(i+1,j+1)))*.29;
        }
      }
      texels=new Uint8Array(side*side*4);
      raw.forEach((n,i)=>texels.set([clamp(n+.5)*255,0,0,255],4*i));lib.makeWorld.noiseTile=texels;
    }
    const tile=new T.DataTexture(texels,side,side);
    tile.wrapS=tile.wrapT=T.RepeatWrapping;
    tile.generateMipmaps=true;tile.minFilter=T.LinearMipmapLinearFilter;tile.magFilter=T.LinearFilter;tile.needsUpdate=true;
    const m=ground.material;
    m.addEventListener('dispose',()=>tile.dispose());
    m.specular.setHex([0x74a5b3,0x171d19,0x3c2315,0x87b4c3,0x9fd5ef,0x434245][type]);
    m.shininess=[76,13,17,43,84,23][type];
    m.extensions={derivatives:true};
    m.customProgramCacheKey=()=>'terrainDetail';
    m.onBeforeCompile=shader=>{
      shader.uniforms.microTile={value:tile};
      shader.uniforms.strata={value:new V([1.7,2,1.6,2.1,1.8,2.3][type],[.9,1.1,.52,1.2,1,1.32][type],[.17,.21,.085,.22,.19,.21][type])};
      shader.uniforms.airTint={value:new C([0x68aca9,0x739d9c,0xd79058,0x66add8,0x76afa7,0x526282][type])};
      shader.uniforms.landSpec={value:[.04,.49,.35,.64,.042,.59][type]};
      shader.vertexShader='varying vec3 terrainP;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nterrainP=position;');
      shader.fragmentShader='varying vec3 terrainP; uniform sampler2D microTile; uniform vec3 strata; uniform vec3 airTint; uniform float landSpec;\n'+shader.fragmentShader;
      shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 tp=terrainP*strata.x, wt=terrainP*terrainP;
        wt*=wt;
        wt/=dot(wt,vec3(1.));
        float grit=dot(wt,vec3(texture2D(microTile,tp.yz).r,texture2D(microTile,tp.xz).r,texture2D(microTile,tp.xy).r))-.5;
        float water=step(landSpec,.05)*smoothstep(.02,.085,diffuseColor.b-diffuseColor.r);
        diffuseColor.rgb*=max(.4,1.+strata.y*grit*(1.-.87*water));
      `).replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        vec3 dx=dFdx(-vViewPosition), dy=dFdy(-vViewPosition);
        vec3 slope=normalize(dx+vec3(.000001))*dFdx(grit)+normalize(dy+vec3(.000001))*dFdy(grit);
        normal=normalize(normal-slope*strata.z*(1.-.85*water)/max(.18,72.*length(dx)));
        specularStrength*=mix(landSpec,.8,water);
      `).replace('#include <opaque_fragment>',`
        float limb=1.-clamp(dot(normalize(vViewPosition),normal),0.,1.);
        outgoingLight+=airTint*limb*limb*limb*.31;
        #include <opaque_fragment>
      `);
    };
  }
  group.add(ground);
  function geometry(key){
    switch(key){
      case 'twig':return new T.CylinderGeometry(.61,1,1,6,1,true);
      case 'rock':{
        const g=new T.DodecahedronGeometry(1),p=g.attributes.position;
        for(let i=0;i<p.count;i++){
          const v=new V().fromBufferAttribute(p,i);
          v.multiplyScalar(.9+.19*sin(7*v.x+9*v.y-15*v.z)).toArray(p.array,i*3);
        }
        g.computeVertexNormals();return g
      }
      case 'bud':return new T.SphereGeometry(1,6,4);
      case 'petal':case 'grain':return new T.OctahedronGeometry(1,0);
      case 'cloud': {
        const g=new T.SphereGeometry(1,10,7),p=g.attributes.position;
        for(let i=0;i<p.count;i++){
          const v=new V().fromBufferAttribute(p,i);
          v.multiplyScalar(1+.09*sin(8*v.x+4*v.y)*cos(8*v.z+v.y)).toArray(p.array,i*3);
        }
        g.computeVertexNormals();
        return g;
      }
      case 'pine':return new T.LatheGeometry([[0,-.47],[.78,-.5],[1,-.42],[.8,-.24],[.39,.16],[.09,.49],[0,.51]].map(v=>new T.Vector2(...v)),8);
      case 'prism':return new T.LatheGeometry([[0,-.51],[1,-.5],[.86,.29],[0,.55]].map(v=>new T.Vector2(...v)),6).toNonIndexed();
      case 'leaf':{
        const g=new T.SphereGeometry(1,7,5),p=g.attributes.position;
        for(let i=0;i<p.count;i++){
          const t=(1+p.getZ(i))/2;
          p.setXYZ(i,p.getX(i),p.getY(i)*.12+sin(t*Math.PI)-t,t);
        }
        g.computeVertexNormals();
        return g;
      }
    }
  }
  for(const [key,batch] of Object.entries(rows)){
    const crystal=key==='prism',g=geometry(key);
    if(realistic&&(key==='pine'||key==='cloud')){
      let p=g.attributes.position;
      for(let i=0;i<p.count;i++){
        const v=new V().fromBufferAttribute(p,i),q=sin(18*v.x+12*v.z+8*v.y)*cos(11*v.z+8*v.y);
        if(key==='pine'){v.y+=.16*q*(1-v.y);v.multiplyScalar(1+.13*q)}
        else v.multiplyScalar(1+.14*q);
        v.toArray(p.array,i*3);
      }
      g.computeVertexNormals();
    }
    if(crystal)g.computeVertexNormals();
    const mat=crystal?new T.MeshPhongMaterial({transparent:true,opacity:.82,specular:0xffffff,shininess:26,emissive:0x2a2454,side:T.DoubleSide})
      :new T.MeshLambertMaterial({emissive:key==='cloud'?0x2e0a12:0x060405});
    if(realistic){
      mat.emissive.setHex(crystal?0x101c2b:0x000000);
      if(crystal){mat.shininess=50;mat.opacity=.87}
      for(const [,c] of batch){
        c.lerp(new C().setScalar(.25*c.r+.62*c.g+.13*c.b),crystal?.24:.32);
        c.multiplyScalar(key==='pine'?.47:key==='cloud'?.78:crystal?.7:.74);
      }
    }
    const mesh=new T.InstancedMesh(g,mat,batch.length);
    batch.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)});
    group.add(mesh);
  }
  return group;
}


;// The lighting stays in view space. The relief rotates with the sphere.
function makeQuiet(id,occupied=[],relief=true){
 const g=new THREE.Group();
 // A continuous relief field, with a level belt for the traveller and marks.
 const {sin,cos,abs,max,min,pow}=Math;
 const smooth=x=>{x=max(0,min(1,x));return x*x*(3-2*x)};
 const field=({x,y,z})=>{
   let u=x+.13*sin(5*y+2*z)+.035*cos(14*y-5*z),v=y+.16*cos(4*x-3*z)+.028*sin(16*x+7*y);
   const fold=sin(5*u+2*v+z)*cos(5*v-3*z)+.47*sin(8*v+4*u-4*z)+.23*cos(15*u-9*v+7*z)
    +.077*sin(23*u+12*v+2.8*cos(8*v-7*z))+.042*cos(24*v-13*u+3*sin(5*u+7*z));
   if(id===8)return .5+.5*cos(12*v+6*u+2*fold+1.5*z);
   if(id===9)return .52+fold*.37;
   return 1-abs(fold)*.87
 };
 function mask(n){
  if(!relief)return 0;
  let strength=smooth((abs(n.z)-.41)/.27);
  if(strength)for(const d of occupied)if(d.z>.42)strength*=smooth((n.distanceTo(d)-.085)/.22);
  return strength
 }
 function elevation(t){
   if(id===7)return .064*pow(max(0,1.11-Math.sqrt((1-t)**2+.023)),3);
   if(id===8)return .046*t*t;
   return .023*smooth((t-.33)*3.5)+.077*max(0,t-.5)
 }
 g.radiusAt=n=>1+mask(n)*elevation(field(n));
 const geom=new THREE.SphereGeometry(1,relief?168:96,relief?112:64);
 const pos=geom.attributes.position,attrs=[],n=new THREE.Vector3();
 for(let j=0;j<pos.count;j++){
  n.fromBufferAttribute(pos,j).normalize();
  let t=field(n),a=mask(n);
  attrs.push(t,a);n.multiplyScalar(1+a*elevation(t));pos.setXYZ(j,n.x,n.y,n.z)
 }
 geom.setAttribute('terrain',new THREE.Float32BufferAttribute(attrs,2));
 geom.computeVertexNormals();
 // Weld normals at the longitude seam and the poles.
 let normal=geom.attributes.normal,stride=geom.parameters.widthSegments+1;
 for(let j=0;j<pos.count;j+=stride){
   let end=j+stride-1;
   if(!j||end===pos.count-1){for(let k=j;k<=end;k++)normal.setXYZ(k,0,j?-1:1,0);continue}
   n.fromBufferAttribute(normal,j).add(new THREE.Vector3().fromBufferAttribute(normal,end)).normalize();
   normal.setXYZ(j,n.x,n.y,n.z);normal.setXYZ(end,n.x,n.y,n.z)
 }
 // Filter specular highlights on ridges without flattening the silhouette.
 if(relief){
  const src=normal.array.slice(),w=stride-1;
  for(let j=stride;j<pos.count-stride;j++){
   const col=j%stride,left=col?j-1:j+w-1,right=col===w?j-w+1:j+1;
   for(let k=3*j;k<3*j+3;k++){
    normal.array[k]=(src[k]*3+src[k-3*stride]+src[k+3*stride]+src[left*3+k%3]+src[right*3+k%3])/7
   }
  }
 }
 const m=new THREE.ShaderMaterial({
 uniforms:{kind:{value:id-7}},
 vertexShader:`
 varying vec3 p,n,v; varying vec2 land;
 attribute vec2 terrain;
 void main(){
 land=terrain; p=position;
 n=normalMatrix*normal;
 vec4 mv=modelViewMatrix*vec4(position,1.);
 v=-mv.xyz;
 gl_Position=projectionMatrix*mv;
 }`,
 fragmentShader:`
 varying vec3 p,n,v; varying vec2 land;
 uniform int kind;
 void main(){
 vec3 N=normalize(n),V=normalize(v),L=normalize(vec3(-.62,.83,.67));
 float h=clamp(dot(N,L)*.5+.5,0.,1.);
 float f=1.-max(0.,dot(N,V));
 float edge=pow(f,3.);
 float s=max(0.,dot(N,normalize(L+V)));
 float a=p.y+.21*sin(3.*p.x+1.9*p.z)+.08*sin(5.*p.z-2.*p.y);
 vec3 c;
 if(kind==0){
 c=mix(vec3(.003,.004,.012),vec3(.04,.063,.12),h*h);
 c+=vec3(.032,.044,.064)*pow(s,20.);
 c+=mix(vec3(.32,.16,.44),vec3(.16,.54,.86),N.y*.5+.5)*edge;
 c+=vec3(.018,.011,.042)*pow(f,1.3);
 }else if(kind==1){
 float silk=.5+.5*sin(a*11.+sin(p.z*8.));
 c=mix(vec3(.21,.25,.37),vec3(.93,.89,.79),smoothstep(.05,1.,h));
 c+=mix(vec3(.01,.055,.07),vec3(.082,.011,.05),silk);
 c+=vec3(.10,.11,.14)*pow(s,16.);
 c=mix(c,vec3(.86,.96,1.),edge);
 }else{
 float level=7.*a+sin(4.*p.x-2.*p.y);
 float d=abs(fract(level)-.5);
 float line=1.-smoothstep(.0,.074,d);
 c=mix(vec3(.002,.017,.023),vec3(.026,.169,.154),h*h);
 c+=vec3(.024,.058,.043)*line*(1.-smoothstep(.55,.95,f));
 c+=vec3(.12,.58,.41)*edge;
 }
 // Evaluate fine veins and coastlines continuously across triangle edges.
 float t=land.x;
 if(kind!=1 && land.y>0.){
  vec3 q=normalize(p);
  float u=q.x+.13*sin(5.*q.y+2.*q.z)+.035*cos(14.*q.y-5.*q.z);
  float w=q.y+.16*cos(4.*q.x-3.*q.z)+.028*sin(16.*q.x+7.*q.y);
  float fold=sin(5.*u+2.*w+q.z)*cos(5.*w-3.*q.z)+.47*sin(8.*w+4.*u-4.*q.z)+.23*cos(15.*u-9.*w+7.*q.z)
    +.077*sin(23.*u+12.*w+2.8*cos(8.*w-7.*q.z))+.042*cos(24.*w-13.*u+3.*sin(5.*u+7.*q.z));
  t=kind==0?1.-abs(fold)*.87:.52+fold*.37;
 }
 float glint=pow(s,38.);
 float slope=smoothstep(.35,.95,h);
 vec3 rock;
 if(kind==0){
  float crack=smoothstep(.87,.998,t);
  float thread=1.-smoothstep(.0,.034,abs(t-.52));
  rock=mix(vec3(.006,.011,.035),vec3(.07,.16,.29),max(0.,t)*slope);
  rock+=vec3(.41,.25,.105)*(crack+.34*thread)*(.51+.49*slope);
  rock+=vec3(.32,.5,.83)*glint;
 }else if(kind==1){
  rock=mix(vec3(.26,.27,.51),vec3(.94,.78,.62),t);
  rock=mix(rock,vec3(.28,.66,.76),.41+.31*sin(7.*a+4.*f));
  rock*=.4+.74*slope;
  rock+=vec3(.48,.43,.36)*(glint+.42*smoothstep(.89,1.,t));
 }else{
  float shore=1.-smoothstep(.0,.055,abs(t-.47));
  rock=mix(vec3(.003,.026,.066),vec3(.014,.25,.31),smoothstep(.05,.47,t));
  rock=mix(rock,mix(vec3(.29,.46,.19),vec3(.014,.16,.11),smoothstep(.5,.9,t)),smoothstep(.46,.5,t));
  rock+=vec3(.57,.55,.31)*shore+vec3(.24,.37,.22)*smoothstep(.95,1.15,t);
  rock*=.31+.94*slope;
  rock+=vec3(.18,.32,.32)*glint;
 }
 c=mix(c,rock,land.y);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`});
 g.add(new THREE.Mesh(geom,m));
 return g
}
// Soft contact field, curved to match the surface and tied to the mark's visibility.
function contactMark(group,width,light){
 const geo=new THREE.SphereGeometry(1.002,32,8,0,Math.PI*2,0,width);
 const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,
 uniforms:{ink:{value:new THREE.Color(light?0x112139:0x97dbff)},alpha:{value:light?.36:.24}},
 vertexShader:`varying float r;void main(){r=1.-uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying float r;uniform vec3 ink;uniform float alpha;
 void main(){gl_FragColor=vec4(ink,alpha*(1.-smoothstep(.28,1.,r)));
 #include <colorspace_fragment>
 }`});
 let o=new THREE.Mesh(geo,mat);o.renderOrder=-2;o.position.y=-1;group.add(o);
 o.raycast=()=>{};
 return o
}


;// Tableaux of familiar objects. Local sculpture coordinates, baked into a single draw.
((T)=>{
const kinds='Работа Учёба Прогулка Спорт Общение Поездка Хобби Отдых Музыка Сон'.split(' ');
lib.objectTitles=['Ноутбук и лампа','Книга и перо','Походные ботинки','Ракетка и мяч','Кофейный сервиз','Чемоданы','Фотоаппарат','Шезлонг и зонт','Виолончель','Будильник и лампа'];
lib.objectArt=name=>{
 const group=new T.Group(),v=(...p)=>new T.Vector3(...p),tau=2*Math.PI,q=tau/4,{sin,cos}=Math;
 const pair=[-1,1],ink=0x192233,black=0x0e1421,cream=0xffefce,ivory=0xfffaf1,brass=0xe2a759,light=0xffdf8c,patina=0x086964,red=0xb1402a,sage=0x5b978d,grain=0xb36335,brown=0x593121,dark=0x2f1a1c,tan=0xc9823c,silver=0xb0bdc9,blue=0x265688;
 const pos=[],col=[],nor=[],ix=[];
 let frame=new T.Matrix4();
 const at=(x=0,y=0,z=0,a=0,b=0,c=0)=>{frame.makeRotationFromEuler(new T.Euler(a,b,c,'YXZ')).setPosition(x,y,z)};
 function put(g,color,x=0,y=0,z=0,a=0,b=0,c=0){
  let n=pos.length/3,C=new T.Color(color);
  g.rotateX(a).rotateY(b).rotateZ(c).translate(x,y,z).applyMatrix4(frame);
  const ap=g.attributes.position.array,an=g.attributes.normal.array;
  for(let i=0;i<ap.length;i+=3){
   let k=Math.min(1,.71+ap[i+1]*1.32)*(.91+.09*an[i+1]);
   pos.push(ap[i],ap[i+1],ap[i+2]);nor.push(an[i],an[i+1],an[i+2]);col.push(C.r*k,C.g*k,C.b*k)
  }
  if(g.index)for(let k of g.index.array)ix.push(k+n);
  else for(let i=0;i<ap.length/3;i++)ix.push(i+n);
  g.dispose()
 }
 function box(h,x,y,z,w,l,d,r=0,...a){
  let j=r?3:1,g=new T.BoxGeometry(w,l,d,j,j,j);
  if(r){
   let P=g.attributes.position,N=g.attributes.normal;r=Math.min(r,w/2,l/2,d/2);
   for(let i=0;i<P.count;i++){
    let p=v().fromBufferAttribute(P,i),b=p.clone();
    for(let [key,u] of [['x',w],['y',l],['z',d]]){
     b[key]=Math.sign(p[key])*(u*.5-r);
     if(Math.abs(p[key])<u*.4)p[key]=b[key]
    }
    let n=p.sub(b).normalize();p.copy(n).multiplyScalar(r).add(b);
    P.setXYZ(i,...p.toArray());N.setXYZ(i,...n.toArray())
   }
  }
  put(g,h,x,y,z,...a)
 }
 function ball(h,x,y,z,w,l=w,d=w,...a){put(new T.SphereGeometry(1,12,8).scale(w,l,d),h,x,y,z,...a)}
 function tube(h,x,y,z,r,R,L,...a){put(new T.CylinderGeometry(R,r,L,20),h,x,y,z,...a)}
 function tor(h,x,y,z,r,s,t=.01,...a){put(new T.TorusGeometry(1,t/r,6,28).scale(r,s,r),h,x,y,z,...a)}
 function stick(h,A,B,r=.012,R=r){
  let a=v(...A),b=v(...B),d=b.clone().sub(a);
  let g=new T.CylinderGeometry(R,r,d.length(),9);
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(v(0,1,0),d.normalize()));
  put(g,h,...a.lerp(b,.5).toArray())
 }
 function wire(h,pts,r=.009){put(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>v(...p))),pts.length*3,r,5),h)}
 // Cross sections use radius pairs plus optional longitudinal offsets.
 function loft(h,profiles,n=16,power=1){
  let pp=[],ii=[],f=t=>Math.sign(t)*Math.pow(Math.abs(t),power);
  profiles.forEach(([y,w,d,z=0],j)=>{
   for(let i=0;i<n;i++){
    let a=i*tau/n;pp.push(w*f(cos(a)),y,d*f(sin(a))+z);
    let u=j*n+i,b=j*n+(i+1)%n;
    if(j)ii.push(u-n,u,b,b,b-n,u-n)
   }
  });
  let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pp,3));g.setIndex(ii);g.computeVertexNormals();put(g,h)
 }
 function book(x,y,z,w,h,d,c,angle){
  at(x,y,z,0,angle);
  box(cream,0,h/2,0,w-.027,h-.017,d-.01);
  for(let s of pair)box(c,0,(h-.006)*(.5+s*.5)+.003,0,w,.01,d);
  box(c,-w*.5,h*.5,0,.027,h,d,.013);at()
 }
 switch(kinds.indexOf(name)){
 case 0:{
  box(brown,0,.135,0,1,.07,.63,.02);
  box(grain,0,.172,0,1.005,.012,.635);
  for(let s of pair)for(let t of pair)stick(brass,[s*.43,.002,t*.23],[s*.4,.12,t*.21],.016,.03);
  at(-.102,.188,.034,0,.132);
  box(silver,0,0,0,.56,.022,.367,.011);
  for(let i=0;i<4;i++)for(let j=0;j<10;j++)box(ink,(j-4.5)*.048,.012,-.121+i*.04,.042,.006,.034);
  box(0x7a8793,0,.012,.089,.183,.005,.096);
  box(ink,0,.186,-.215,.563,.382,.028,.014,-.193);
  box(0x286784,0,.19,-.199,.527,.341,.009,0,-.193);
  for(let i=0;i<6;i++)box(i%2?light:sage,-.131,.291-i*.029,-.211+i*.0054,.21-i*.019,.009,.006);
  ball(light,.14,.184,-.186,.055,.055,.006,-.193);
  at();tube(patina,.345,.195,-.104,.1,.085,.034);
  stick(brass,[.345,.2,-.104],[.431,.562,-.15],.016);
  stick(brass,[.431,.562,-.15],[.246,.755,-.037],.016);
  ball(brass,.431,.562,-.15,.032);
  tube(patina,.201,.684,.004,.139,.056,.184,.31,.05,-.59);
  ball(light,.158,.622,-.012,.074,.068,.074);
  tube(cream,.312,.247,.175,.062,.069,.14);tube(dark,.312,.318,.175,.058,.058,.004);
  tor(cream,.385,.249,.175,.029,.043,.009);break}
 case 1:{
  book(-.038,0,-.04,.78,.124,.5,red,-.13);
  book(.056,.125,-.02,.76,.09,.495,patina,.048);
  at(0,.268,0,.48);
  for(let s of pair){
   box(brown,.226*s,0,0,.46,.035,.581,.011);
   box(cream,.223*s,.055,0,.428,.082,.561,.023);
   for(let k=0;k<10;k++){
    let x=.023+k*.045,h=.10+.054*sin(k*.33),a=.34*cos((k+.5)*.33);
    box(ivory,s*x,h,0,.055,.015,.55,0,0,0,s*a);
    if(k>0&&k<9)for(let j=0;j<9;j++)box(j===0?red:0xb08c64,s*x,h+.007,-.19+j*.045,.048,j?.003:.005,j?.007:.019,0,0,0,s*a)
   }
  }
  box(red,0,.105,.184,.027,.015,.35);at();
  stick(brass,[.252,.397,.203],[.281,.466,.194],.005,.024);
  stick(ink,[.281,.466,.194],[.44,.916,.117],.025,.035);
  stick(brass,[.41,.827,.137],[.424,.856,.13],.037);ball(brass,.44,.916,.117,.036);break}
 case 2:{
  for(let s of pair){
   at(s*.218,0,-s*.038,0,.14+s*.19);
   loft(ink,[[0,0,0],[.004,.182,.366],[.087,.19,.379],[.104,.18,.366],[.106,0,0]],20,.72);
   loft(tan,[[.087,.19,.379],[.112,.19,.379],[.119,.184,.375]],20,.72);
   loft(s>0?grain:0x9a4a28,[[.11,.184,.368],[.226,.182,.351],[.296,.176,.307,-.041],[.351,.161,.196,-.132],[.47,.165,.18,-.164],[.565,.157,.17,-.174],[.59,.151,.155,-.171]],20,.8);
   loft(dark,[[.524,.173,.184,-.164],[.596,.172,.18,-.17],[.619,.158,.168,-.17],[.617,.134,.146,-.17],[.54,.129,.146,-.17],[.537,0,0,-.17]],20,.82);
   ball(0x824120,0,.4,.042,.118,.204,.033,.37);
   for(let j=0;j<5;j++){
    let y=.311+.051*j,z=.174-.042*j;
    for(let t of pair){ball(brass,t*.101,y,z,.018);
     if(j<4)stick(cream,[t*.101,y,z],[-t*.101,y+.051,z-.042],.009)
    }
   }
   for(let j=0;j<8;j++)box(black,0,.03,(j-3.5)*.078,.377,.056,.045)
  }break}
 case 3:{
  at(-.037,.076,0,0,.032,-.656);
  tube(red,0,.128,0,.052,.041,.275);
  for(let i=0;i<9;i++)tube(cream,0,.03*i,0,.052-i*.001,.053-i*.001,.008);
  for(let s of pair)stick(patina,[0,.27,0],[s*.132,.446,0],.021);
  tor(patina,0,.649,0,.219,.279,.022);
  for(let i=-5;i<=5;i++){
   let x=.036*i,y=.046*i,a=.274*Math.sqrt(1-(x/.219)**2),b=.218*Math.sqrt(1-(y/.279)**2);
   stick(cream,[x,.649-a,0],[x,.649+a,0],.004);stick(cream,[-b,.649+y,0],[b,.649+y,0],.004)
  }
  at();ball(0xc2d348,.391,.136,.104,.137);
  for(let s of pair)wire(ivory,Array.from({length:15},(_,i)=>{let a=i*tau/14;return [.391+s*.14*cos(a),.136+.065*sin(a),.104+.124*Math.abs(sin(a))]}),.006);
  tube(ink,-.049,.046,0,.093,.071,.1);break}
 case 4:{
  tube(brass,0,.023,0,.48,.497,.045);tube(patina,0,.049,0,.466,.466,.008);
  at(-.12,.05,-.123);
  loft(ivory,[[0,.155,.155],[.046,.164,.164],[.156,.201,.201],[.363,.163,.163],[.52,.12,.12],[.56,.134,.134],[.594,.093,.093],[.604,0,0]],24);
  tube(patina,0,.359,0,.17,.152,.078);tor(brass,0,.535,0,.133,.133,.011,q);ball(brass,0,.631,0,.044);
  tor(brass,-.207,.317,0,.123,.163,.021);
  stick(ivory,[.119,.172,0],[.263,.339,0],.091,.056);
  stick(ivory,[.243,.31,0],[.313,.51,0],.064,.038);
  stick(brass,[.311,.505,0],[.329,.533,0],.043,.05);
  at();
  for(let s of pair){let x=s*.188,z=.193-.072*s;
   tube(cream,x,.069,z,.122,.164,.036);tube(sage,x,.17,z,.071,.125,.157);
   tube(dark,x,.25,z,.11,.11,.003);tor(brass,x,.25,z,.124,.124,.009,q);
   tor(cream,x+s*.119,.175,z,.053,.049,.012)
  }break}
 case 5:{
  let y=0;
  for(let i=0;i<3;i++){
   let w=.92-i*.155,d=.602-i*.079,h=.269-.023*i;
   at(0,y+h/2,0,0,[.1,-.22,.184][i]);
   let cl=[0x663526,patina,tan][i];
   box(cl,0,0,0,w,h,d,.05);
   box(dark,0,.008,0,w+.006,.015,d+.005,.006);
   for(let s of pair){
    let x=s*w*.326;
    box(i===2?brown:grain,x,0,0,.064,h+.014,d+.016,.013);
    box(brass,x,0,d/2+.014,.073,.067,.018,.008);
    box(brown,x,-.01,d/2+.027,.034,.022,.01);
    box(brass,s*w*.14,.014,d/2+.009,.054,.072,.024,.012);
    for(let t of pair)for(let k of pair){
     box(i===1?tan:dark,s*(w/2-.05),t*(h/2-.034),k*(d/2-.048),.118,.077,.105,.025)
    }
   }
   wire(dark,[[-w*.14,.015,d/2],[-w*.116,.015,d/2+.065],[w*.116,.015,d/2+.065],[w*.14,.015,d/2]],.018);
   if(!i)box(cream,.31,.061,.334,.121,.073,.012,0,0,0,.15);
   y+=h+.015
  }break}
 case 6:{
  box(black,0,.318,0,.936,.591,.347,.068);
  box(silver,0,.058,0,.941,.102,.351,.04);
  box(0xd5c9ab,0,.541,0,.942,.148,.36,.046);
  box(ink,-.054,.651,0,.341,.17,.282,.041);
  box(silver,-.05,.676,0,.337,.139,.299,.025);
  box(black,-.05,.666,.15,.235,.097,.008);
  box(0x53898e,-.05,.67,.162,.196,.069,.009);
  for(let s of pair){
    tube(ink,s*.333,.647,0,.076,.076,.066);tube(silver,s*.333,.686,0,.082,.082,.027);
    box(grain,.431*s,.297,0,.112,.372,.388,.042);
    ball(brass,.464*s,.46,0,.045)
  }
  box(cream,-.348,.547,.186,.122,.06,.025,.01);
  tube(red,.332,.714,0,.045,.045,.031);
  for(let [z,r,t,c] of [[.21,.269,.086,silver],[.279,.256,.081,black],[.326,.26,.033,brass],[.371,.254,.077,black],[.416,.246,.028,silver],[.429,.217,.027,ink],[.44,.174,.016,black]])tube(c,0,.302,z,r,r,t,q);
  ball(0x135271,0,.302,.448,.147,.147,.04);
  ball(0x86c7d2,-.041,.361,.487,.065,.023,.007,0,0,.48);
  ball(ivory,.044,.265,.487,.016);
  for(let i=0;i<26;i++)box(ink,.256*cos(i*tau/26),.302+.256*sin(i*tau/26),.365,.02,.019,.065,0,0,0,i*tau/26);
  break}
 case 7:{
  at(-.163,0,-.124,0,.2);
  tube(grain,0,.452,0,.018,.013,.903);
  for(let i=0;i<12;i++){
    let k=i%2?cream:0xde6a39,a=tau*i/12;
    put(new T.CylinderGeometry(.012,.412,.169,4,1,true,a,tau/12),k,0,.79,0);
    ball(k,.396*sin(a+tau/24),.708,.396*cos(a+tau/24),.112,.053,.024,0,a+tau/24);
   }
   ball(brass,0,.894,0,.028,.049,.028);
   tube(brass,0,.018,0,.105,.079,.04);
   at(.157,0,.116,0,.032);
   for(let s of pair){
    stick(tan,[.227*s,.017,.189],[.227*s,.621,-.242],.023);
    stick(tan,[.227*s,.276,.253],[.227*s,.017,-.251],.023);
    ball(brass,.232*s,.197,.071,.032);
    stick(grain,[.226*s,.621,-.244],[.226*s,.017,-.223],.019);
   }
   stick(tan,[-.24,.62,-.24],[.24,.62,-.24],.023);
   stick(tan,[-.238,.272,.248],[.238,.272,.248],.023);
   for(let i=-4;i<=4;i++){
    let x=i*.044,c=i%2?blue:ivory;
    box(c,x,.405,-.104,.044,.52,.013,0,-.584);
    box(c,x,.23,.133,.044,.257,.013,0,1.233)
   }
   box(cream,0,.535,-.164,.342,.098,.061,.025,-.58);break}
 case 8:{
  // Cello outline derives from a mirrored spline of the bouts and waist.
  at(0,.058,.037,-.11,0,-.116);
  let section=[[0,.014],[.098,.029],[.168,.076],[.186,.143],[.167,.201],[.137,.226],[.141,.252],[.099,.274],[.091,.314],[.113,.348],[.134,.353],[.121,.393],[.145,.448],[.132,.501],[.092,.536],[.039,.547],[0,.55]];
  let outline=section.concat(section.slice(1,-1).reverse().map(([x,y])=>[-x,y]));
  let shape=new T.Shape(outline.map(p=>new T.Vector2(...p)));
  let extr=(c,z,d,r)=>put(new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:true,bevelThickness:r,bevelSize:r,bevelSegments:2}),c,0,0,z);
  extr(brown,-.053,.097,.003);
  extr(0xaa471d,.046,.01,.007);extr(grain,-.066,.014,.004);
  wire(tan,[...outline,outline[0]].map(([x,y])=>[x,y,.062]),.003);
  box(ink,0,.582,.073,.048,.569,.039,.016);
  box(brown,0,.724,.036,.043,.302,.046,.011);
  box(tan,0,.891,.045,.045,.139,.049,.012);
  box(black,0,.103,.071,.042,.164,.026,.009);
  box(cream,0,.214,.086,.127,.036,.018,.005);
  for(let s of pair){
   wire(black,[[s*.079,.225,.067],[s*.06,.218,.067],[s*.067,.245,.067],[s*.082,.3,.067],[s*.064,.326,.067]],.006);
   ball(black,s*.082,.222,.068,.011);
   for(let i=0;i<2;i++){
    stick(ink,[0,.855+.052*i,.044],[s*.067,.855+.052*i,.044],.008);
    ball(black,s*.063,.855+.052*i,.044,.016,.02,.02);
    stick(cream,[s*(.009+i*.012),.096,.105],[s*(.005+i*.008),.842,.095],.0024)
   }
  }
  tor(grain,0,.964,.045,.028,.028,.014,0,q);
  stick(black,[0,.027,0],[0,-.058,0],.008);
  at();stick(brown,[-.269,.012,.115],[.346,.753,.017],.007);
  stick(cream,[-.252,.012,.127],[.346,.741,.025],.004);
  stick(ink,[-.269,.012,.114],[-.182,.116,.101],.015);
  break}
 case 9:{
  book(0,0,0,.884,.113,.512,patina,-.16);
  book(.015,.117,0,.781,.098,.511,red,.07);
  at(-.228,.217,-.074);
  tube(brass,0,.026,0,.142,.117,.046);
  ball(sage,0,.154,0,.108,.147,.108);
  tube(brass,0,.318,0,.029,.025,.217);
  tube(0xffdfae,0,.514,0,.232,.137,.261);
  for(let i=0;i<20;i++)stick(cream,[.23*sin(i*tau/20),.384,.23*cos(i*tau/20)],[.137*sin(i*tau/20),.645,.137*cos(i*tau/20)],.0045);
  for(let s of pair)tor(tan,0,.514+.13*s,0,.184-.047*s,.184-.047*s,.008,q);
  ball(brass,0,.66,0,.023);
  at(.193,.459,.037,0,.18);
  tube(patina,0,0,0,.205,.205,.136,q);
  tube(cream,0,0,.077,.186,.186,.016,q);
  tor(brass,0,0,.078,.193,.193,.012);
  for(let s of pair){
   stick(brass,[s*.09,-.132,0],[s*.151,-.246,0],.015);
   stick(brass,[s*.072,.119,0],[s*.152,.234,0],.013);
   ball(brass,s*.15,.211,0,.094,.05,.086,0,0,-s*.588)
  }
  for(let j=0;j<12;j++){
    let a=tau*j/12;stick(ink,[.148*sin(a),.148*cos(a),.09],[.173*sin(a),.173*cos(a),.09],.006)
  }
  stick(ink,[0,0,.092],[.106,.072,.092],.009);stick(ink,[0,0,.092],[-.057,.049,.092],.012);ball(red,0,0,.103,.021);break}
 default:throw Error('Unknown object: '+name)
 }
 const geometry=new T.BufferGeometry();
 for(const [key,array] of [['position',pos],['normal',nor],['color',col]])geometry.setAttribute(key,new T.Float32BufferAttribute(array,3));
 geometry.setIndex(ix);geometry.computeBoundingBox();
 const b=geometry.boundingBox,sz=b.getSize(v()),ctr=b.getCenter(v());
 const k=Math.min(1.045/Math.max(sz.x,sz.z),1.022/sz.y);
 geometry.translate(-ctr.x,-b.min.y,-ctr.z);geometry.scale(k,k,k);
 group.add(new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:.55,metalness:.07,side:T.DoubleSide})));
 return group;
};
})(THREE);


;// Ten original miniature architectural studies. Vertex-baked, no external maps.
((T)=>{
const brass=0xe2ae68,ivory=0xffefd6,warm=0xffcd74,slate=0x33445a,ink=0x172733,clay=0xb95336,cedar=0x864131,
 oak=0xc29061,sand=0xd8bc91,copper=0x45948a,leaf=0x538862,fir=0x255b50,sky=0x4988a2,sea=0x36868a;
const signs=[-1,1],P=Math.PI,H=P/2,S=Math.sin,C=Math.cos,V=(...a)=>new T.Vector3(...a);
lib.placeTitles=['Бизнес-центр','Библиотека','Садовый мост','Стадион','Уличное кафе','Вокзал','Обсерватория','Шале','Концертный зал','Ночной дом'];
lib.placeArt=function(name){
 const root=new T.Group(),paint=new Map(),batches=Array.from({length:3},()=>({p:[],n:[],c:[],idx:[]}));
 function add(g,c,x,y,z,a=0,b=0,d=0){
  const channel=c===warm||c===0xa7f5ff?2:c===brass||c===copper||c===sky||c===0xb8d5dd?1:0;
  if(!paint.has(c))paint.set(c,new T.Color(c));
  const col=paint.get(c),{p,n,c:rgb,idx}=batches[channel],off=p.length/3;
  if(a)g.rotateX(a);if(b)g.rotateY(b);if(d)g.rotateZ(d);g.translate(x,y,z);
  const vs=g.attributes.position.array,norm=g.attributes.normal.array;
  for(let j=0;j<vs.length;j+=3){
   const shade=channel===2?1:(.75+.25*norm[j+1])*(.71+.29*Math.min(1,vs[j+1]*2.1));
   p.push(vs[j],vs[j+1],vs[j+2]);n.push(norm[j],norm[j+1],norm[j+2]);rgb.push(col.r*shade,col.g*shade,col.b*shade)
  }
  if(g.index)for(let v of g.index.array)idx.push(v+off);
  else for(let i=0;i<vs.length/3;i++)idx.push(i+off);
  g.dispose()
 }
 function box(c,x,y,z,w,h,l,...r){add(new T.BoxGeometry(w,h,l),c,x,y,z,...r)}
 function cone(c,x,y,z,t,r,h,k=20,...a){add(new T.CylinderGeometry(t,r,h,k),c,x,y,z,...a)}
 function orb(c,x,y,z,w,h=w,l=w){add(new T.SphereGeometry(1,10,7).scale(w,h,l),c,x,y,z)}
 function rim(c,x,y,z,r,t,...a){add(new T.TorusGeometry(r,t,5,28),c,x,y,z,...a)}
 function rope(c,pts,r,n=12){add(new T.TubeGeometry(new T.CatmullRomCurve3(pts),n,r,5),c,0,0,0)}
 function tree(x,z,h,y=0){
  cone(cedar,x,y+h*.21,z,.016,.022,h*.42,6);
  for(let i=0;i<3;i++)cone([fir,leaf,0x75a760][i],x,y+h*(.4+i*.197),z,.006,h*(.228-.04*i),h*.445,10)
 }
 function terrace(w,d){box(sand,0,.031,0,w,.062,d);box(ivory,0,.064,0,w*.966,.018,d*.96)}
 function dome(x,y,z,r,c,h=r){
  add(new T.SphereGeometry(1,24,9,0,2*P,0,H).scale(r,h,r),c,x,y,z);
  for(let i=0;i<8;i++){
   let a=i*P/4;
   rope(brass,[0,.25,.5,.75,1].map(j=>V(x+C(a)*r*C(j*H),y+h*S(H*j),z+S(a)*r*C(j*H))),.006,7)
  }rim(brass,x,y,z,r,.013,H)
 }
 function lamp(x,y,z,h){
  cone(ink,x,y+h*.5,z,.009,.014,h,7);orb(warm,x,y+h,z,.033);cone(brass,x,y+h+.034,z,.008,.041,.025,8)
 }
 function clock(x,y,z,r){
  cone(ivory,x,y,z,r,r,.025,24,H);rim(brass,x,y,z+.012,r,.012);
  box(ink,x-r*.21,y+r*.14,z+.017,r*.54,.011,.01,0,0,-.64);
  box(ink,x+r*.23,y+r*.27,z+.017,r*.76,.011,.01,0,0,.87)
 }
 function ridge(x,y,z,w,d,c,slant){
  for(let s of signs)box(c,x+s*w*.25,y,z,w*.5/C(slant),.037,d,0,0,-s*slant)
 }
 function frontWindows(x,y,z,num,gap,w,h,c){
  for(let j=0;j<num;j++){
   let dx=x+(j-(num-1)/2)*gap;
   box(ink,dx,y,z,w+.025,h+.027,.028);box(c,dx,y,z+.015,w,h,.011);
   box(oak,dx,y,z+.023,.012,h,.009)
  }
 }
 switch(name){
 case 'Работа':{
  terrace(.89,.65);
  for(let [x,z,w,d,k] of [[-.206,-.112,.36,.32,9],[.171,-.009,.297,.335,6],[-.08,.156,.35,.169,3]]){
   for(let i=0;i<k;i++){
    const y=.075+i*.09,a=i>=k-2?.82:1,ww=w*a,dd=d*a;
    box(i%3===0?0x28516b:sky,x,y+.04,z,ww,.085,dd);
    box(i%3===0?brass:0xb8d5dd,x,y+.083,z,ww+.037,.015,dd+.038);
    for(let j=-1;j<=1;j++){
     let m=(i*3+j+7)%5;
     box(m===0?warm:m===3?0x91bbc7:0x3d7891,x+j*ww*.278,y+.046,z+dd*.503,ww*.22,.055,.007);
     box(m===2?warm:0x316180,x+ww*.503,y+.046,z+j*dd*.279,.007,.055,dd*.215)
    }
   }
   for(let s of signs)box(ivory,x+s*w*.464,.075+(k-2)*.045,z+d*.5,.02,(k-2)*.09,.027);
   box(leaf,x,.084+k*.09,z,w*.68,.02,d*.67);
   box(slate,x-.045,.12+k*.09,z,.087,.072,.082)
  }
  for(let i=0;i<3;i++)orb(leaf,.204+i*.069,.128,.234,.049,.071,.051);
  lamp(-.36,.07,.263,.155);break;
 }
 case 'Учёба':{
  terrace(.93,.674);
  box(sand,0,.286,-.052,.778,.436,.427);box(ink,0,.303,.178,.755,.369,.041);
  frontWindows(0,.283,.21,5,.131,.077,.224,warm);
  for(let j=0;j<3;j++)box(ivory,0,.081+j*.033,.29,.864-j*.064,.035,.24-j*.068);
  for(let j=-2.5;j<3;j++){
   let x=j*.137;cone(ivory,x,.324,.271,.027,.036,.367,10);
   for(let y of [.161,.479])box(brass,x,y,.271,.081,.035,.081)
  }
  box(ivory,0,.514,-.009,.875,.081,.679);
  box(brass,0,.558,-.009,.907,.016,.697);
  cone(sand,0,.618,-.031,.245,.245,.112,24);
  for(let j=0;j<16;j++)box(slate,.244*S(j*P/8),.619,-.031+.244*C(j*P/8),.045,.072,.012,0,j*P/8);
  dome(0,.68,-.031,.263,copper,.217);
  cone(sand,0,.918,-.031,.031,.051,.071);orb(brass,0,.976,-.031,.03);break;
 }
 case 'Прогулка':{
  add(new T.CylinderGeometry(.49,.455,.065,28).scale(1,1,.79),sea,0,.0325,0);
  for(let s of signs){
   orb(fir,s*.353,.073,0,.145,.127,.303);
   for(let j=0;j<4;j++)orb(j%2?leaf:0x82a65c,s*(.34+.047*S(j*2)),.138,(j-1.5)*.127,.077,.067,.082);
   tree(.36*s,-.206,s>0?.36:.52,.105)
  }
  const path=(u,z,offset)=>V((u-.5)*.862,.149+.19*S(P*u)+offset,z);
  for(let i=0;i<17;i++){
   let u=(i+.5)/17,p=path(u,0,0);
   box(i%2?0xaf5541:0xca6c46,p.x,p.y,0,.057,.049,.242,0,0,Math.atan(.69*C(P*u)))
  }
  for(let s of signs){
   for(let [offset,r] of [[-.019,.028],[.113,.016],[.067,.008]])rope(offset===.113?brass:cedar,Array.from({length:9},(_,i)=>path(i/8,s*.109,offset)),r,20);
   for(let i=0;i<7;i++){let p=path(i/6,s*.109,.05);box(clay,p.x,p.y,p.z,.025,.16,.025);orb(brass,p.x,p.y+.087,p.z,.021)}
  }
  for(let i=0;i<4;i++)box(0x84d8d1,.112*S(i*4),.067,.17+i*.053,.087,.004,.012);
  lamp(-.314,.132,.223,.245);break;
 }
 case 'Спорт':{
  function oval(c,y,rx,rz,thick){
   let pts=Array.from({length:21},(_,i)=>V(rx*S(i*P/10),y,rz*C(i*P/10)));rope(c,pts,thick,40)
  }
  add(new T.CylinderGeometry(.433,.397,.103,32).scale(1,1,.72),slate,0,.052,0);
  box(leaf,0,.107,0,.51,.021,.281);
  for(let s of signs){box(ivory,0,.12,s*.122,.47,.007,.008);box(ivory,s*.231,.12,0,.008,.007,.244)}
  box(ivory,0,.12,0,.009,.007,.244);rim(ivory,0,.12,0,.056,.005,H);
  for(let i=0;i<4;i++)oval(i%2?0x3862a6:0xba493d,.135+.043*i,.349+.029*i,.215+.025*i,.033);
  for(let i=0;i<32;i++){
   let a=i*P/16;box(i%4===0?brass:ivory,.442*S(a),.19,.307*C(a),.022,.259,.024,.27,a);
  }
  oval(ivory,.311,.453,.32,.038);oval(brass,.339,.418,.29,.012);
  for(let s of signs)for(let j of signs){
   let x=s*.333,z=j*.244;
   cone(slate,x,.337,z,.012,.022,.562,8);
   box(ink,x,.621,z,.172,.099,.04);for(let i=-1;i<=1;i++)box(0xa7f5ff,x+i*.049,.623,z+.023,.038,.068,.014)
  }break;
 }
 case 'Общение':{
  terrace(.865,.72);
  box(0xdfae78,0,.378,-.115,.705,.61,.411);
  box(slate,0,.248,.111,.677,.346,.045);
  frontWindows(0,.242,.145,3,.214,.164,.244,warm);
  frontWindows(0,.557,.107,3,.208,.109,.155,sky);
  box(ivory,0,.677,-.112,.78,.041,.48);
  add(new T.CylinderGeometry(.304,.509,.182,4,1,false,P/4).scale(1.07,1,.64),slate,0,.788,-.109);
  box(brass,0,.876,-.109,.494,.026,.298);
  box(ivory,.208,.846,-.19,.072,.201,.062);
  for(let i=-4;i<=4;i++){
   let c=i%2?ivory:0xb33130;
   box(c,i*.082,.404,.2,.082,.026,.223,.38);
   ballDrop(c,i*.082);
  }
  function ballDrop(c,x){orb(c,x,.357,.302,.041,.048,.018)}
  for(let s of signs){
   let x=s*.238;
   cone(ink,x,.145,.299,.012,.024,.16,8);cone(brass,x,.222,.299,.093,.093,.019);
   for(let j of signs){cone(cedar,x+j*.112,.118,.281,.015,.021,.094,6);cone(copper,x+j*.112,.169,.281,.045,.045,.027,10)}
  }break;
 }
 case 'Поездка':{
  terrace(.99,.605);
  for(let j=-4;j<=4;j++)box(oak,j*.107,.025,.39,.051,.047,.21);
  for(let s of signs){
   box(ink,0,.059,.399+s*.066,.996,.021,.017);
   box(cedar,s*.303,.256,-.06,.323,.365,.369);
   frontWindows(s*.308,.262,.134,2,.119,.078,.16,warm);
   ridge(s*.307,.472,-.055,.358,.464,copper,.42);
   box(brass,s*.305,.42,.225,.337,.019,.225);
   for(let j of signs)box(ink,s*.306+j*.127,.252,.294,.019,.361,.02)
  }
  box(clay,0,.367,-.043,.307,.593,.46);
  box(sand,0,.62,-.04,.349,.256,.478);
  clock(0,.617,.207,.104);
  box(ink,0,.245,.195,.177,.33,.03);
  box(ivory,0,.757,-.04,.363,.038,.498);
  add(new T.CylinderGeometry(.048,.263,.196,4,1,false,P/4).scale(1,1,1.34),copper,0,.862,-.04);
  orb(brass,0,.976,-.04,.032);break;
 }
 case 'Хобби':{
  cone(sand,0,.049,0,.457,.49,.099,32);
  cone(ivory,0,.258,0,.329,.365,.33,32);
  for(let i=0;i<18;i++){let a=i*P/9;box(i%3?sky:warm,.349*S(a),.282,.349*C(a),.063,.152,.017,0,a)}
  cone(slate,0,.43,0,.369,.369,.063,32);dome(0,.452,0,.36,0x428186,.337);
  for(let i=0;i<5;i++){
   let r=.19+i*.1;
   cone(i%2?slate:brass,r*.74,.546+r*.521,r*.424,.086,.086,.105,18,1.024,1.05)
  }
  cone(ink,.483,.886,.279,.077,.077,.013,16,1.024,1.05);
  for(let i=0;i<4;i++)box(oak,-.083,.099+i*.027,.431-i*.032,.16,.045,.11);
  box(cedar,-.083,.187,.356,.139,.205,.032);break;
 }
 case 'Отдых':{
  orb(fir,0,.114,-.041,.476,.114,.352);
  for(let s of signs)tree(s*.338,-.14,.481-.142*s,.12);
  box(cedar,0,.274,.043,.475,.203,.442);
  for(let i=0;i<14;i++)box(cedar,0,.345+i*.033,.045,.523-i*.036,.035,.438);
  ridge(0,.526,.054,.708,.586,slate,1.008);
  for(let i=0;i<8;i++)box(warm,0,.357+i*.047,.269,.414-.051*i,.048,.014);
  box(cedar,0,.476,.285,.022,.504,.024);
  box(cedar,0,.424,.286,.373,.022,.028);
  box(oak,0,.227,.302,.625,.071,.229);
  for(let i=0;i<3;i++)box(sand,0,.046+i*.06,.438-i*.042,.216,.071,.111);
  box(0x8e7766,.152,.63,-.065,.082,.375,.081);lamp(-.24,.265,.355,.141);break;
 }
 case 'Музыка':{
  add(new T.CylinderGeometry(.461,.483,.115,28).scale(1,1,.8),oak,0,.058,0);
  box(ink,0,.223,0,.691,.284,.413);frontWindows(0,.217,.221,7,.093,.063,.171,warm);
  // Curving concert shell, fan of vaulted copper sails.
  for(let i=-2;i<=2;i++){
   let h=.27+.284*(1-Math.abs(i)/2);
   let g=new T.SphereGeometry(1,14,8,0,P*2,0,H),v=g.attributes.position;
   for(let j=0;j<v.count;j++){
    let x=v.getX(j),y=v.getY(j),z=v.getZ(j);
    v.setXYZ(j,.147*x+.045*y*i,h*y,.327*z-.112*y)
   }
   g.computeVertexNormals();add(g,i%2?copper:ivory,i*.155,.358,0);
   rope(brass,[V(.155*i,.358,.327),V(.176*i,.358+h*.64,.184),V(.2*i,.358+h,-.112),V(i*.155,.358,-.327)],.009,14)
  }
  box(brass,0,.353,0,.859,.033,.491);
  for(let j=0;j<3;j++)box(ivory,0,.026+j*.044,.396-j*.043,.565,.052,.107);break;
 }
 case 'Сон':{
  terrace(.748,.58);
  box(0x364e80,-.06,.274,-.044,.464,.423,.381);
  frontWindows(-.06,.26,.151,2,.218,.121,.155,warm);
  for(let i=0;i<10;i++)box(0x364e80,-.06,.476+i*.031,-.044,.462-.046*i,.034,.38);
  ridge(-.06,.581,-.047,.618,.519,ink,.912);
  cone(warm,-.06,.555,.158,.058,.058,.032,20,H);rim(brass,-.06,.555,.181,.06,.009);
  box(cedar,-.21,.66,-.131,.063,.335,.091);
  tree(.26,.039,.427,.072);
  // True extruded crescent moon.
  let shape=new T.Shape();shape.absarc(0,0,.134,P*.27,P*1.73,false);
  const x=.134*C(P*.27)-.066,y=.134*S(P*.27),a=Math.atan2(y,x);
  shape.absarc(.066,0,Math.hypot(x,y),-a,a,true);
  add(new T.ExtrudeGeometry(shape,{depth:.022,bevelEnabled:false,curveSegments:15}),warm,.194,.84,-.115,0,.3,-.31);
  break;
 }
 default:throw new Error('Unknown location '+name)
 }
 for(let i=0;i<3;i++){
  const {p,n,c,idx}=batches[i];if(!idx.length)continue;
  const g=new T.BufferGeometry();g.setIndex(idx);
  for(const [key,arr] of [['position',p],['normal',n],['color',c]])g.setAttribute(key,new T.Float32BufferAttribute(arr,3));
  root.add(new T.Mesh(g,i===2?new T.MeshBasicMaterial({vertexColors:true}):new T.MeshStandardMaterial({vertexColors:true,roughness:i?.34:.77,metalness:i?.33:.025})))
 }
 root.name=name;return root
}
})(THREE);


;// Cast metal and cloisonné miniatures. One vertex-painted draw per object.
((T)=>{
lib.emblemTitles=['Часовой механизм','Сова','Роза ветров','Кубок','Сплетённые кольца','Парусник','Палитра','Гамак','Скрипичный ключ','Луна со звездой'];
lib.emblemArt=function(name){
 const V=(...q)=>new T.Vector3(...q),pi=Math.PI,t=2*pi,{cos,sin}=Math,
 gold=0xe8ac53,honey=0xac5d26,pale=0xffe6ab,dark=0x302329,blue=0x174658,jade=0x21877d,red=0xc6422e,ivory=0xfaf3db;
 let pos=[],norm=[],color=[],idx=[];
 function bake(g,c,x=0,y=0,z=0,rx=0,ry=0,rz=0){
 g.rotateX(rx).rotateZ(rz).rotateY(ry).translate(x,y,z);
 let n=pos.length/3,a=g.attributes.position.array,b=g.attributes.normal.array,k=new T.Color(c);
 for(let j=0;j<a.length;j+=3){let l=.68+.32*Math.min(1,a[j+1]*4);pos.push(a[j],a[j+1],a[j+2]);norm.push(b[j],b[j+1],b[j+2]);color.push(k.r*l,k.g*l,k.b*l)}
 if(g.index)for(let i of g.index.array)idx.push(n+i);else for(let i=0;i<a.length/3;i++)idx.push(n+i);g.dispose()
 }
 function ball(c,x,y,z,w,h=w,d=w,...rot){bake(new T.SphereGeometry(1,12,8).scale(w,h,d),c,x,y,z,...rot)}
 function ring(c,x,y,z,r,w,...rot){bake(new T.TorusGeometry(r,w,8,32),c,x,y,z,...rot)}
 function rod(c,a,b,w,d=w){let A=V(...a),B=V(...b),g=new T.CylinderGeometry(d,w,A.distanceTo(B),10);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),B.clone().sub(A).normalize()));bake(g,c,...A.lerp(B,.5).toArray())}
 function path(c,a,r,n=32){bake(new T.TubeGeometry(new T.CatmullRomCurve3(a.map(q=>V(...q))),n,r,7),c)}
 function vase(c,P){bake(new T.LatheGeometry(P.map(p=>new T.Vector2(...p)),28),c)}
 function slab(c,shape,d,b=.009,...rot){bake(new T.ExtrudeGeometry(shape,{depth:d,bevelThickness:b,bevelSize:b,bevelSegments:2,curveSegments:18}).translate(0,0,-d/2),c,...rot)}
 function patch(c,rows,cols,fn){
 let p=[],f=[],g=new T.BufferGeometry();for(let j=0;j<=rows;j++)for(let k=0;k<=cols;k++){p.push(...fn(j/rows,k/cols));let a=j*(cols+1)+k;if(j*k)f.push(a-cols-2,a-cols-1,a,a,a-1,a-cols-2)}
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(f);g.computeVertexNormals();bake(g,c)
 }
 function stand(r=.265){vase(blue,[[0,0],[r,0],[r,.047],[r*.91,.066],[0,.066]]);ring(gold,0,.048,0,r,.011,pi/2)}
 const both=[-1,1];
 switch(name){
 case 'Работа':{
 stand(.34);
 for(let [x,y,r,teeth,c,z] of [[-.16,.428,.274,13,gold,0],[.255,.72,.191,9,pale,0],[.252,.246,.174,9,honey,.015]]){
 let R=r*.89,shape=new T.Shape();
 for(let i=0;i<teeth*4;i++){let a=t*i/(teeth*4),l=(i%4<2?r:R);shape[i?'lineTo':'moveTo'](l*cos(a),l*sin(a))}
 shape.closePath();let hole=new T.Path();hole.absarc(0,0,.68*r,0,t,true);shape.holes.push(hole);slab(c,shape,.087,.006,x,y,z);
 rod(honey,[x,.06,-.12],[x,y,-.12],.022);rod(blue,[x,y,-.15],[x,y,.1],r*.225);ball(pale,x,y,.11,r*.13,r*.13,.021);
 for(let i=0;i<6;i++){let a=i*pi/3;rod(c,[x,y,z],[x+.72*r*cos(a),y+.72*r*sin(a),z],r*.075)}
 ring(honey,x,y,z+.049,.78*r,.008)
 }break}
 case 'Учёба':
 stand(.29);ball(honey,0,.37,0,.315,.35,.242);ball(pale,0,.35,.133,.237,.256,.134);
 for(let s of both){
 ball(blue,s*.254,.362,.035,.1,.286,.14,0,0,s*.15);
 rod(honey,[s*.192,.712,0],[s*.34,.982,-.012],.119,.001);
 for(let j=-1;j<=1;j++)ball(gold,s*.12+.051*j,.114,.159,.029,.047,.077);
 for(let i=0;i<3;i++)for(let j=0;j<=i;j++)ball(gold,(.032+j*.066)*s,.438-i*.084,.261-j*.015,.029,.046,.014,0,0,s*.3)
 }
 ball(honey,0,.686,0,.346,.254,.229);
 for(let s of both){
 ball(gold,s*.15,.694,.175,.179,.171,.099);ball(blue,s*.15,.69,.241,.114,.113,.058);ring(pale,s*.15,.69,.276,.113,.014);
 ball(dark,s*.15,.69,.286,.069,.072,.025);ball(ivory,s*.15+.021,.719,.31,.018);
 rod(pale,[s*.018,.767,.253],[s*.316,.877,.153],.034,.009)}
 rod(gold,[0,.651,.241],[0,.508,.294],.062,.001);break;
 case 'Прогулка':
 stand(.22);rod(honey,[0,0,-.045],[0,.52,-.045],.043);
 ring(honey,0,.504,0,.418,.042);ring(pale,0,.504,.025,.435,.012);
 for(let i=0;i<8;i++){
 let r=i%2?.28:.471,a=i*pi/4;
 for(let s of both){
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([0,0,.132,0,r,0,.091*s,.091,.02,.091*s,.091,.02,0,r,0,0,0,-.086],3));g.computeVertexNormals();bake(g,i===0?(s>0?red:0xed7750):(s>0?gold:blue),0,.504,0,0,0,a)}
 a+=pi/8;ball(pale,.419*sin(a),.504+.419*cos(a),.037,.022)}
 ball(gold,0,.504,.13,.066,.066,.04);break;
 case 'Спорт':
 stand(.25);
 for(let s of both)path(gold,[[s*.257,.798,0],[s*.414,.81,0],[s*.402,.666,0],[s*.215,.5,0],[s*.11,.434,0]],.029);
 vase(gold,[[0,.065],[.203,.065],[.203,.104],[.099,.16],[.041,.216],[.052,.355],[.133,.425],[.19,.463],[.251,.56],[.311,.878],[.282,.878],[.227,.585],[.14,.487],[0,.448]]);
 for(let [r,y] of [[.117,.147],[.07,.305],[.306,.879],[.288,.813]])ring(pale,0,y,0,r,.014,pi/2);
 ball(blue,0,.668,.277,.095,.095,.015);ring(pale,0,.668,.283,.089,.01);ball(gold,0,.668,.296,.034);break;
 case 'Общение':
 stand(.353);
 for(let s of both){let a=.66*s;
 ring(s>0?gold:0xe0dfd2,s*.149,.434,0,.306,.067,0,a);
 for(let j=0;j<12;j++){
 let u=j*pi/6;ball(s>0?blue:honey,s*.149+.366*cos(u)*cos(a),.434+.366*sin(u),-.366*cos(u)*sin(a),.022)
 }}
 break;
 case 'Поездка':
 for(let i=0;i<8;i++)ball(i%2?blue:jade,.108*(i-3.5),.065,.025,.108,.061,.088);
 patch(honey,5,18,(u,v)=>[(v-.5)*(.711+u*.32),.092+.151*u+.056*(2*v-1)**4,.152*sin(pi*v)*u]);
 patch(blue,5,18,(u,v)=>[(v-.5)*(.711+u*.32),.092+.151*u+.056*(2*v-1)**4,-.152*sin(pi*v)*u]);
 for(let s of both)path(gold,Array.from({length:14},(_,j)=>{let v=j/13;return [(v-.5)*1.03,.243+.056*(2*v-1)**4,.152*sin(pi*v)*s]}),.019);
 rod(honey,[-.034,.105,0],[-.034,.971,0],.024,.013);
 for(let s of both){
 let sail=(u,v)=>[-.034+s*(.023+.403*(1-u)*v),.33+u*(s>0?.537:.452)-.071*sin(pi*v)*(1-u),.162*sin(v*pi)*(1-u)+.054*sin(u*pi)];
 patch(s>0?ivory:gold,10,9,sail);path(pale,Array.from({length:11},(_,i)=>sail(i/10,1)),.011);
 rod(gold,sail(0,0),sail(0,1),.009)}
 patch(red,4,5,(u,v)=>[-.035-.188*v,.966-.079*u*(1-v),.024*sin(v*t)]);break;
 case 'Хобби':{
 let a=new T.Shape();a.moveTo(-.24,-.118);a.bezierCurveTo(-.52,-.088,-.455,.27,-.15,.349);a.bezierCurveTo(.15,.452,.53,.169,.45,-.082);a.bezierCurveTo(.36,-.414,-.22,-.42,-.124,-.276);a.bezierCurveTo(.019,-.134,-.074,-.101,-.24,-.118);
 let hole=new T.Path();hole.absarc(-.208,.033,.068,0,t,true);a.holes.push(hole);
 slab(0xbd7342,a,.052,.015,0,.397,0,-.215);
 [red,0xf7ad27,ivory,jade,0x3969c4,0x633469].forEach((c,i)=>{let u=2.37-i*.592;ball(c,.33*cos(u),.405+.26*sin(u),.065-.052*sin(u),.072,.059,.033)});
 for(let s of both){
 let f=u=>[.415*s*(u-.48),u,.189-.13*u];rod(blue,f(.042),f(.694),.012,.027);rod(gold,f(.694),f(.818),.032,.04);
 ball(s>0?jade:dark,...f(.887),.042,.105,.045,0,0,-s*.39)}
 break}
 case 'Отдых':
 for(let s of both){
 ball(gold,s*.349,.052,0,.182,.052,.127);
 path(honey,[[s*.333,.054,0],[s*.386,.361,0],[s*.326,.702,0]],.031);
 for(let i=0;i<8;i++){
 let a=i*t/8;
 patch(i%2?jade:0x4a704b,9,2,(u,v)=>{let r=.232*u,d=(v-.5)*.119*sin(pi*u);return [s*.326+r*cos(a)-d*sin(a),.694+.105*sin(pi*u)-.104*u+.03*cos(a)*u-.026*Math.abs(2*v-1),r*sin(a)+d*cos(a)]})}
 ball(gold,s*.326,.701,0,.06)}
 for(let j=0;j<7;j++)patch(j%2?ivory:red,15,2,(u,v)=>{let k=(j+v)/7-.5;return [(u-.5)*.75,.484-.293*sin(pi*u)+.155*k*k,.35*k*sin(pi*u)]});
 break;
 case 'Музыка':
 stand(.23);rod(honey,[0,.049,-.048],[0,.214,-.041],.018);
 path(gold,[[-.148,.176,.082],[-.125,.096,.051],[.023,.093,0],[.062,.22,-.011],[-.048,.727,-.046],[-.03,.88,-.012],[.05,.962,.015],[.101,.878,.074],[.058,.735,.097],[-.174,.539,.081],[-.198,.368,.041],[-.07,.27,.047],[.122,.275,.059],[.176,.42,.088],[.067,.522,.101],[-.054,.464,.113],[-.042,.373,.124]],.034,76);
 ball(gold,-.148,.176,.082,.062);ball(pale,-.042,.373,.124,.036);break;
 case 'Сон':{
 let a=new T.Shape();a.moveTo(.166,.416);a.bezierCurveTo(-.564,.508,-.649,-.398,-.031,-.438);a.bezierCurveTo(.232,-.462,.399,-.22,.411,-.057);a.bezierCurveTo(.151,-.554,-.559,.135,.166,.416);
 slab(gold,a,.118,.018,0,.46,0);
 for(let i=0;i<8;i++){let u=i*.316+2.2;ball(i%2?blue:pale,-.017+.289*cos(u),.46+.349*sin(u),.08,.016)}
 rod(pale,[.154,.854,0],[.154,.601,0],.006);
 for(let j=0;j<5;j++){
 let u=t*j/5;
 for(let s of both){let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([0,0,.044,0,.146,0,.044*s,.061,0],3));g.computeVertexNormals();bake(g,s>0?pale:honey,.154,.463,.02,0,0,u)}}
 break}
 }
 let geometry=new T.BufferGeometry();for(let [key,a] of [['position',pos],['normal',norm],['color',color]])geometry.setAttribute(key,new T.Float32BufferAttribute(a,3));
 geometry.setIndex(idx);geometry.computeBoundingBox();let box=geometry.boundingBox,center=box.getCenter(V());geometry.translate(-center.x,-box.min.y,-center.z);
 let material=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:42,specular:0xf6cb83});
 material.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
 vec3 reflected=reflect(normalize(-vViewPosition),normal);
 float strip=pow(max(0.,1.-abs(.32-reflected.y+.12*reflected.x)),11.);
 float edge=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
 outgoingLight+=diffuseColor.rgb*(strip*.67+edge*.4)+vec3(.14,.12,.08)*strip;
 #include <opaque_fragment>
 `)};
 let group=new T.Group();group.add(new T.Mesh(geometry,material));return group
}
})(THREE)


;// SETKA orbital series. Each tiny assembly is baked into finish batches.
((T)=>{
lib.orbitalTitles=['Спутник','Гологлобус','Луноход','Аэробайк','Антенны','Ракета','Робот','Парящий сад','Аудиосистема','Капсула сна'];
const ink=0x121d35, steel=0x586886, white=0xe0eff4, silver=0x95aec3, blue=0x224a92, brass=0xcc8043, mint=0x35baa8, ruby=0xc53846;
const glow=0x53faff,orange=0xffae50, violet=0xc390ff, pink=0xff77aa, ice=0x58ccff;
const side=[-1,1],pi=Math.PI,q=pi/2;
lib.orbitalArt=function(name){
 const out=new T.Group(),batches=Array.from({length:3},()=>({p:[],n:[],c:[],i:[]}));
 let frame=new T.Matrix4();
 function local(x,y,z,a=0,b=0,c=0){
   return new T.Matrix4().makeRotationFromEuler(new T.Euler(a,b,c,'YXZ')).setPosition(x,y,z)
 }
 function nest(x,y,z,a,b,c,fn){const old=frame;frame=old.clone().multiply(local(x,y,z,a,b,c));fn();frame=old}
 function add(geo,color,matrix){
    const b=batches[color===ice?2:[glow,orange,violet,pink].includes(color)?1:0],off=b.p.length/3;
    geo.applyMatrix4(frame.clone().multiply(matrix));
    const {position:p,normal:n}=geo.attributes,rgb=new T.Color(color);
    for(let j=0;j<p.count;j++){
      b.p.push(p.getX(j),p.getY(j),p.getZ(j));b.n.push(n.getX(j),n.getY(j),n.getZ(j));b.c.push(rgb.r,rgb.g,rgb.b);
    }
    const idx=geo.index?.array;
    for(let k=0;k<(idx?idx.length:p.count);k++)b.i.push(off+(idx?idx[k]:k));
    geo.dispose()
 }
 function hull(c,x,y,z,w,h,d,r=.02,a=0,b=0,t=0){
    const g=new T.BoxGeometry(w,h,d,r?3:1,r?3:1,r?3:1);
    if(r){
     const p=g.attributes.position,n=g.attributes.normal;
     r=Math.min(r,w*.49,h*.49,d*.49);
     for(let i=0;i<p.count;i++){
       let v=new T.Vector3().fromBufferAttribute(p,i);
       const u=v.clone();
       for(let [k,m] of [['x',w],['y',h],['z',d]]){
        const hi=m/2-r;
        u[k]=Math.sign(v[k])*hi;
        if(Math.abs(v[k])<m*.45)v[k]=u[k];
       }
       const normal=v.sub(u).normalize();v.copy(u).addScaledVector(normal,r);
       p.setXYZ(i,v.x,v.y,v.z);n.setXYZ(i,normal.x,normal.y,normal.z)
     }
    }
    add(g,c,local(x,y,z,a,b,t))
 }
 function drum(c,x,y,z,r,h,bottom=r,a=0,b=0,t=0,N=16){add(new T.CylinderGeometry(r,bottom,h,N),c,local(x,y,z,a,b,t))}
 function tor(c,x,y,z,r,t,a=0,b=0,d=0){add(new T.TorusGeometry(r,t,5,24),c,local(x,y,z,a,b,d))}
 function orb(c,x,y,z,w,h=w,d=w,a=0,b=0,t=0){add(new T.SphereGeometry(1,14,9).scale(w,h,d),c,local(x,y,z,a,b,t))}
 function strut(c,A,B,r){
   const a=new T.Vector3(...A),b=new T.Vector3(...B),v=b.clone().sub(a);
   const geo=new T.CylinderGeometry(r,r,v.length(),7);
   const m=new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()));
   add(geo,c,m.setPosition(a.lerp(b,.5)))
 }
 function dish(rad){
   drum(steel,0,-rad*.13,0,rad*.95,rad*.28,rad*.25);
   drum(white,0,.022,0,rad,.04,rad*.70);
   tor(brass,0,.042,0,rad,.008,q);
   for(let a=0;a<3;a++){let u=a*2*pi/3;strut(steel,[.82*rad*Math.cos(u),.04,.82*rad*Math.sin(u)],[0,rad*.87,0],.009)}
   orb(glow,0,.89*rad,0,.026)
 }
 function platform(r){
  drum(ink,0,.045,0,r,.09,r*.91);
  drum(silver,0,.104,0,r*.95,.044,r);
  tor(glow,0,.066,0,r,.009,q);
  drum(ink,0,.14,0,r*.76,.04,r*.88);
  tor(brass,0,.158,0,r*.73,.012,q)
 }
 switch(name){
 case 'Работа':
   nest(0,.51,0,0,.09,.26,()=>{
     drum(brass,0,0,0,.151,.32,.151,0,0,0,10);
     for(let sign of side){
      drum(ink,0,sign*.135,0,.163,.04);
      drum(white,0,sign*.18,0,.16,.055,.16,0,0,0,10);
      nest(sign*.395,0,0,-.35,0,0,()=>{
       hull(silver,0,0,0,.36,.357,.031,.011);
       hull(blue,0,0,.02,.338,.332,.018,0);
       for(let j=-1;j<2;j++){
        hull(j?steel:glow,j*.085,0,.031,.006,.325,.004,0);
        hull(j?steel:glow,0,j*.082,.032,.331,.005,.004,0)
       }
       hull(brass,-sign*.217,0,0,.12,.057,.048,.011)
      })
     }
     nest(0,.249,.02,.73,0,-.4,()=>dish(.212));
     drum(ink,0,-.251,0,.074,.1,.122);drum(glow,0,-.3,0,.10,.015)
   });break;
 case 'Учёба':
   platform(.394);
   for(let i=0;i<3;i++)tor(i===1?glow:blue,0,.186+.045*i,0,.124+.025*i,.008,q);
   drum(ice,0,.272,0,.165,.196,.038);
   nest(0,.605,0,0,0,-.23,()=>{
     orb(ice,0,0,0,.323);
     for(let j=-2;j<=2;j++)tor(glow,0,j*.103,0,Math.sqrt(.33**2-(j*.103)**2),.0045,q);
     for(let j=0;j<6;j++)tor(glow,0,0,0,.33,.0045,0,j*pi/6);
     tor(brass,0,0,0,.403,.015,q+.29);orb(orange,.402,0,0,.033)
   });break;
 case 'Прогулка':
   hull(ink,0,.285,0,.74,.153,.45,.052);
   hull(white,0,.392,0,.782,.123,.48,.05);
   hull(blue,.167,.472,0,.355,.045,.406,.01);
   for(let i=-2;i<=2;i++)hull(silver,.167+i*.061,.496,0,.006,.004,.39,0);
   for(let s of side){
    hull(orange,.386,.386,s*.129,.024,.045,.11,.006);
    for(let j=-1;j<=1;j++){
     let x=.317*j;
     strut(steel,[x-.07,.32,s*.19],[x,.163,s*.337],.033);
     nest(x,.151,s*.323,0,s===1?0:pi,0,()=>{
      drum(ink,0,0,0,.15,.137,.15,q,0,0,14);
      drum(silver,0,0,.076,.108,.026,.108,q,0,0,10);
      tor(brass,0,0,.092,.073,.013);drum(ink,0,0,.099,.044,.02,.044,q)
     })
    }
   }
   drum(steel,-.2,.602,0,.033,.304);drum(brass,-.2,.56,0,.046,.076);
   nest(-.2,.77,0,0,.28,0,()=>{
    hull(white,0,0,0,.31,.136,.146,.04);
    for(let s of side){drum(ink,s*.077,0,.078,.057,.04,.057,q);orb(glow,s*.077,0,.103,.031,.031,.014)}
   });break;
 case 'Спорт':
   for(let s of side){
    nest(s*.371,.245,0,0,0,0,()=>{
     tor(ink,0,0,0,.166,.054);
     for(let k of side){tor(glow,0,0,k*.041,.163,.014);tor(steel,0,0,k*.023,.124,.013)}
     tor(brass,0,0,0,.102,.01)
    });
    strut(steel,[.05,.31,s*.089],[.35,.31,s*.082],.031);
    strut(ruby,[-.32,.32,s*.074],[-.072,.304,s*.09],.046);
    orb(white,.123,.404,s*.096,.229,.08,.046,0,0,.21);
    hull(orange,-.373,.446,s*.071,.086,.031,.063,.009)
   }
   orb(ruby,0,.341,0,.307,.121,.12);
   hull(ink,-.163,.444,0,.339,.066,.161,.032,0,0,-.095);
   orb(white,.219,.481,0,.196,.105,.129,0,0,-.201);
   orb(blue,.184,.555,0,.126,.064,.087,0,0,-.301);
   strut(ink,[.079,.555,-.177],[.079,.555,.177],.023);
   orb(glow,.395,.473,0,.036,.04,.066);break;
 case 'Общение':
   for(let k of [-1,0,1]){
     const x=k*.315,z=k?.126:-.144,h=k?.246:.55;
     drum(ink,x,.047,z,.139,.095,.178);
     drum(silver,x,h*.46,z,.059,h*.77,.104);
     drum(brass,x,h*.73,z,.078,.048);
     nest(x,h+.091,z,.58,k*.94,k*.24,()=>dish(k?.192:.299))
   }break;
 case 'Поездка':
   drum(white,0,.558,0,.134,.65,.144);
   drum(white,0,.966,0,.065,.176,.135);drum(ruby,0,1.107,0,.004,.12,.066);
   drum(ink,0,.236,0,.151,.117);
   drum(steel,0,.135,0,.085,.11,.123);drum(orange,0,.071,0,.108,.02);
   drum(ink,0,.808,0,.138,.042);drum(brass,0,.758,0,.139,.027);
   drum(blue,0,.64,.136,.079,.024,.079,q);tor(brass,0,.64,.155,.079,.012);
   for(let s of side){
     drum(silver,s*.208,.334,0,.079,.422);
     drum(ruby,s*.208,.619,0,.005,.151,.079);
     drum(ink,s*.208,.128,0,.087,.079);
     hull(ruby,s*.282,.242,0,.088,.344,.067,.016,0,0,-s*.32);
     drum(orange,s*.208,.082,0,.069,.019)
   }break;
 case 'Хобби':
   drum(ink,0,.124,0,.159,.178,.206);tor(glow,0,.048,0,.182,.008,q);
   hull(white,0,.361,0,.381,.329,.315,.115);orb(ink,0,.383,.144,.116,.114,.058);tor(orange,0,.383,.191,.065,.013);
   drum(steel,0,.565,0,.107,.117);
   hull(white,0,.724,0,.609,.316,.353,.13);
   hull(ink,0,.736,.123,.536,.233,.187,.084);
   for(let s of side){
    hull(glow,s*.114,.736,.221,.071,.086,.027,.013);
    drum(brass,s*.311,.716,0,.092,.058,.092,0,0,q);
    orb(steel,s*.234,.434,0,.078);
    hull(white,s*.302,.319,.028,.131,.237,.163,.057,-.214,0,s*.32);
    orb(ink,s*.349,.199,.056,.061,.073,.063)
   }
   strut(steel,[-.13,.833,0],[-.19,1,0],.014);orb(orange,-.19,1,0,.039);break;
 case 'Отдых':
   drum(steel,0,.132,0,.437,.244,.078,0,0,0,9);
   tor(glow,0,.108,0,.244,.014,q);drum(white,0,.255,0,.468,.076,.413);
   drum(0x32776c,0,.304,0,.426,.035);
   tor(brass,0,.302,0,.438,.013,q);
   for(let i=0;i<6;i++){
     let a=i*2.4,x=.279*Math.cos(a),z=.23*Math.sin(a),h=.27+.13*Math.cos(a*3);
     strut(brass,[x,.291,z],[x,h+.32,z],.021);
     orb(i%2?mint:0x34886a,x,.3+h,z,.115,.155,.118);
     orb(0x96d988,x+.014,.345+h,z,.084,.108,.083)
   }
   tor(white,0,.598,-.096,.353,.031);tor(glow,0,.598,-.096,.312,.01);
   orb(orange,0,.79,-.096,.077);break;
 case 'Музыка':
   for(let s of side){
    nest(s*.295,.413,0,0,-s*.154,0,()=>{
     hull(steel,0,0,0,.364,.826,.324,.052);hull(ink,0,0,.152,.338,.778,.084,.04);
     for(let k of side){
      let y=.166*k,r=k===1?.106:.145;
      drum(blue,0,y,.203,r,.028,r,q);
      tor(k===1?violet:glow,0,y,.222,r,.012);tor(steel,0,y,.224,r*.78,.018);orb(ink,0,y,.222,r*.51,r*.51,.054)
     }
     hull(brass,0,.343,.197,.147,.025,.029,.005)
    })
   }
   for(let i=-2;i<=2;i++)hull(i%2?violet:glow,i*.035,.312,.12,.02,.349-Math.abs(i)*.096,.026,.008);break;
 case 'Сон':
   for(let s of side){
    hull(steel,.304*s,.093,0,.135,.177,.43,.041);
    tor(glow,s*.286,.386,0,.233,.009,0,q)
   }
   orb(white,0,.313,0,.559,.228,.277);
   orb(ink,0,.375,0,.531,.185,.281);
   orb(0x335b86,0,.445,0,.454,.22,.241);
   orb(ice,0,.458,0,.457,.218,.249);
   for(let x of [-.356,-.306,.273]){
    const r=Math.sqrt(1-(x/.552)**2);
    tor(x<-.31?brass:white,x,.392,0,.278*r,.026,0,q)
   }
   hull(glow,.021,.358,.281,.39,.017,.009,.002);
   for(let i=0;i<3;i++)orb(orange,-.31+i*.041,.274,.233,.012)
   break;
 default:throw Error('Unknown orbital model '+name)
 }
 const bounds=new T.Box3();
 for(const b of batches)for(let j=0;j<b.p.length;j+=3)bounds.expandByPoint(new T.Vector3().fromArray(b.p,j));
 const center=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3()),s=1/Math.max(size.x,size.y,size.z);
 batches.forEach((b,k)=>{
   if(!b.i.length)return;
   const g=new T.BufferGeometry();
   for(let [key,v] of [['position',b.p],['normal',b.n],['color',b.c]])g.setAttribute(key,new T.Float32BufferAttribute(v,3));
   g.setIndex(b.i);g.translate(-center.x,-bounds.min.y,-center.z);g.scale(s,s,s);
   const m=k===0?new T.MeshStandardMaterial({vertexColors:true,metalness:.32,roughness:.39}):new T.MeshBasicMaterial({vertexColors:true,transparent:k===2,opacity:k===2?.34:1,depthWrite:k!==2});
   out.add(new T.Mesh(g,m))
 });
 return out
}
})(THREE);


;// Botanical studies. Indexed parametric surfaces share one draw per moving layer.
((T)=>{
const {sin,cos,PI:P,pow}=Math,D=P*2,vec=(...a)=>new T.Vector3(...a),Y=vec(0,1,0),X=vec(1,0,0),Z=vec(0,0,1),rad=a=>vec(cos(a),0,sin(a)),col=c=>new T.Color(c)
const teal=0x178977,mint=0x9de5bd,jade=0x085550,gold=0xffbe57,cream=0xffefcd,red=0xd84742,pink=0xff94aa,night=0x482858,lilac=0xc8acff,ice=0xc7efff,copper=0xae5b36
lib.botanyTitles=['Лотос','Подсолнух','Стрелиция','Одуванчик','Наутилус','Агава','Папоротник','Глициния','Лианы','Коралл','Ива','Маки','Завитки','Хлопок','Гинкго','Чертополох']
lib.botanyArt=function(i,v=.7){
 const group=new T.Group(),motion=[],model=new T.Group();group.add(model)
 let positions=[],colors=[],indices=[]
 function grid(n,m,fn,a,b){
 const k=positions.length/3,ca=col(a),cb=col(b)
 for(let j=0;j<=n;j++)for(let l=0;l<=m;l++){
 let t=j/n,u=l/m,[pt,s=t]=fn(t,u);positions.push(pt.x,pt.y,pt.z)
 colors.push(...ca.clone().lerp(cb,Math.max(0,Math.min(1,s))).toArray())
 if(j&&l){let r=k+j*(m+1)+l;indices.push(r-m-2,r-1,r,r-m-2,r,r-m-1)}
 }}
 function bake(pivot=vec(),fn){
 if(!positions.length)return
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.translate(-pivot.x,-pivot.y,-pivot.z);g.computeVertexNormals()
 let o=new T.Mesh(g,new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0x484044,shininess:24,emissive:0x060310}))
 o.position.copy(pivot);model.add(o);if(fn)motion.push(t=>fn(o,t));positions=[];colors=[];indices=[]
 }
 function bead(p,r,a,b=a,h=1,d=1,n=7){
 grid(4,n,(t,u)=>[p.clone().add(vec(r*sin(t*P)*cos(u*D),-r*h*cos(t*P),r*d*sin(t*P)*sin(u*D)))],a,b)
 }
 function rod(fn,r,a,b=a,k=.54,n=7,m=5){
 grid(n,m,(t,u)=>{let p=fn(t),axis=fn(Math.min(1,t+.001)).sub(fn(Math.max(0,t-.001))).normalize()
 let x=axis.clone().cross(Math.abs(axis.z)>.93?Y:Z).normalize(),y=axis.clone().cross(x)
 return [p.addScaledVector(x,r*(1+(k-1)*t)*cos(D*u)).addScaledVector(y,r*(1+(k-1)*t)*sin(D*u))]},a,b)
 }
 function stem(p,q,r,a=jade,b=teal,k=.6,n=2){rod(t=>p.clone().lerp(q,t),r,a,b,k,n)}
 function petal(p,axis,side,bend,w,a,b,k=.74,fold=.3,n=7,m=4){
 let normal=axis.clone().cross(side).normalize()
 grid(n,m,(t,u)=>{let l=2*u-1,width=w*pow(sin(P*t),k)
 return [p.clone().addScaledVector(axis,t).addScaledVector(side,width*l).addScaledVector(bend,sin(P*t)).addScaledVector(normal,fold*width*l*l),.1+.84*t*t+.08*l*l]},a,b)
 }
 function blade(p,a,len,h,w,cur,c1,c2,k=.74,fold=.35){
 petal(p,rad(a).multiplyScalar(len).addScaledVector(Y,h),rad(a+P/2),vec(0,cur,0),w,c1,c2,k,fold)
 }
 function grass(n){for(let j=0;j<n;j++)blade(vec(),j*2.4,.31,.12+.12*sin(j*2),.065,.09,jade,mint)}
 switch(i){
 case 0:{
 for(let j=0;j<3;j++)blade(vec(),j*2.1,.46,.08,.22,.023,jade,teal,.55)
 bake()
 let p=vec(0,.07,0)
 for(let l=0;l<3;l++){
 for(let j=0;j<9;j++)blade(p,j*D/9+l*.38,.5-.146*l,.23+.16*l,.14-.02*l,-.076,0xab315e,0xffe9e4,.8,.58)
 bake(p,(o,t)=>{o.scale.y=.93+.14*sin(t*1.15-l*.58);o.rotation.y=.11*sin(t+l)})
 }
 bead(vec(0,.49,0),.09,gold,cream,1.32);break}
 case 1:{
 let p=vec(0,.58,.02);stem(vec(),p,.033,jade,teal)
 for(let j of [-1,1])petal(vec(0,j<0?.09:.2,0),vec(.38*j,.07,.025),Z,vec(0,.12,0),.16,teal,0xacd667)
 bake()
 for(let j=0;j<28;j++){
 let a=j*D/28,h=j%2?.36:.42;
 petal(p,vec(h*cos(a),h*sin(a),.055),vec(-sin(a),cos(a),0),vec(0,0,j%2?.048:-.048),.073,0xb1410c,0xffdc47,.84,.6)
 }
 bead(p,.173,0x4f1c13,0x9d5624,1,.53,16)
 for(let j=0;j<26;j++)bead(vec(.137*cos(j*D/26),.58+.137*sin(j*D/26),.078),.016,copper,gold,1,1,5)
 bake(p,(o,t)=>{o.rotation.x=-.31+.13*cos(t);o.rotation.z=.21*sin(.7*t)});break}
 case 2:{
 let p=vec(-.075,.48,0);stem(vec(),p,.024);grass(5)
 for(let j of [-1,1])petal(vec(),vec(j*.42,.56,.07),vec(.72,-j*.68,0),vec(0,.02,-.05),.084,jade,mint)
 bake()
 petal(p,vec(.59,.16,0),Y,vec(0,-.04,0),.092,teal,red,.85,.4)
 for(let j=0;j<6;j++)petal(p.clone().addScaledVector(X,j*.06),vec(-.29+j*.082,.51-j*.042,.04),X,vec(-.05,0,.035),.055,red,gold)
 petal(p,vec(.54,.33,.05),Y,vec(0,.04,.018),.048,0x3246b0,lilac)
 bake(p,(o,t)=>o.rotation.z=.105*sin(t));break}
 case 3:{
 let p=vec(0,.55,0);rod(t=>vec(.073*sin(P*t),.55*t,0),.015,teal,mint);grass(5);bead(p,.07,copper,gold);bake()
 for(let j=0;j<66;j++){
 let q=p.clone().addScaledVector(rad(j*2.4),.4*Math.sqrt(1-(j/33-1)**2)).addScaledVector(Y,.4*(j/33-1))
 stem(p,q,.005,copper,cream,.92,1);bead(q,.026,0x9ab3d8,cream,1,1,4)
 }
 bake(p,(o,t)=>o.rotation.y=t*.32)
 for(let j=0;j<3;j++){bead(p,.028,gold,cream);bake(p,(o,t)=>{let u=(t*.22+j/3)%1;o.position.set(.34+.24*u,.79+.19*u,.21*sin(t+j));o.scale.setScalar(sin(P*u))})}break}
 case 4:{
 let fn=t=>{let a=t*P*4.75,r=.021+.365*t*t;return vec(r*cos(a),r*sin(a),0)}
 grid(108,14,(t,u)=>{
 let a=t*P*4.75,r=.004+.166*t**2
 return [fn(t).add(vec(r*cos(a)*cos(D*u),r*sin(a)*cos(D*u),r*1.21*sin(D*u))),.17+.83*Math.abs(sin(39*P*t))**.52]},copper,cream)
 bead(vec(),.037,gold,cream);bake(vec(),(o,t)=>{o.rotation.y=.50*sin(t*.7);o.rotation.z=.086*sin(t)});break}
 case 5:{
 for(let l=0;l<3;l++){
 for(let j=0;j<9;j++)blade(vec(),j*D/9+l*.47,.49-l*.16,.168+.294*l,.112-.017*l,-.056,0x17434d,0xa5f8e7,.86,.77)
 bake(vec(),(o,t)=>{o.rotation.y=t*(.108+l*.086);o.scale.y=1+.106*cos(2*t+l)})}
 break}
 case 6:{
 function frond(j){
 let fn=t=>vec(j*.45*t,.76*t-.34*t*t+.128*sin(t*P),j*.1*t);if(j===0)fn=t=>vec(.15*sin(t*P),.898*t,-.08*t)
 rod(fn,.018,jade,mint,.15,12)
 for(let l=1;l<=11;l++)for(let s of [-1,1]){
 let t=l/12,q=fn(t),ax=fn(t+.02).sub(q).normalize(),r=.135*sin(t*P)**.64+.023
 petal(q,vec(s*ax.y*r,-s*ax.x*r,.026).addScaledVector(ax,r*.63),ax,vec(0,.019,0),.032,teal,0xcde57d,.84,.35,4,3)
 }
 bake(vec(),(o,t)=>o.rotation.z=.12*sin(.9*t+j))
 }
 frond(0);frond(-1);frond(1);break}
 case 7:{
 rod(t=>vec(-.44+.81*t*t,.84*sin(1.72*t),.07*sin(4*t)),.044,copper,teal,.32,15)
 for(let j=0;j<8;j++)blade(vec(.013+j*.055,.77+.04*sin(j),0),j*2.3,.144,.057,.071,.037,teal,mint)
 bake()
 for(let j=0;j<5;j++){
 let p=vec(-.19+.142*j,.62+.22*sin(j*.48),0),len=.28+.30*sin(.81*j)
 stem(p,p.clone().addScaledVector(Y,-len),.01)
 for(let k=0;k<12;k++){let q=p.clone().addScaledVector(Y,-len*k/12).addScaledVector(rad(k*2.4),.042*(1-k/12));bead(q,.068-.004*k,night,lilac,1.28)}
 bake(p,(o,t)=>o.rotation.z=.16*sin(1.21*t+j*.8))
 }break}
 case 8:{
 for(let j=0;j<3;j++){
 let fn=t=>rad(t*8+j*D/3).multiplyScalar(.245*sin(P*t)+.044).addScaledVector(Y,.813*t)
 rod(fn,.028,jade,mint,.31,27)
 for(let k=1;k<6;k++)blade(fn(k/6),k*8/6+j*D/3,.194,.143,.081,.019,teal,0xbfe381)
 bake(vec(),(o,t)=>o.rotation.y=.3*t+.12*sin(t+j))
 }
 bead(vec(0,.87,0),.089,red,pink,1.42);break}
 case 9:{
 function branch(p,a,s,k){
 let q=p.clone().add(vec(s*sin(a),s*cos(a),s*.33*sin(k+a*4)));stem(p,q,s*.16,red,pink,.6)
 if(k){branch(q,a-.48,s*.77,k-1);branch(q,a+.46,s*.71,k-1)}
 else bead(q,.019,pink,cream)
 }
 for(let j of [-1,0,1]){branch(vec(),j*.72,.245,3);bake(vec(),(o,t)=>o.rotation.z=.045*sin(1.44*t+j))}
 break}
 case 10:{
 rod(t=>vec(.115*sin(5*t),.72*t,0),.065,0x593923,copper,.38,12)
 for(let j=0;j<3;j++){
 for(let k=0;k<6;k++){let a=k*D/6+j*.32
 rod(t=>rad(a).multiplyScalar(.472*sin(t*1.43)).add(vec(-.048,.67+.20*sin(t*P)-(.27+.16*sin(a*4))*t*t,0)),.021,teal,mint,.46,10)
 }
 bake(vec(0,.68,0),(o,t)=>o.rotation.z=.18*sin(t+j))
 }break}
 case 11:{
 grass(6);bake()
 for(let j=-1;j<=1;j++){
 let p=vec(.294*j,.73-.26*Math.abs(j)+.053*j,.032)
 rod(t=>p.clone().multiplyScalar(t).addScaledVector(X,.087*sin(P*t)),.014,jade,mint)
 for(let k=0;k<6;k++){let a=k*D/6
 petal(p,vec(.22*cos(a),.22*sin(a),.104),vec(-sin(a),cos(a),0),vec(0,0,-.037),.154,j===1?copper:0x7e1624,j===1?gold:0xff6044,.45,.42)}
 bead(p.clone().addScaledVector(Z,.03),.067,night,0x2c2237)
 bake(vec(),(o,t)=>o.rotation.z=.08*sin(1.3*t+j))
 }break}
 case 12:{
 for(let j of [-1,1]){
 let h=j<0?.43:.68
 rod(t=>vec(j*.234*(1-cos(P*t))/2,t*h,0),.035,jade,teal,.81,12)
 let p=vec(j*.234,h,0)
 let fn=t=>vec(j*(.234+.208*sin(t*10)*(1-t)),h+.208-.208*cos(t*10)*(1-t),0)
 rod(fn,.031,teal,mint,.49,36,7)
 for(let k=0;k<12;k++)bead(fn(k/18),.033,teal,mint)
 bake(vec(),(o,t)=>o.rotation.z=.084*cos(1.4*t+j))
 }break}
 case 13:{
 for(let j=-1;j<=1;j++){
 let p=vec(.323*j,.74-.27*Math.abs(j)+.091*j,0);stem(vec(),p,.023,copper,gold)
 for(let k=0;k<4;k++){
 let a=k*P/2;
 bead(p.clone().addScaledVector(rad(a),.072),.145,0xa4b7c9,cream,1.14,1,9)
 blade(p.clone().addScaledVector(Y,-.193),a,.205,.157,.092,-.03,copper,gold)
 }
 bake(vec(),(o,t)=>o.rotation.z=.087*sin(.83*t+j))
 }break}
 case 14:{
 for(let j=-1;j<=1;j++){
 let p=vec(.14*j,.42-.164*Math.abs(j),.04*j);stem(vec(),p,.013,copper,gold)
 grid(9,46,(t,u)=>{let a=(u-.5)*1.97+j*.62,r=t*(.45+.015*cos(36*P*u)-.085*Math.exp(-1200*(u-.5)**2))
 return [p.clone().add(vec(sin(a)*r,cos(a)*r,.04*sin(t*P)+.018*t*cos(24*P*u))),.16+.73*t+.10*cos(24*P*u)]},0xa56912,0xffdf58)
 bake(p,(o,t)=>o.rotation.y=.37*sin(1.2*t+j))
 }break}
 case 15:{
 grass(5);stem(vec(),vec(0,.51,0),.027);bake()
 let p=vec(0,.561,0)
 for(let k=0;k<53;k++){
 let a=2.4*k,y=k/27-1,r=.397*Math.sqrt(1-y*y)
 let q=p.clone().add(vec(r*sin(a),.406*y,r*cos(a)))
 stem(p,q,.049,k<16?jade:night,k<16?mint:lilac,.026,2)
 bead(q,.014,lilac,pink,1.4,1,4)}
 bake(p,(o,t)=>{o.rotation.y=t*.45;o.scale.setScalar(.944+.066*sin(2.41*t))});break}
 }
 bake()
 const bounds=new T.Box3().setFromObject(model),size=bounds.getSize(vec()),center=bounds.getCenter(vec())
 const f=Math.min(1/size.x,.995/size.y,1.02/size.z)
 model.scale.setScalar(f);model.position.set(-center.x*f,-bounds.min.y*f,-center.z*f)
 group.userData.tick=t=>{for(let fn of motion)fn(t*(.48+.63*v))}
 group.userData.tick(0)
 return group
}
})(THREE)


;// Studio glass: procedural softbox highlights, internal colour bands and polished edges.
((T)=>{
const V=T.Vector3,PI=Math.PI,TAU=2*PI,{sin,cos,pow}=Math;
lib.glassTitles=['Равновесие','Солнечный веер','Языки пламени','Алмазная капля','Сапфир в оправе','Молния','Прибой','Лунная арка','Натянутые струны','Друза','Шёлковая складка','Песочные часы','Раскол','Стеклянные облака','Радужка','Лучистый кристалл'];
const vertexShader=`
varying vec3 N,E,P;
void main(){
 vec4 p=modelViewMatrix*vec4(position,1.);
 E=-p.xyz; N=normalMatrix*normal;
 P=position;
 gl_Position=projectionMatrix*p;
}
`;
const fragmentShader=`
uniform vec3 dye;
uniform float phase;
varying vec3 N,E,P;
void main(){
 vec3 view=normalize(E),n=normalize(N);
 if(dot(n,view)<0.)n=-n;
 vec3 ray=reflect(-view,n);
 float x=ray.x+.20*ray.y+.12*sin(phase),y=ray.y+.12*ray.z;
 float f=clamp(1.-dot(view,n),0.,1.);
 float rim=f*f;
 float band=abs(x+.39);
 float soft=1.-smoothstep(.016,.13,band);
 float white=1.-smoothstep(.016,.038,abs(x-.69));
 float sky=smoothstep(.25,1.,y);
 float base=1.-smoothstep(.06,.32,abs(y+.63));
 float wave=.5+.5*sin(8.*P.y+3.*n.x-2.*n.y+phase);
 vec3 tint=mix(dye,dye.gbr,.17+.15*wave);
 vec3 light=tint*(.14+.32*wave+.29*sky+.5*base+.26*f);
 light+=vec3(.72,.87,1.)*(.6*soft+.41*white+.22*sky+.07*base);
 light+=vec3(1.,.78,.48)*smoothstep(.79,.94,dot(ray,normalize(vec3(.35,-.64,-.67))))*.64;
 light+=mix(tint,vec3(1.),.64)*rim;
 light+=vec3(1.)*pow(max(0.,dot(ray,normalize(vec3(-.5,.74,.4)))),36.);
 gl_FragColor=vec4(light,.84+.15*min(1.,rim+soft+white));
 #include <colorspace_fragment>
}
`;
lib.glassArt=(i,v=.8)=>{
 const out=new T.Group(),move=[],mats=new Map(),am=.45+v*.55;
 function mat(c){
  if(!mats.has(c))mats.set(c,new T.ShaderMaterial({vertexShader,fragmentShader,side:T.DoubleSide,transparent:true,forceSinglePass:true,depthWrite:true,uniforms:{dye:{value:new T.Color(c)},phase:{value:0}}}));
  return mats.get(c);
 }
 function add(g,c,x=0,y=0,z=0){
   const m=new T.Mesh(g,mat(c));m.position.set(x,y,z);out.add(m);return m
 }
 const ice=0x88e3ee,pearl=0xc9dcff,blue=0x407ed8,amber=0xffac46,rose=0xf36487,sea=0x1fbcad,lilac=0x9b76e5,gold=0xffdc7e;
 function skin(fn,U=24,H=18){
   let p=[],idx=[];
   for(let j=0;j<=H;j++)for(let k=0;k<U;k++){
     p.push(...fn(k*TAU/U,j/H));
     if(j<H){let a=j*U+k,b=j*U+(k+1)%U;idx.push(a,a+U,b,b,a+U,b+U)}
   }
   let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();return g
 }
 function orb(c,x,y,z,w,h,d){
   return add(new T.SphereGeometry(1,20,13).scale(w,h,d),c,x,y,z)
 }
 function slab(c,xy,depth,bevel,x,y,z){
   let shape=new T.Shape(xy.map(([a,b])=>new T.Vector2(a,b)));
   let g=new T.ExtrudeGeometry(shape,{depth,bevelThickness:bevel,bevelSize:bevel,bevelSegments:3,curveSegments:8});g.translate(0,0,-depth/2);return add(g,c,x,y,z)
 }
 function strand(c,fn,r=.035){
   let path=new T.CatmullRomCurve3(Array.from({length:37},(_,j)=>new V(...fn(j/36))));
   return add(new T.TubeGeometry(path,36,r,9),c)
 }
 function spin(m,s=.5){move.push(t=>m.rotation.y=t*s)}
 function star(n,R,r){return Array.from({length:2*n},(_,j)=>[(j%2?r:R)*sin(j*PI/n),(j%2?r:R)*cos(j*PI/n)])}
 function gem(c,rad,h,y,sides=7){
   let levels=[[.005,0],[1,.53],[.97,.66],[.49,.99],[.001,1]];
   let g=skin((a,u)=>{let [r,l]=levels[Math.round(u*4)];return [rad*r*sin(a+u*.5),h*l,rad*r*cos(a+u*.5)]},sides,4).toNonIndexed();g.computeVertexNormals();return add(g,c,0,y,0)
 }
 switch(i){
 case 0:
   for(let j=0;j<4;j++){
     let m=orb([sea,ice,pearl,gold][j],[0,-.05,.06,.015][j],[.136,.375,.596,.81][j],0,.47-.112*j,.13-.008*j,.31-.07*j);
     move.push(t=>{m.rotation.z=.07*sin(t+j);m.position.y=[.136,.375,.596,.81][j]+.012*j*(.55+.45*sin(t))})
   }break;
 case 1:
   for(let j=-3;j<=3;j++){
     let l=.87-.10*Math.abs(j),m=add(skin((a,u)=>{let r=.107*pow(sin(PI*u),.48);return [r*cos(a),l*u,r*sin(a)*.6]},14,13),[gold,amber,0xff8c54,rose][Math.abs(j)],0,.026,-Math.abs(j)*.035);
     move.push(t=>m.rotation.z=j*(.36+.045*sin(t*1.75)))
   }break;
 case 2:
   for(let j=-1;j<=1;j++){
     let m=add(skin((a,u)=>{let r=.19*pow(sin(PI*u),.65)*(1.15-.64*u);return [r*cos(a)+.14*sin(6*u)+j*.19*u,r*.18+u*(j===0?.99:.75),r*sin(a)]}),j===0?amber:j<0?rose:gold,j*.108,.01,-.13*Math.abs(j));
     move.push(t=>{m.rotation.z=.14*sin(t*2.3+j);m.scale.y=.96+.06*cos(t*2.1+j)})
   }break;
 case 3:{
   let m=gem(ice,.432,.99,0,9);spin(m,.4);break}
 case 4:{
   let d=gem(blue,.242,.482,.25,8);spin(d,1.5);
   for(let j=0;j<3;j++){
    let m=strand(j===0?gold:pearl,u=>[.39*sin(u*TAU),.48+.39*cos(u*TAU),0],.024);move.push(t=>m.rotation.y=j*PI/3+t*.47)
   }break}
 case 5:{
   let m=slab(amber,[[.05,.48],[-.32,-.025],[-.05,-.025],[-.16,-.47],[.32,.092],[.035,.092],[.25,.48]],.136,.024,0,.505,0);
   move.push(t=>m.rotation.y=.39*sin(t*2.7));
   for(let j of [-1,1]){let s=slab(gold,[[-.029,.17],[.037,.05],[.03,-.17],[-.039,-.024]],.055,.013,j*.385,.52-j*.18,0);move.push(t=>s.rotation.z=-.63+.23*cos(j+t*2.5))}
   break}
 case 6:{
   for(let j=0;j<3;j++){
    let m=add(skin((a,u)=>{let q=u*5.34-1.85,r=.49-.25*u,w=(.15-.054*u)*pow(sin(PI*u),.67);
    return [(r+w*cos(a))*cos(q),(r+w*cos(a))*sin(q),w*sin(a)]},16,31),[blue,sea,ice][j],.02*j,.515-.028*j,.18*(j-1));m.scale.setScalar(1-.185*j);
    move.push(t=>m.rotation.z=.12*sin(t*1.3+.67*j))
   }break}
 case 7:{
   let path=[];for(let k=0;k<=28;k++){let a=.92+(TAU-1.84)*k/28;path.push([.45*cos(a),.45*sin(a)])}
   for(let k=1;k<23;k++){let a=-1.54-3.20*k/23;path.push([.254+.36*cos(a),.36*sin(a)])}
   let m=slab(lilac,path,.105,.02,0,.48,0);m.rotation.z=.215;
   let s=slab(gold,star(5,.139,.057),.035,.012,.225,.55,.01);move.push(t=>{s.rotation.z=.43*sin(t);s.position.y=.55+.046*sin(t*1.6);m.rotation.z=.20+.07*cos(t)})
   break}
 case 8:
   for(let j=-2;j<=2;j++){
     let m=strand([rose,gold,pearl][Math.abs(j)],u=>[.142*j*cos(PI*u),u*.94,.31*sin(PI*u)*sin(j*1.21)],.026);
     move.push(t=>m.rotation.y=.68*sin(t*1.5)+.2*j)
   }break;
 case 9:
   for(let j=-3;j<=3;j++){
     let m=gem([lilac,rose,blue,ice][Math.abs(j)],.124,.95-.123*Math.abs(j),.006,5);
     m.position.x=.067*j;m.position.z=-.11*(j%2);
     move.push(t=>{m.rotation.z=-j*(.19+.049*sin(t*2.7));m.scale.y=.94+.06*sin(3*t+j)})
   }break;
 case 10:{
   let m=add(skin((a,u)=>{let r=.31+.102*cos(a*6+u*1.85)+.05*u;
    return [r*cos(a),.06+u*(.6+.18*sin(a*3)+.09*cos(a)),r*sin(a)]},42,24),0xa9b4d2);
   move.push(t=>{m.rotation.y=.26*cos(t);m.scale.y=.86+.14*sin(t*.85)});break}
 case 11:{
   let m=add(skin((a,u)=>{let h=2*u-1,r=.045+.32*Math.pow(Math.abs(h),1.43);return [r*cos(a),.9*u,r*sin(a)]}),ice,0,.04);
   for(let j of [-1,1])add(new T.CylinderGeometry(.393,.393,.052,30),gold,0,.49+j*.452);
   let glint=orb(amber,0,.5,0,.056,.082,.056);
   move.push(t=>{glint.position.y=.48+.30*cos(t*1.74);m.rotation.y=.31*t;glint.scale.x=glint.scale.z=.45+Math.abs(cos(t*1.74))});break}
 case 12:
   for(let j of [-1,1]){
     let m=slab(j>0?0xe37a92:0x9775ce,[[0,.398],[-.089,.13],[.05,.054],[-.058,-.123],[.02,-.405],[-.244,-.336],[-.387,-.125],[-.37,.14],[-.205,.354]],.226,.026,j*.076,.47,0);
     m.rotation.y=j===1?PI:0;
     move.push(t=>{m.position.x=j*(.088+.032*sin(3.5*t));m.position.y=.48+j*.035*cos(3.5*t)})
   }break;
 case 13:
   for(let j=0;j<5;j++){
    let m=add(skin((a,u)=>{let r=(.346+.085*cos(a*3+j*.4))*sin(u*PI);return [r*cos(a),.055*cos(PI*u)+.07*sin(2*a)*r/.4,r*sin(a)]},26,10),[blue,lilac,ice,pearl,ice][j],0,.126+.155*j);
    move.push(t=>{m.rotation.y=t*.44+j*.6;m.position.x=.072*sin(t*.78+j)})
   }break;
 case 14:{
   for(let j of [-1,1])strand(ice,u=>[(u-.5)*.95,.43+j*.303*sin(PI*u),.126*sin(PI*u)],.036);
   let lens=orb(sea,0,.43,.121,.209,.215,.096);
   let pupil=orb(0x153285,0,.43,.214,.087,.115,.032);
   move.push(t=>lens.position.x=pupil.position.x=.103*sin(1.21*t));break}
 case 15:{
   let m=add(skin((a,u)=>{let q=PI*u,r=.295+.17*Math.pow(.5+.5*cos(9*a+3*u),3)*Math.pow(sin(q),3);return [r*sin(q)*cos(a),r*sin(q)*sin(a),.242*cos(q)]},90,18),rose,0,.47);
   let lens=gem(gold,.135,.206,.47);lens.rotation.x=PI/2;lens.position.z=.19;
   move.push(t=>{m.rotation.z=t*.57;m.scale.x=m.scale.y=.923+.07*sin(t*4);lens.rotation.y=-t});break}
 }
 out.userData.tick=t=>{t*=am;for(const f of move)f(t);for(const m of mats.values())m.uniforms.phase.value=t*.84};
 out.userData.tick(0);return out;
};
})(THREE);


;'use strict';
lib.airTitles=['Рябь на воде','Радуга','Полярное сияние','Луч в облаках','Око бури','Молния','Бриз','Ночное облако','Водоворот','Гроза','Тихий дождь','Светлячки','Вулкан','Туман','Падающий снег','Песчаный смерч'];
lib.cosmosTitles=['Сатурн','Солнечная корона','Комета','Северная звезда','Линза света','Пульсар','Спиральная галактика','Лунный серп','Двойная звезда','Метеорный поток','Красный гигант','Фазы Луны','Астероид','Туманность','Затмение','Солнечный ветер'];
function skySculpture(i,v,space){
const g=new T.Group(),an=[],pi=Math.PI,{sin,cos,pow}=Math;
let seed=455+i*129;const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
const add=(o,p)=>{(p||g).add(o);return o},aqua=0x8df3ff,white=0xfff6e1,amber=0xffbc6b,blue=0x6094ff;
function disk(x,y,z,w,h,c,k=.8,p=g){
 const o=add(new T.Sprite(new T.SpriteMaterial({color:c,map:halo,opacity:k,transparent:true,depthWrite:false})),p);o.position.set(x,y,z);o.scale.set(w,h,1);return o}
function path(fn,r,c,opacity=1,parent=g,n=48){
 const pts=Array.from({length:n+1},(_,j)=>fn(j/n));
 return add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),n,r,5),new T.MeshBasicMaterial({color:c,transparent:opacity<1,opacity,depthWrite:opacity>=1})),parent)}
function loop(p,r,c,w=.01){
 return add(new T.Mesh(new T.TorusGeometry(r,w,6,72),new T.MeshBasicMaterial({color:c})),p)}
function pearl(p,r,c,em=.3){
 return add(new T.Mesh(new T.SphereGeometry(r,24,18),new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:em,roughness:.45})),p)}
function group(x=0,y=.47,z=0,parent=g){const p=add(new T.Group(),parent);p.position.set(x,y,z);return p}
function swarm(count,c,fn,r=.014,stretch=1){
 let mesh=add(new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:c}),count)),o=new T.Object3D();
 mesh.frustumCulled=false;let data=Array.from({length:count},()=>[rand(),rand(),rand(),rand()]);
 an.push(t=>{data.forEach(([u,b,d,e],j)=>{o.scale.set(r,r*stretch,r).multiplyScalar(.6+.8*e);fn(o,t,u,b,d,e,j);o.updateMatrix();mesh.setMatrixAt(j,o.matrix)});mesh.instanceMatrix.needsUpdate=true})
}
function cloud(y,storm=false,w=1){
 const p=group(0,y,0);p.scale.setScalar(w);
 for(let j=0;j<11;j++){
 let x=(j%6-2.5)*.138+(j>5?.071:0),h=.087+.082*(1-Math.abs(x)*2);
 let o=pearl(p,1,storm?(j<6?0x46446a:0x9fa9c3):(j<6?0x859fc6:0xd4e4f7),.15);
 let a=vec(x,(j>5?.097:0)+rand()*.04,rand()*.18-.09);o.position.copy(a);o.scale.set(.147,h,.137);
 an.push(t=>{o.position.y=a.y+.022*sin(t*1.3+j);o.position.x=a.x+.03*sin(t+j*.2)})}
 disk(0,.05,.116,1.26,.55,storm?0x6556a2:0xaadfff,.6,p);return p}
function bolt(x,y,s){
 const a=[[-.02,.1],[-.163,-.235],[-.036,-.21],[-.19,-.61],[.174,-.108],[.045,-.123],[.14,.1]];
 const shape=new T.Shape(a.map(([x,y])=>new T.Vector2(x,y)));
 let o=add(new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.042,bevelSize:.012,bevelThickness:.012,bevelSegments:3}),new T.MeshBasicMaterial({color:0xffedd5})));
 o.position.set(x,y,.12);o.scale.setScalar(s);let f=disk(x,y-.22*s,.1,.72*s,.86*s,0xff9951,.8);an.push(t=>{f.material.opacity=.33+.64*pow(Math.abs(sin(t*3)),8);o.rotation.y=.45*sin(t*2)})}
if(!space){
switch(i){
case 0:{
 let p=group(0,.19);p.rotation.x=-1.17;
 for(let j=0;j<4;j++){let o=loop(p,.49,aqua,.011);o.material.transparent=true;an.push(t=>{let a=(t*.32+j*.25)%1;o.scale.setScalar(.06+.94*a);o.material.opacity=1-a*.84})}
 let dew=pearl(g,.112,0x54c6ee);dew.scale.y=1.38;an.push(t=>dew.position.y=.38+.22*Math.abs(sin(t*1.01)));break}
case 1:{
 let p=group(0,.19);[0xff9272,0xffcc67,0x9df8c9,0x89dffd,0xa78df1].forEach((c,j)=>{let r=.48-j*.047;path(a=>vec(r*cos(a*pi),r*sin(a*pi),.016*j),.021,c,.98,p)});
 for(let s of [-1,1]){let o=cloud(.18,false,.32);o.position.x=s*.365}
 an.push(t=>p.rotation.y=.3*sin(t));break}
case 2:case 6:case 15:{
 for(let k=0;k<(i===2?2:3);k++){
 let geo=new T.PlaneGeometry(1,1,54,1),pos=geo.attributes.position;
 let mat=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,uniforms:{a:{value:C(i===2?0x63ffe0:i===6?0xdef8ff:0xffd27e)},b:{value:C(i===2?0xb577ff:i===6?0x399ccc:0xbf5324)}},
 vertexShader:'varying vec2 w;void main(){w=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'uniform vec3 a,b;varying vec2 w;void main(){float q=w.y;gl_FragColor=vec4(pow(mix(a,b,q),vec3(.4545)),pow(sin(3.14159*w.x),.35)*(.95-.81*q)*(.95+.05*sin(w.x*220.)));}'});
 let o=add(new T.Mesh(geo,mat));o.frustumCulled=false;
 an.push(t=>{for(let j=0;j<pos.count;j++){let u=j%55/54,h=j<55?1:0,angle=u*11+k*2.1+t;
 if(i===15){let r=.09+.31*u;pos.setXYZ(j,r*cos(angle),.06+u*.69+h*.141,r*sin(angle))}
 else if(i===6)pos.setXYZ(j,u-.5,.21+k*.17+.14*sin(6*u+t+k*.54)+h*.09,.16*cos(4*u+k+t));
 else pos.setXYZ(j,u-.5,.22+.106*sin(8*u+t+k*2)+h*(.5+.09*cos(u*12+t)),.2*sin(u*6+k*2+t*.6))}
 pos.needsUpdate=true})}
 break}
case 3:{let c=cloud(.746,false,.71);c.position.x=.102;
 for(let j=-1;j<=1;j++){
 let cone=add(new T.Mesh(new T.CylinderGeometry(.022,.105,.72,18,1,true),new T.MeshBasicMaterial({transparent:true,opacity:.38,depthWrite:false,color:0xffda85})));
 cone.rotation.z=-.34+j*.23;cone.position.set(-.045+j*.18,.402,0);an.push(t=>cone.material.opacity=.28+.17*sin(j+t*2))}
 disk(-.19,.1,.04,.9,.19,0xffc460,1);break}
case 4:case 8:{
 let p=group(0,.438);p.rotation.x=i===4?-.29:-.94;
 for(let j=0;j<5;j++){let o=path(u=>{let r=.075+.398*u,a=u*4+j*1.257;return vec(r*cos(a),r*sin(a),i===4?u*.23:u*.5-.24)},.012+.006*(j%2),i===4?[0x82cec9,0xc2ffff][j%2]:[0x8d77ff,0xe1adff][j%2],.88,p);o.scale.y=i===4?.83:1}
 if(i===4)pearl(p,.05,white);an.push(t=>p.rotation.z=t*(i===4?.64:-1.52));break}
case 5:bolt(.01,.7,1.025);break;
case 7:case 9:case 10:case 14:{
 cloud(i===7?.328:.68,i===9,.88);
 if(i===7){swarm(36,white,(o,t,a,b,c)=>{o.position.set(a-.5,.54+b*.32,c*.25);o.scale.multiplyScalar(.68+.6*sin(t*2+c*9))},.02);disk(.02,.41,-.1,.74,.61,blue)}
 else if(i===9){bolt(.02,.6,.84);bolt(.28,.62,.56)}
 else swarm(i===10?35:65,i===10?0x81cffe:0xf5f8ff,(o,t,a,b,c)=>{let f=(b+t*(i===10?.99:.24))%1;o.position.set((a-.5)*.78+(i===10?-.096*f:.068*sin(t*2+b*12)),.63-f*.55,c*.29-.15);o.rotation.z=i===10?-.19:t;o.scale.multiplyScalar(Math.sqrt(sin(pi*f)))},i===10?.009:.02,i===10?6:1.2);
 break}
case 11:{swarm(55,0xffd178,(o,t,a,b,c)=>{o.position.set(.37*sin(a*5+t*.68),.46+.312*sin(b*8+t),.23*cos(c*7+t));o.scale.multiplyScalar(.86+.74*Math.sin(t*2+c*23))},.019);for(let j=0;j<8;j++){let s=disk(0,0,.1,.2,.2,amber);an.push(t=>s.position.set(.36*sin(j+t*.7),.46+.28*cos(j*6.7+t),.11))}break}
case 12:{let rock=add(new T.Mesh(new T.CylinderGeometry(.13,.427,.34,15),new T.MeshStandardMaterial({color:0x68423c,flatShading:true})));rock.position.y=.183;disk(0,.39,.07,.77,.56,0xff6715);
 swarm(84,0xff9b46,(o,t,a,b,c)=>{let u=(t*.69+b)%1;o.position.set((a-.5)*u*.79,.32+1.8*u*(1-u)*(.65+c*.47),c*.22);o.scale.multiplyScalar(1.45-u)},.017,1.7);break}
case 13:{for(let k=0;k<7;k++){let o=disk(0,.18+k*.076,k*.03,.81,.23,k%2?0xbcd5f4:0x95a2de);o.material.blending=T.NormalBlending;an.push(t=>o.position.x=.136*sin(k*3.1+t*.7))}
 for(let j=0;j<4;j++){let o=path(u=>vec((u-.5)*.72,.22+j*.119+.018*sin(8*u),.13),.006,0xd8edf8,.68);an.push(t=>o.position.x=.109*cos(t+j))}break}
}
}else{
 const hub=group();let gold=0xffca86;
 const sun=(r,col)=>{let o=pearl(hub,r,col,.67);disk(0,0,-.02,4*r,4*r,col,.86,hub);return o};
 const star=(x,y,z,s)=>{let p=group(x,y,z,hub);for(let j=0;j<4;j++){let o=pearl(p,1,white,.92);o.scale.set(.022,j%2?.197:.345,.023);o.rotation.z=j*pi/4}p.scale.setScalar(s);disk(0,0,0,.64,.64,blue,.89,p);return p};
 switch(i){
 case 0:{let sat=sun(.229,0xf6ad66);sat.material.emissiveIntensity=.11;
 for(let k=0;k<6;k++){let o=loop(hub,.304+.032*k,k%2?0xe6b78d:0xfdf0c0,k===1?.02:.008);o.rotation.x=-1.23}
 hub.rotation.z=.39;an.push(t=>hub.rotation.x=.14*sin(t));break}
 case 1:{sun(.223,0xff9825);for(let k=0;k<12;k++){let o=path(u=>vec(.085*sin(tau*u),.223+.155*cos(tau*u),.081*sin(pi*u)),.009,k%2?0xff7d35:gold,.95,hub);o.rotation.z=k*pi/6}
 an.push(t=>hub.rotation.z=.28*t);break}
 case 2:case 9:{for(let k=0;k<(i===2?1:4);k++){
 let p=group(-.21+k*.14,-.21-k*.03,k*.05,hub);let r=i===2?.107:.045;
 pearl(p,r,k%2?amber:aqua,.9);disk(0,0,0,r*4,r*4,blue,1,p);
 for(let j=-2;j<=2;j++)path(u=>vec(u*(i===2?.69:.39),u*.59+.13*sin(pi*u)*(j*.41+1),.042*j*u),r*.096,k%2?amber:aqua,.85,p);
 an.push(t=>{p.position.x=-.28+k*.14+.07*sin(t*1.7+k);p.position.y=-.24+.071*sin(t*1.7+k)})}break}
 case 3:{let p=star(0,0,0,1.26);an.push(t=>{p.rotation.z=.15*sin(t);p.scale.setScalar(1.12+.13*sin(2*t))});break}
 case 4:case 14:{let dark=pearl(hub,.27,0x040917,0);dark.material.roughness=1;
 let ring=loop(hub,.281,i===4?0xffab4f:0xc7daff,.017);
 if(i===4){for(let k=0;k<4;k++){let disk=loop(hub,.347+.044*k,gold,.01);disk.rotation.x=-1.37}hub.rotation.z=.28}
 let o=disk(.26,.01,.1,.38,.38,white,1,hub);an.push(t=>{o.position.set(.28*cos(t*.6),.28*sin(t*.6),.112);if(i===14)dark.position.x=.038*sin(t)});break}
 case 5:{sun(.104,aqua);for(let j of [-1,1]){let beam=add(new T.Mesh(new T.CylinderGeometry(.01,.066,.32,16),new T.MeshBasicMaterial({color:0x99efff})),hub);beam.position.y=.228*j;beam.rotation.z=j<0?pi:0}
 for(let k=0;k<3;k++){let d=loop(hub,.162+.07*k,blue,.009);d.rotation.x=-1.23}
 an.push(t=>hub.rotation.z=.69*sin(t*1.3));break}
 case 6:{hub.rotation.x=-.62;sun(.081,white);swarm(400,0xcfc3ff,(o,t,a,b,c,e,j)=>{let phi=a*6+pi*(j%2)+b*.59+t*.38,r=.448*a;o.position.set(r*cos(phi),.47+r*sin(phi)*.65,(c-.5)*.14+.5*r*sin(phi));o.scale.multiplyScalar(1.5-a)},.011);break}
 case 7:{let sh=new T.Shape();sh.absarc(0,0,.34,pi*.32,pi*1.68);sh.absarc(.267,0,.299,-1.832,1.832,true);sh.closePath();let m=add(new T.Mesh(new T.ExtrudeGeometry(sh,{depth:.044,bevelSize:.012,bevelThickness:.018,curveSegments:32}),new T.MeshStandardMaterial({color:gold,emissive:0xb87330,emissiveIntensity:.52})),hub);m.rotation.z=.33;let p=star(.182,.16,.1,.38);an.push(t=>p.rotation.z=t*.62);break}
 case 8:{for(let j of [-1,1]){let p=group(j*.205,0,0,hub);pearl(p,.117,j>0?blue:gold,.65);disk(0,0,0,.52,.52,j>0?blue:gold,.86,p);
 path(u=>vec(j*.205*cos(u*2.8),j*.205*sin(u*2.8),0),.009,j>0?blue:gold,.8,hub)}an.push(t=>hub.rotation.z=t*.92);break}
 case 10:{let red=sun(.268,0xec5326);red.material.emissiveIntensity=.22;swarm(86,0xffb552,(o,t,a,b,c)=>{let u=a*tau+t*.22,r=.285+b*.115;o.position.set(r*cos(u),.47+r*sin(u),.09*sin(c*7+t))},.012);break}
 case 11:{for(let j=-2;j<=2;j++){let r=.114-.018*Math.abs(j),m=pearl(hub,r,0xd8d8ff,.13);m.position.set(j*.199,.186-.06*j*j,.032*j);an.push(t=>m.position.y=.148-.06*j*j+.026*sin(j+t))}
 break}
 case 12:{let o=add(new T.Mesh(new T.DodecahedronGeometry(.29,1),new T.MeshStandardMaterial({color:0xaf8c84,flatShading:true})),hub);let pos=o.geometry.attributes.position;for(let j=0;j<pos.count;j++){let n=vec().fromBufferAttribute(pos,j);n.multiplyScalar(1+.126*sin(n.x*31+n.y*25));pos.setXYZ(j,n.x,n.y,n.z)}o.geometry.computeVertexNormals();
 swarm(44,0xb7adc9,(o,t,a,b,c)=>{let u=t*.35+a*tau,r=.38+.076*b;o.position.set(r*cos(u),.47+r*sin(u)*.44,.24*sin(u));o.rotation.y=t+c},.026);an.push(t=>o.rotation.y=t*.38);break}
 case 13:{for(let j=0;j<17;j++){let m=disk(.25*cos(j*1.27),.18*sin(j),0,.53,.43,[0xd890ff,0x4884ff,0x7cf5ef][j%3],.58,hub);m.material.blending=T.NormalBlending}star(.09,0,.1,.42);an.push(t=>hub.rotation.z=.23*t);break}
 case 15:{let o=sun(.152,0xff9845);o.position.x=-.25;hub.children[1].position.x=-.25;
 for(let j=-4;j<=4;j++){let w=path(u=>vec(-.23+u*.71,j*.052+.089*sin(u*6+j*.18),.08*cos(j+u)),.008,j%2?amber:0xff7649,.94,hub);an.push(t=>w.rotation.x=.43*sin(t*1.6+j*.28))}break}
 }
}
g.userData.tick=t=>{for(let f of an)f(t*(.62+.55*v))};g.userData.tick(0);return g
}


;// SETKA · original miniature figures. Local axes: stride X, vertical Y.
// Profile coordinates in thousandths of stature. Bake each articulated
// section into one indexed mesh, including the small tailored details.
lib.makeTraveller = function(girl,refined=false) {
  const T=THREE, {PI,cos,sin,sqrt}=Math, turn=2*PI
  const figure=new T.Group(), body=new T.Group(), head=new T.Group()
  figure.add(body); body.add(head); figure.scale.setScalar(1)
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.79})
  const skin=0xffc292, blush=0xe98568, hair=girl?0x70301d:0x301c25, lock=girl?0xa34b29:0x543029
  const jacket=refined?(girl?0x91443c:0x37535d):(girl?0xed463e:0x127783), trim=girl?0x632d31:0x12485b
  const scarf=refined?0xc89259:(girl?0xffbc30:0xff5825), light=girl?0xffde69:0xff9261
  const jeans=0x26344f, leather=0x7c3826, bag=0xc47334, piping=0xfdbb60, ivory=0xffefd4
  let pos=[],colors=[],indices=[]
  function bake(parent) {
    let g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    g.setIndex(indices);g.computeVertexNormals()
    let m=new T.Mesh(g,material);m.castShadow=true
    parent.add(m);pos=[];indices=[];colors=[]
    return m
  }
  // Each cross section is [height, depth radius, width radius, front offset, lateral offset, roll]
  function loft(color,rows,n=10,power=1,warp=null) {
    const col=new T.Color(color), b=pos.length/3
    function shape(x){return Math.sign(x)*Math.abs(x)**power}
    rows.forEach(([y,d,w,X=0,Z=0,r=0],j)=>{
      for(let i=0;i<n;i++){
        const a=turn*i/n,h=d*shape(cos(a)),l=w*shape(sin(a))
        const xyz=[X+h*cos(r),y+h*sin(r),Z+l]
        if(warp)warp(xyz,a,j)
        pos.push(...xyz.map(v=>v*.001));colors.push(col.r,col.g,col.b)
        if(j){
          let u=b+(j-1)*n+i,v=b+(j-1)*n+(i+1)%n
          indices.push(u,u+n,v,v,u+n,v+n)
        }
      }
    })
  }
  function bud(c,x,y,z,d,h,w,n=8,r=0){
    loft(c,[-1,-.65,0,.65,1].map(t=>{
      const k=sqrt(1-t*t)
      return [y+t*h*cos(r),d*k,w*k,x-t*h*sin(r),z,r]
    }),n)
  }
  // Rounded face with chin, cheek plane and slightly projecting muzzle
  loft(skin,[[733,0,0,27],[739,43,41,24],[756,73,74,16],[780,94,95,5],[803,99,106,0],[827,96,111,-1],[861,102,112,-4],[900,93,100,-6],[938,67,73,-7],[955,0,0,-10]],22,.91)
  loft(skin,[[783,0,0,97],[787,10,13,100],[795,11,11,101],[810,6,6,96],[821,0,0,94]],10)
  for (const s of [-1,1]) {
    bud(skin,-2,790,s*104,18,26,14)
    bud(blush,4,791,s*115,9,13,4)
    bud(0x301721,91,814,s*44,7,14,10,12)
    bud(0xffffff,97,820,s*42,2,3.5,3,6)
    bud(0xdc795b,85,788,s*60,4,5,12)
    loft(hair,[[836,0,0,88,28*s],[842,4,7,93,36*s],[843,5,7,88,48*s],[841,4,6,83,55*s],[837,0,0,77,63*s]],7)
  }
  for(let i=-3;i<=3;i++){
    bud(0xb55242,98-2*i*i/3,768+i*i*.62,i*4,1.7,1.7,3,5)
  }
  // Sculpted cap, side part, swept fringe and individual locks
  loft(hair,[[811,110,122,-8],[828,118,128,-9],[865,124,132,-10],[914,115,122,-8],[952,91,98,-9],[975,61,68,-12],[988,0,0,-11]],26)
  // Shape hairline on the first two bands
  for(let j=0;j<3;j++)for(let i=0;i<26;i++){
    let k=pos.length-26*7*3+3*(26*j+i),a=turn*i/26
    pos[k+1]+=((cos(a)>0?54:girl?114:68)*cos(a)+8*sin(3*a))*(1-j/3)*.001
    if(j===0&&cos(a)>.3)pos[k]-=.02*cos(a)
  }
  for(let s of [-1,1]){
    loft(s===1?lock:hair,[[girl?720:798,0,0,45,s*101],[827,24,18,56,s*102],[875,32,24,59,s*92],[923,30,31,64,s*69],[963,0,0,43,s*36]],9)
    loft(s===1?hair:lock,[[s===1?836:844,0,0,89,s*78],[866,17,23,94,s*62],[899,22,39,97,s*31],[942,17,43,78,s*9],[968,0,0,44,-s*24]],10)
    if(girl)loft(lock,[[681,0,0,-69,s*113],[720,30,26,-47,s*103],[795,39,27,-35,s*108],[864,48,34,-28,s*95],[946,0,0,-15,s*68]],10)
  }
  if(girl){
    bud(scarf,-119,894,0,32,39,42)
    loft(hair,[[699,0,0,-233],[736,29,41,-194],[787,40,54,-185],[851,53,64,-173],[907,49,56,-167],[936,24,32,-157],[948,0,0,-151]],13)
    bud(lock,-197,848,28,23,77,26,8,-.34)
    bud(light,61,886,109,25,10,9,8,-.34)
  }else{
    loft(lock,[[848,0,0,116,-29],[892,22,31,102,-12],[932,27,44,86,20],[968,24,49,48,42],[998,0,0,23,94]],11)
    bud(hair,9,956,-57,56,36,41,10,.42)
  }
  bake(head)
  if(refined)head.scale.set(.79,.81,.79);head.position.y=.7;head.children[0].position.y=-.7
  // Coat and rolled hood
  loft(skin,[[661,40,39],[747,38,36]],10)
  loft(trim,[[394,0,0],[398,75,102],[417,74,99],[421,67,92]],14,.86)
  loft(jacket,[[408,74,100],[437,72,94],[496,60,82],[581,63,94,3],[636,64,101],[665,54,89],[682,34,46],[686,0,0]],16,.87)
  loft(trim,[[603,0,0,-90],[637,42,101,-71],[683,53,108,-46],[707,32,87,-47],[712,0,0,-47]],14)
  loft(ivory,[[411,3,3,74],[477,3,3,64],[542,3,3,64],[623,3,3,66],[659,2,2,58]],6)
  for(let s of [-1,1]){
    loft(trim,[[438,0,0,59,49*s],[450,8,22,57,s*45],[497,7,22,48,47*s],[503,0,0,45,s*50]],8,.65)
    loft(leather,[[505,6,9,45,s*60],[578,7,10,56,s*61],[638,7,11,53,s*64],[673,15,12,30,s*69],[678,22,10,-10,s*70],[650,16,10,-47,s*69]],8,.64)
    bud(piping,61,603,62*s,4,9,11,6)
  }
  // Rucksack and cover flap
  loft(bag,[[443,0,0,-108],[456,41,73,-102],[493,52,86,-102],[608,53,88,-97],[635,39,79,-94],[656,0,0,-89]],12,.55)
  loft(leather,[[549,0,0,-144],[561,17,75,-142],[616,27,87,-133],[646,36,78,-109],[660,0,0,-102]],12,.62)
  bud(piping,-160,558,0,5,15,13)
  loft(scarf,[[645,0,0],[659,80,91],[685,86,94],[709,71,76],[715,0,0]],14,1,(p,a)=>{p[1]+=6*sin(a)-5*cos(a)})
  loft(light,[[673,80,90],[682,86,95],[691,78,90]],14,1,(p,a)=>p[1]-=9*sin(a))
  bake(body)
  loft(scarf,[[-130,0,0,-32],[-113,6,28,-23],[-72,8,30,-4],[-29,7,29,-7],[0,9,22,0]],8,.65)
  const tail=bake(body);tail.position.set(-.07,.68,.074)
  const sides=[-1,1].map(s=>{
    const arm=new T.Group();body.add(arm);arm.position.set(0,.631,s*.101)
    loft(jacket,[[-145,27,31,0,s*21],[-113,34,34,-5,s*22],[-50,40,39,-3,s*12],[0,41,40,0,0],[27,28,30,0,-7*s],[38,0,0,0,-15*s]],11)
    bake(arm)
    loft(jacket,[[-112,24,26],[-92,32,33],[-51,32,34],[-3,33,34],[18,21,21],[24,0,0]],10)
    loft(trim,[[-118,20,20],[-116,27,26],[-98,27,27]],10)
    loft(skin,[[-182,0,0,4],[-169,16,11,2],[-144,22,17],[-124,19,16],[-110,15,14]],9)
    bud(skin,16,-143,-10*s,9,16,9,7,.3)
    const fore=bake(arm);fore.position.set(0,-.13,s*.022)
    loft(jeans,[[-196,29,30],[-155,36,35],[-73,40,43],[0,44,44],[17,0,0]],11)
    const thigh=bake(figure)
    loft(jeans,[[-161,25,24],[-132,30,30,-2],[-73,31,33,-4],[-37,32,33],[0,33,32],[21,23,22],[29,0,0]],10)
    const shin=bake(figure)
    loft(leather,[[-44,65,35,21],[-27,66,36,21],[-9,58,36,13],[7,37,32],[37,35,31],[43,0,0]],12,.77)
    loft(ivory,[[-50,0,0,22],[-49,66,36,22],[-38,68,37,22],[-35,63,36,22]],12,.69)
    loft(bag,[[21,36,33],[37,38,35],[42,32,30]],11)
    for(let i=0;i<2;i++)bud(piping,44-i*10,-6+i*9,0,5,4,26,6)
    const foot=bake(figure)
    return {arm,fore,thigh,shin,foot,s}
  })
  figure.pose=function(cycles,motion,radius=3.6){
    const blend=+motion, phase=cycles*turn
    const hips=.399-blend*.047*cos(phase)**2
    body.position.y=hips-.403
    body.rotation.y=blend*.105*sin(phase)
    body.rotation.z=-blend*.039;body.position.x=-.016*blend
    head.rotation.y=-.54-body.rotation.y+.045*cos(phase)*blend
    head.rotation.z=.04+.032*blend*sin(2*phase)
    tail.rotation.z=-1.03-blend*(.43+.12*sin(2*phase))
    sides.forEach(({arm,fore,thigh,shin,foot,s})=>{
      const f=((cycles+(s===1?0:.5))%1+1)%1,u=2*f-1
      const swing=u>0, z=s*.05
      // Ground moves a constant arc under the planted foot. Cubic return
      // matches that velocity at lift-off and touchdown.
      const arc=blend*(swing?-.1725+.69*(3*u*u-2*u*u*u)-.345*u:.1725-.69*f)
      const angle=arc/radius,radial=sqrt(radius**2-z*z)+.05+(swing?.081*blend*sin(PI*u)**2:0)
      const x=radial*sin(angle), y=radial*cos(angle)-radius
      const d=Math.min(.354,Math.hypot(x,hips-y))
      const a=Math.atan2(x,hips-y)+Math.acos((d*d+.193**2-.161**2)/(2*.193*d))
      const kx=.193*sin(a),ky=hips-.193*cos(a)
      thigh.position.set(0,hips,z);thigh.rotation.z=a
      shin.position.set(kx,ky,z);shin.rotation.z=Math.atan2(x-kx,ky-y)
      foot.position.set(x,y,z);foot.rotation.z=-angle-(swing?.45*blend*sin(turn*u)*sin(PI*u):0)
      arm.rotation.z=-.13-.61*blend*cos(turn*f)
      fore.rotation.z=.26+blend*(.25-.1*cos(turn*f))
    })
  }
  figure.pose(0,false)
  return figure
}

const {objectArt,placeArt,emblemArt,orbitalArt,botanyArt,glassArt,makeWorld,makeTraveller}=lib;
const stateNames=["Внутреннее спокойствие","Радость","Вдохновение","Ясность мышления","Концентрация","Энергия","Расслабление","Качество сна","Внутреннее напряжение","Стресс","Усталость","Трудно заснуть","Головная боль","Туман в голове","Усталость глаз","Раздражительность"];
const timeText=m=>[Math.floor(m/60)%24,Math.floor(m%60)].map(n=>String(n).padStart(2,'0')).join(':');
function dir(m,z=0){let a=m*tau/1440,s=Math.sqrt(1-z*z);return vec(Math.sin(a)*s,Math.cos(a)*s,z)}
function align(o,n){let x=vec(n.y,-n.x,0).normalize();o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,n,vec().crossVectors(x,n)));return o}
function dispose(o){let all=new Set();o.traverse(b=>{if(b.isInstancedMesh)b.dispose();if(b.geometry)all.add(b.geometry);for(let m of [].concat(b.material||[])){all.add(m);if(m.map)all.add(m.map)}});all.forEach(x=>x.dispose());o.removeFromParent()}
function line(parent,points,color,opacity=1,segments=false){let o=new (segments?T.LineSegments:T.Line)(new T.BufferGeometry().setFromPoints(points),new T.LineBasicMaterial({color,transparent:true,opacity,depthWrite:false}));parent.add(o);return o}
function texture(draw,n=128){let c=document.createElement('canvas');c.width=c.height=n;draw(c.getContext('2d'),n);let t=new T.CanvasTexture(c);return t}
function hourLayout(rows){
 const groups=Array.from({length:24},()=>[]),marks=[],occupied=[];
 let stars=0;
 for(const r of rows){
  if(r.kind==='mood')continue;
  const group=groups[Math.floor(r.minute/60)],m={r,stamp:r.minute,size:.315};
  if(r.kind==='note'){m.d=dir(r.minute,.08);m.n=++stars}
  else {m.lane=group.length;group.push(m)}
  marks.push(m)
 }
 for(const group of groups)for(const m of group){
  const i=m.lane,count=group.length;
  // Fit neighbouring hours without sending an isolated object to a side.
  const hour=Math.floor(m.r.minute/60);
  const gap=49;
  const prev=groups[(hour+23)%24][i],next=groups[(hour+1)%24][i];
  const minGap=other=>other?Math.min((m.r.minute-other.r.minute+1440)%1440,(other.r.minute-m.r.minute+1440)%1440):1440;
  const nearest=Math.min(minGap(prev),minGap(next));
  if(nearest<gap){
   let lo=hour*60+gap/2,hi=(hour+1)*60-gap/2;
   m.stamp=Math.max(lo,Math.min(hi,m.r.minute));
  }
  let radial=.966-i*Math.min(.278,.83/Math.max(1,count-1));
  let z=Math.sqrt(1-radial*radial);
  m.d=dir(m.stamp,z);
  const fitsAngle=nearest<76?Math.min(.70,radial*1.05):1;
  const depthFit=i===0?1:Math.min(.84,3.2/count);
  m.fit=Math.min(fitsAngle,depthFit)*(m.r.kind==='state'?.81:1);
  occupied.push(m.d)
 }
 return {marks,occupied}
}
const events='Работа Учёба Прогулка Спорт Общение Поездка Хобби Отдых Музыка Сон'.split(' ');
const palettes={
 7:['2220222122','3232322323332323'],
 8:['0100010000','2020220220222020'],
 9:['1111101111','1110111011011101'],
 5:['3333333333','3333333333333333'],
 2:['0010201211','0001000100000010'],
 3:['2323223232','2222222222222222'],
 1:['1000111101','1111111111111111']
};
const colors=[0xff435f,0xff9655,0xf4d45d,0x4fd39a,0xc45cff];
let halo,sharedRenderer,idle;
// A CPU z-buffer for browsers with GPU contexts disabled. Shares the exact
// scene graph, camera, bones and pointer projection with the WebGL path.
function software(canvas){
 const ctx=canvas.getContext('2d',{alpha:true});
 if(!ctx)throw Error('canvas unavailable');
 let size,height,cameraZoom=1,image,pixels,depth,back,backZ,key='',points=new Float32Array(0),staticMesh=null;
 const local=new T.Matrix4(),normal=new T.Matrix3(),inst=new T.Matrix4(),matrix=new T.Matrix4(),view=new T.Matrix4();
 const p=vec(),n=vec(),color=C(0),ic=C(0),one=C(0xffffff);
 function triangle(a,b,c){
  const v=points,x=v[a],y=v[a+1],u=v[b]-x,w=v[b+1]-y,s=v[c]-x,t=v[c+1]-y,det=u*t-w*s;
  if(Math.abs(det)<.0001)return;
  const x0=Math.max(0,Math.ceil(Math.min(x,v[b],v[c]))),x1=Math.min(size-1,Math.floor(Math.max(x,v[b],v[c])));
  const y0=Math.max(0,Math.ceil(Math.min(y,v[b+1],v[c+1]))),y1=Math.min(height-1,Math.floor(Math.max(y,v[b+1],v[c+1])));
  for(let j=y0;j<=y1;j++){
   let i=j*size+x0;
   for(let h=x0;h<=x1;h++,i++){
    let l=((h-x)*t-(j-y)*s)/det,m=((j-y)*u-(h-x)*w)/det,k=1-l-m;
    if(k<-.00001||l<-.00001||m<-.00001)continue;
    let z=v[a+2]*k+v[b+2]*l+v[c+2]*m;
    if(z>=depth[i])continue;
    depth[i]=z;
    const j4=i*4;
    pixels[j4]=k*v[a+3]+l*v[b+3]+m*v[c+3];
    pixels[j4+1]=k*v[a+4]+l*v[b+4]+m*v[c+4];
    pixels[j4+2]=k*v[a+5]+l*v[b+5]+m*v[c+5];pixels[j4+3]=255
   }
  }
 }
 function mesh(o){
  if(!o.isMesh||o.renderOrder===-2)return;
  const mat=o.material,g=o.geometry,attr=g.attributes,pos=attr.position,land=attr.terrain,kind=mat.uniforms?.kind?.value;
  if(attr.stamp||!pos||mat.opacity===0)return;
  const count=pos.count;
  if(points.length<count*6)points=new Float32Array(count*6);
  for(let j=0;j<(o.isInstancedMesh?o.count:1);j++){
   local.copy(o.matrixWorld);
   if(o.isInstancedMesh){o.getMatrixAt(j,inst);local.multiply(inst)}
   ic.copy(one);if(o.instanceColor)o.getColorAt(j,ic);
   matrix.multiplyMatrices(view,local);normal.getNormalMatrix(local);
   for(let i=0;i<count;i++){
    p.fromBufferAttribute(pos,i).applyMatrix4(matrix);
    if(attr.normal)n.fromBufferAttribute(attr.normal,i).applyMatrix3(normal).normalize();else n.set(0,0,1);
    let l=.45+.68*Math.max(0,-.44*n.x+.69*n.y+.57*n.z);
    if(land){
     const a=land.getY(i),v=land.getX(i),f=Math.pow(Math.max(0,1-n.z),3);
     if(kind===0){
      const gold=Math.max(0,(v-.83)*5)*a;
      color.setRGB(.024+.44*gold+.12*f,.05+.28*gold+.24*f,.115+.09*gold+.41*f)
     }else if(kind===1)color.setRGB(.8-.41*a*(1-v),.78-.24*a*(1-v),.9-.21*a*v);
     else{
      let coast=a*Math.max(0,1-Math.abs(v-.47)*14),h=a*Math.min(1,Math.max(0,(v-.46)*16));
      color.setRGB(.014+.106*h+.56*coast,.14+.12*h+.35*coast+.17*f,.12+.12*a-.16*h+.26*coast+.16*f)
     }
    }else{
     color.copy(mat.color||mat.uniforms?.dye?.value||mat.uniforms?.a?.value||one);
     if(attr.color)color.multiply(tmp.fromBufferAttribute(attr.color,i));
     color.multiply(ic);if(mat.emissive)color.add(mat.emissive);
     if(mat.isMeshBasicMaterial)l=1
    }
    const k=i*6;points[k]=(1+p.x)*size/2;points[k+1]=(1-p.y)*height/2;points[k+2]=p.z;
    points[k+3]=255*Math.sqrt(color.r*l);points[k+4]=255*Math.sqrt(color.g*l);points[k+5]=255*Math.sqrt(color.b*l)
   }
   const idx=g.index?.array;
   if(idx){for(let i=0;i<idx.length;i+=3)triangle(idx[i]*6,idx[i+1]*6,idx[i+2]*6)}
   else for(let i=0;i<count-2;i+=3)triangle(i*6,i*6+6,i*6+12)
  }
 }
 const tmp=C(0),project=x=>x.applyMatrix4(view),dot=v=>[size*.5*(1+v.x),height*.5*(1-v.y)];
 function accent(o){
  if(o.isSprite){
   const v=project(p.setFromMatrixPosition(o.matrixWorld)),[x,y]=dot(v);
   if(depth[Math.round(y)*size+Math.round(x)]<v.z-.0004)return;
   const w=p.setFromMatrixScale(o.matrixWorld).x*Math.min(size,height)*.31*cameraZoom;
   if(o.material.map!==halo&&o.material.map?.image){ctx.drawImage(o.material.map.image,x-w/2,y-w/2,w,w);return}
   const gradient=ctx.createRadialGradient(x,y,0,x,y,w*.5);
   gradient.addColorStop(0,o.material.color.getStyle());gradient.addColorStop(1,'rgba(0,0,0,0)');
   ctx.fillStyle=gradient;ctx.fillRect(x-w/2,y-w/2,w,w);return
  }
  if(o.userData.dial){
   const until=o.material.uniforms.until.value;
   ctx.globalAlpha=1;ctx.lineWidth=Math.max(1.4,Math.min(size,height)*cameraZoom*.012);
   for(const seg of o.userData.dial){
    const end=Math.min(until,seg.end);if(end<=seg.start)break;
    ctx.beginPath();let first=true;ctx.strokeStyle=seg.color;
    const steps=Math.ceil((end-seg.start)/6);
    for(let i=0;i<=steps;i++){
     const v=project(dir(seg.start+(end-seg.start)*i/steps).multiplyScalar(1.407).applyMatrix4(o.matrixWorld)),[x,y]=dot(v);
     if(depth[Math.round(y)*size+Math.round(x)]<v.z-.0001){first=true;continue}
     if(first)ctx.moveTo(x,y);else ctx.lineTo(x,y);first=false
    }
    ctx.stroke()
   }
   return
  }
  if(!o.isLine)return;
  ctx.beginPath();const a=o.geometry.attributes.position;let move=true;
  for(let i=0;i<a.count;i++){
   const v=project(p.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld)),[x,y]=dot(v);
   if(depth[Math.round(y)*size+Math.round(x)]<v.z-.0001){move=true;continue}
   if(move||o.isLineSegments&&i%2===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);move=false
  }
  ctx.lineWidth=.95;ctx.strokeStyle=o.material.color.getStyle();ctx.globalAlpha=o.material.opacity;ctx.stroke();ctx.globalAlpha=1
 }
 return {cpu:true,domElement:canvas,setSize(w,h=w){
  canvas.height=height=h;canvas.width=size=w;image=ctx.createImageData(w,h);pixels=image.data;
  depth=new Float32Array(w*h);backZ=new Float32Array(w*h);back=new Uint8ClampedArray(w*h*4);key=''
 },render(scene,cam,surface){
  if(!image)this.setSize(196);
  scene.updateMatrixWorld(true);cam.updateMatrixWorld(true);view.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
  cameraZoom=cam.zoom/Math.max(1,cam.aspect);const id=surface.matrixWorld.elements.join(',')+':'+cam.zoom+':'+cam.aspect+':'+cam.projectionMatrix.elements.slice(8,10);
  if(staticMesh!==surface||key!==id){
   depth.fill(1);pixels.fill(0);surface.traverseVisible(mesh);back.set(pixels);backZ.set(depth);key=id;staticMesh=surface
  }else{pixels.set(back);depth.set(backZ)}
  const root=surface.parent;
  for(const o of root.children)if(o!==surface)o.traverseVisible(mesh);
  ctx.putImageData(image,0,0);
  for(const o of root.children)if(o!==surface)o.traverseVisible(accent)
 },renderLists:{dispose(){staticMesh=null}},dispose(){staticMesh=back=backZ=pixels=image=depth=null}}
}

function mount(canvas,rows,index,girl,config={},snapshot=null){
const radius=config.radius??1,markerScale=config.marks??1,today=!!config.today;
const nowMinute=()=>{const d=new Date();return d.getHours()*60+d.getMinutes()+d.getSeconds()/60+d.getMilliseconds()/60000};
const past=!today&&!config.future;
const moodRows=rows.filter(r=>r.kind==='mood');
const timeline=rows.dialTimeline??{uniformMood:moodRows.some(r=>!r.all)?null:moodRows.at(-1)?.value,moods:moodRows.filter(r=>!r.all)};
const palette=Object.fromEntries(colors.map((c,i)=>[i+1,'#'+c.toString(16).padStart(6,'0')]));
const dial=config.future?[]:window.SetkaObservationsV1?.dayClockSegments(timeline,1440,true,palette)??[{start:0,end:1440,color:'#ffffff',colorEnd:'#ffffff'}];
const previousHalo=halo;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(34,1,.1,20),root=new T.Group(),layers={},targets=[],actions=[];
for(let k of ['ring','mood','event','state','note','squish','bio']){layers[k]=new T.Group();root.add(layers[k])}
const sun=new T.DirectionalLight(0xfff2d9,2.45),rim=new T.DirectionalLight(0x91caff,1.45);
sun.position.set(-4,7,5);rim.position.set(2,1,-4);
scene.add(root,new T.HemisphereLight(0xfff6ff,0xc2b5e4,1.45),sun,rim);
halo=texture(c=>{let g=c.createRadialGradient(64,64,0,64,64,64);[1,.6,.21,.06,0].forEach((v,i)=>g.addColorStop(i/4,'rgba(255,255,255,'+v+')'));c.fillStyle=g;c.fillRect(0,0,128,128)});
const family=palettes[index],finishOf=(k,name)=>+family[0][Math.max(0,events.indexOf(name))];
function buildEvent(name){
 if(!events.includes(name)){
  const gem=new T.Mesh(new T.OctahedronGeometry(.33),new T.MeshStandardMaterial({color:0xffdaa2,metalness:.4,roughness:.32}));gem.position.y=.33;
  const holder=new T.Group();holder.add(gem);return holder
 }
 return [objectArt,placeArt,emblemArt,orbitalArt][finishOf('event',name)](name)
}
function glow(p,pos,size,color,opacity=.65){
let s=new T.Sprite(new T.SpriteMaterial({map:halo,color,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending}));s.position.copy(pos);s.scale.setScalar(size);p.add(s);return s}
function arc(a,b,r,z=0,n=84){return Array.from({length:n+1},(_,i)=>dir(a+(b-a)*i/n,z).multiplyScalar(r))}
function clockRing(){
let p=layers.ring;
for(let [r,o] of [[1.4,.26],[1.44,.15],[1.32,.13]])line(p,arc(0,1440,r,0,240),0xdadfff,o);
let ticks=[];for(let i=0;i<144;i++){let m=i*10;ticks.push(dir(m).multiplyScalar(1.4),dir(m).multiplyScalar(i%6?1.378:1.325))}
line(p,ticks,0xe4e6ff,.58,true);
for(let i=0;i<24;i+=3){
let major=i%6===0,t=texture((c,n)=>{c.fillStyle=major?'white':'#bfc2dc';c.textAlign='center';c.textBaseline='middle';c.font='500 70px Arial';c.fillText(String(i).padStart(2,'0'),64,67)}),s=new T.Sprite(new T.SpriteMaterial({map:t,transparent:true,depthWrite:false}));s.scale.setScalar(major?.245:.177);s.position.copy(dir(i*60).multiplyScalar(1.546));p.add(s)}
}
function moods(rows){
const p=layers.mood,positions=[],tints=[],alphas=[],minutes=[];
function strip(a,b,inner,outer,z,c,alpha,last=c){
let steps=Math.max(2,Math.ceil((b-a)/6));
for(let i=0;i<steps;i++){
for(let [j,r,v] of [[0,inner,0],[1,inner,0],[0,outer,1],[1,inner,0],[1,outer,1],[0,outer,1]]){
let x=dir(a+(b-a)*(i+j)/steps,z).multiplyScalar(r);
minutes.push(a+(b-a)*(i+j)/steps);positions.push(...x.toArray());tints.push(...c.clone().lerp(last,(i+j)/steps).toArray());alphas.push(alpha[v])
}}}
rows.forEach((r,i)=>{
let b=rows[i+1]?.minute??Math.min(1440,r.minute+240),c=C(colors[r.value-1]),a=r.minute;

strip(a,b,.88,1.04,.31,c,[0,.27]);strip(a,b,1.04,1.27,.31,c,[.27,0]);
let marker=new T.Group();marker.position.copy(dir(a).multiplyScalar(1.405));p.add(marker);targets.push({p:marker,r});glow(marker,vec(0,0,0),.15,c,1)
});
for(const seg of dial){
 const a=seg.start,b=seg.end,c=C(seg.color),d=C(seg.colorEnd);
 strip(a,b,1.387,1.427,0,c,[1,1],d);
 strip(a,b,1.313,1.387,0,c,[0,.31],d);
 strip(a,b,1.427,1.49,0,c,[.29,0],d)
}
if(!positions.length)return;
let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('stamp',new T.Float32BufferAttribute(minutes,1));g.setAttribute('tint',new T.Float32BufferAttribute(tints,3));g.setAttribute('opacity',new T.Float32BufferAttribute(alphas,1));
p.add(new T.Mesh(g,new T.ShaderMaterial({side:T.DoubleSide,uniforms:{until:{value:1440}},forceSinglePass:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
vertexShader:'attribute float stamp; varying float mark; attribute vec3 tint; attribute float opacity; varying vec4 hue; void main(){mark=stamp;hue=vec4(tint,opacity);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
fragmentShader:'uniform float until; varying float mark; varying vec4 hue; void main(){if(mark>until)discard; gl_FragColor=vec4(pow(hue.rgb,vec3(.4545)),hue.a); }'})));p.children.at(-1).userData.dial=dial}
function star(p,c){
let pts=[];for(let i=0;i<8;i++){let a=i*tau/8,r=i%2?.012:.056;pts.push(vec(Math.cos(a)*r,Math.sin(a)*r,0))}
let faces=[];pts.forEach((v,i)=>{for(let z of [-.021,.021])faces.push(v,pts[(i+1)%8],vec(0,0,z))});
let mesh=new T.Mesh(new T.BufferGeometry().setFromPoints(faces),new T.MeshBasicMaterial({color:0xfffbee,side:T.DoubleSide}));p.add(mesh);glow(p,vec(0,0,0),.24,c,1);actions.push(t=>mesh.scale.setScalar(1+.16*Math.sin(t*2+p.position.x*6)))
}

function squish(p,r){let k=new T.Mesh(new T.TorusKnotGeometry(.077,.016,108,8,2,5),new T.MeshStandardMaterial({color:0x92e8ff,metalness:.43,roughness:.21,emissive:0x293971}));k.scale.setScalar(.7+Math.min(1,(r.value??2)/15));p.add(k);actions.push(t=>{k.rotation.set(t*.43,t*.7,t*.31)})}
function bio(p,r){let a=r.samples||[r.value];if(!a.length)return;if(r.metric==='cycle'){for(let i=0;i<5;i++){let o=line(p,Array.from({length:33},(_,j)=>vec(Math.sin(j*tau/32)*.019,(1-Math.cos(j*tau/32))*.047,.02)),0xffb4df,.87);o.rotation.z=(i-2)*.47}return}let l=line(p,a.flatMap((x,i)=>[vec((i/a.length-.5)*.27,.04,0),vec((i/a.length-.5)*.27+.009,.04+Math.min(.12,x*.00055),0)]),0xffbcde);let s=glow(p,vec(0,.05,0),.15,0xffabd9);if(r.metric==='pulse')actions.push(t=>s.material.opacity=.6+.37*Math.cos(t*tau*a[Math.floor(t)%a.length]/60));else l.rotation.z=.3}
function place(p,r,size,cache={}){
let base=cache[r.text]??=buildEvent(r.text);let o=base.clone();o.scale.multiplyScalar(size);o.rotation.y=-.18;p.add(o);
let finish=finishOf('event',r.text);
let plinth=new T.Mesh(new T.CylinderGeometry(size*.51,size*.43,.059,finish===3?6:32),new T.MeshStandardMaterial({color:[0xa28164,0x534e37,0x41454d,0x113e59][finish],metalness:finish>=2?.45:.05}));plinth.position.y=-.023;p.add(plinth);o.position.y=.006;
let rim=new T.Mesh(new T.TorusGeometry(size*.52,.006,6,48),new T.MeshBasicMaterial({color:[0xffe6a1,0xc6a473,0xb9cde8,0x57fcff][finish]}));rim.rotation.x=Math.PI/2;rim.position.y=.008;p.add(rim)
}

const sorted=rows.slice().sort((a,b)=>a.minute-b.minute);
const {marks,occupied}=hourLayout(sorted.filter(r=>!r.all));
const untimed=sorted.filter(r=>r.all);
untimed.forEach((r,i)=>{let d=dir(720+i*1440/untimed.length,.93);occupied.push(d);marks.push({r,d,size:.25,fit:.73})});
const surface=index>=7?makeQuiet(index,occupied,true):makeWorld(index,occupied,true);
root.add(surface);clockRing();moods(sorted.filter(r=>!r.all&&r.kind==='mood'));
const cache=Object.create(null),stars=[];
for(let {r,d,size,fit=1,stamp} of marks){
 const p=new T.Group(),k=r.kind;
 layers[k].add(p);align(p,d);p.position.copy(d).multiplyScalar(surface.radiusAt(d));
 let target={p,r,d,stamp:stamp??r.minute};targets.push(target);
 if(stamp!=null&&stamp!==r.minute)target.guide=line(layers[k],[dir(stamp,.16).multiplyScalar(1.24),dir(r.minute).multiplyScalar(1.32)],0xffe6b9,.85);
 if(k==='event'){place(p,r,size,cache);p.scale.setScalar(.86*fit)}
 else if(k==='state'){
  const j=stateNames.indexOf(r.text),i=j<0?Array.from(r.text).reduce((h,a)=>(h*31+a.codePointAt(0))%16,0):j;
  const f=+family[1][i],v=(r.value??5)/10;
  let o=f===1?botanyArt(i,v):f===2?glassArt(i,v):skySculpture(i,v,f===3);
  o.scale.multiplyScalar((.26+.085*v)*fit);o.position.y=.012;p.add(o);if(o.userData.tick)actions.push(t=>{if(p.visible)o.userData.tick(t)})
 }else if(k==='note'){
   if(!r.all){
    let radius=1.28; p.position.copy(d).multiplyScalar(radius);
    while(stars.some(s=>s.distanceTo(p.position)<.08)&&radius<1.52){radius+=.085;p.position.copy(d).multiplyScalar(radius)}
    stars.push(p.position)
   }else p.position.addScaledVector(d,.1);
   star(p,colors[r.value-1]||0xffe6b1)
 }else if(k==='squish'){p.position.addScaledVector(d,.115);squish(p,r);p.scale.setScalar(fit)}
 else if(k==='bio'){bio(p,r);p.scale.setScalar(fit)}
 else if(k==='mood'){glow(p,vec(0,.05,0),.2,colors[r.value-1]);p.add(new T.Mesh(new T.SphereGeometry(.055,16,12),new T.MeshBasicMaterial({color:colors[r.value-1]})))}
 if(index>=7&&(k==='event'||k==='state')){const o=contactMark(p,.26*fit,index===8);o.scale.setScalar(1/p.scale.x);o.position.y=-1/p.scale.x}
}
surface.scale.setScalar(radius);
for(const {p,r} of targets){
 if(r.kind==='mood'&&!r.all)continue;
 if(r.kind!=='note'||r.all)p.position.multiplyScalar(radius);
 const factor=markerScale;
 p.scale.multiplyScalar(factor);
 for(const child of p.children)if(child.renderOrder===-2){child.position.y*=radius/factor;child.scale.multiplyScalar(radius/factor)}
}
// Keep the walker's silhouette clear while preserving each mark's clock angle.
// Shift crowded columns together, leaving the outermost track for the traveller.
const tracks=targets.filter(t=>!t.r.all&&['event','state','squish','bio'].includes(t.r.kind));
for(const t of tracks){t.baseScale=t.p.scale.clone();t.basePosition=t.p.position.clone();t.shift=0}
function clearPath(){
 for(const t of tracks){
  const delta=Math.abs(minute-t.stamp),distance=Math.min(delta,1440-delta);
  const u=walker.visible?Math.min(1,Math.max(0,(87-distance)/47)):0;
  const shift=u*u*(3-2*u);
  if(t.shift===shift)continue;
  t.shift=shift;
  const {p,d}=t;
  const radial=Math.hypot(d.x,d.y)*(1-.295*shift);
  const n=dir(t.stamp,Math.sqrt(1-radial*radial));
  align(p,n);
  if(shift)p.position.copy(n).multiplyScalar((surface.radiusAt(n)+(t.r.kind==='squish'?.115:0))*radius);
  else p.position.copy(t.basePosition);
  p.scale.copy(t.baseScale).multiplyScalar(1-.17*shift)
 }
}
// The marker and actor use the exact same local direction as hour ticks.
const cursor=new T.Group();root.add(cursor);
const pin=new T.Mesh(new T.SphereGeometry(.034,12,8),new T.MeshBasicMaterial({color:0xffffff}));
cursor.add(pin);glow(cursor,vec(0,0,0),.27,0xffe3a8,.93);
line(cursor,arc(-11,11,1.409,0,16).map(v=>v.sub(dir(0).multiplyScalar(1.409))),0xffefbc,1);
const walker=new T.Group(),actor=makeTraveller(girl,true);walker.add(actor);const strideScale=.255*(config.traveller??1);actor.scale.setScalar(strideScale*radius);root.add(walker);
clearTimeout(idle);if(sharedRenderer&&sharedRenderer.domElement!==canvas){sharedRenderer.dispose();sharedRenderer=null}
if(!sharedRenderer){
 try{sharedRenderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'})}
 catch(error){sharedRenderer=software(canvas)}
}
const renderer=sharedRenderer;
let big=false,playing=false,replay=false,minute=today?nowMinute():past?(performance.now()*.04)%1440:0,cycles=0,panX=0,panY=0,zoom=1,raf=0,last=0,elapsed=0,visible=true,lost=false,dead=false,selected=null,close,controls,card,restorePlay=false;
const ptr=new Map();
function clock(){
 if(!controls||today)return;
 controls.tour.textContent=replay?'Ⅱ':'▷';
 controls.tour.setAttribute('aria-label',replay?'Остановить ход дня':'Показать ход дня')
}
function project(item){
 let h={event:.115,state:.14,bio:.055}[item.r.kind]||0;
 let v=item.p.localToWorld(vec(0,h,0));
 if(v.z<0&&Math.hypot(v.x,v.y)<radius*1.02)return null;
 v.project(cam);const rect=canvas.getBoundingClientRect();
 return {x:rect.left+(v.x+1)*rect.width/2,y:rect.top+(1-v.y)*rect.height/2}
}
function positionCard(){
 const point=project(selected);if(!point){dismiss();return}
 const w=card.offsetWidth,h=card.offsetHeight,x=Math.min(innerWidth-w-12,Math.max(12,point.x-w/2));
 const below=point.y-h<58;
 card.style.left=x+'px';card.style.top=Math.max(12,Math.min(innerHeight-h-12,below?point.y+24:point.y-h-26))+'px';
 card.style.setProperty('--tip',Math.max(18,Math.min(w-18,point.x-x))+'px');card.classList.toggle('below',below)
}
function dismiss(){if(!selected)return;selected=null;card.hidden=true;playing=restorePlay;clock()}
function show(item){
 dismiss();restorePlay=playing;playing=false;selected=item;card.hidden=false;
 const r=item.r;card.querySelector('small').textContent=r.all?'За весь день':timeText(r.minute);
 card.querySelector('strong').textContent=r.title;card.querySelector('p').textContent=r.detail||'';
 card.querySelector('p').scrollTop=0;positionCard();clock()
}
function render(dt){
 if(today)minute=nowMinute();
 else if(replay&&playing){minute+=dt*40;if(minute>=1440){minute=0;replay=playing=false;clock()}}
 else if(past&&!replay)minute=(minute+dt*40)%1440;
 elapsed+=dt;cycles=(cycles+dt*.96)%1;
 const normal=dir(minute);
 walker.visible=cursor.visible=today||past;
 clearPath();align(walker,normal);walker.position.copy(normal).multiplyScalar(radius*surface.radiusAt(normal));
 cursor.position.copy(normal).multiplyScalar(1.407);
 cursor.rotation.z=-minute*tau/1440;
 actor.pose(cycles,1,1/strideScale);
 pin.scale.setScalar((big?1:1.52)+.1*Math.sin(elapsed*3));
 for(const item of targets){item.p.visible=!replay||item.r.all||item.r.minute<=minute;if(item.guide)item.guide.visible=item.p.visible}
 for(const o of layers.mood.children)if(o.material?.uniforms?.until)o.material.uniforms.until.value=today?minute:past?1440:0;
 for(const f of actions)f(elapsed);
 const width=big?Math.max(1,canvas.clientWidth):196,height=big?Math.max(1,canvas.clientHeight):196;
 const dpi=big?Math.min(devicePixelRatio||1,2.5,Math.sqrt((renderer.cpu?530000:2200000)/(width*height))):1;
 const w=Math.round(width*dpi),h=Math.round(height*dpi);
 if(canvas.width!==w||canvas.height!==h)renderer.setSize(w,h,false);
 cam.position.z=5.44;cam.aspect=width/height;cam.zoom=zoom*Math.min(1,cam.aspect);cam.updateProjectionMatrix();
 if(big){
  cam.projectionMatrix.elements[8]-=2*panX/width;
  cam.projectionMatrix.elements[9]+=2*panY/height;
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
 }
 if(renderer.cpu)renderer.render(scene,cam,surface);else renderer.render(scene,cam);
 if(selected)positionCard();
}
function frame(now){
 if(dead||lost||!visible||document.hidden){raf=0;return}
 raf=requestAnimationFrame(frame);
 if(now-last<(renderer.cpu?(big?49:65):(big?31:49)))return;
 const dt=last?Math.min(.1,(now-last)/1000):0;last=now;render(dt)
}
function wake(){if(!raf&&!dead&&!lost&&visible&&!document.hidden){last=0;raf=requestAnimationFrame(frame)}}
if(snapshot){
 try{render(0);snapshot.width=snapshot.height=196;snapshot.getContext('2d').drawImage(canvas,0,0)}
 finally{dispose(root);halo?.dispose();halo=previousHalo;renderer.renderLists.dispose()}
 return
}
const observer=typeof IntersectionObserver==='undefined'?null:new IntersectionObserver(e=>{visible=e.at(-1).isIntersecting;wake()});observer?.observe(canvas);
const onLost=e=>{e.preventDefault();lost=true},onRestored=()=>{lost=false;wake()};
canvas.addEventListener('webglcontextlost',onLost);canvas.addEventListener('webglcontextrestored',onRestored);
document.addEventListener('visibilitychange',wake);
function resize(){if(big&&!dead&&!lost){render(0);wake()}}
window.addEventListener('resize',resize);
let moved,origin;
function magnify(r,x,y,dx=0,dy=0){
 const rect=canvas.getBoundingClientRect(),old=zoom;
 const u=Number.isFinite(x)?x-rect.left-rect.width/2:0,v=Number.isFinite(y)?y-rect.top-rect.height/2:0;
 zoom=Math.max(.18,Math.min(32,zoom*r));
 const lim=Math.max(0,zoom-1)*Math.min(rect.width,rect.height)*.49;
 const shift=n=>Math.max(-lim,Math.min(lim,n));
 panX=shift((panX-u)*zoom/old+u+dx);panY=shift((panY-v)*zoom/old+v+dy)
}
const gap=()=>{let [a,b]=ptr.values();return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)};
let tapReady=false;
canvas.onpointerdown=e=>{tapReady=false;if(!big)return;canvas.setPointerCapture?.(e.pointerId);ptr.set(e.pointerId,e);origin=e;moved=ptr.size>1};
canvas.onpointermove=e=>{
 const old=ptr.get(e.pointerId);if(!big||!old)return;
 if(ptr.size===2){dismiss();const g=gap(),[a,b]=ptr.values();ptr.set(e.pointerId,e);
 if(g)magnify(gap()/g,(a.clientX+b.clientX)/2,(a.clientY+b.clientY)/2,(e.clientX-old.clientX)/2,(e.clientY-old.clientY)/2);return}
 if(Math.hypot(e.clientX-origin.clientX,e.clientY-origin.clientY)>6)moved=true;
 if(!moved)return;dismiss();
 const k=3.6/Math.min(canvas.clientWidth,canvas.clientHeight)/zoom;
 root.quaternion.premultiply(new T.Quaternion().setFromEuler(new T.Euler((e.clientY-old.clientY)*k,(e.clientX-old.clientX)*k,0))).normalize();ptr.set(e.pointerId,e)
};
canvas.onwheel=e=>{if(!big)return;e.preventDefault();dismiss();magnify(Math.exp(-e.deltaY*.002),e.clientX,e.clientY)};
canvas.onpointercancel=e=>{moved=true;ptr.delete(e.pointerId)};
canvas.onpointerup=e=>{
 tapReady=big&&ptr.delete(e.pointerId)&&!moved&&!ptr.size&&Math.hypot(e.clientX-origin.clientX,e.clientY-origin.clientY)<=6;
};
// Consume the browser click before returning the canvas to the calendar.
// Otherwise iOS can deliver the end of a tap to the sheet backdrop.
canvas.onclick=e=>{
 if(!big)return;
 e.preventDefault();e.stopPropagation();
 if(!tapReady)return;
 tapReady=false;
 let hit=null,best=24;
 for(const item of targets){if(!item.p.visible)continue;let v=project(item);if(!v)continue;
  let d=Math.hypot(v.x-e.clientX,v.y-e.clientY);if(d<best){hit=item;best=d}}
 if(hit&&selected!==hit)show(hit);else if(selected)dismiss();else close()
};
render(0);wake();
return {
 expand(ui,exit){
  controls=ui;card=ui.card;close=exit;big=true;visible=true;
  ui.tour.hidden=today||!!config.future;
  ui.tour.onclick=()=>{dismiss();replay=!replay;playing=replay;minute=0;clock()};
  clock();
  card.querySelector('button').onclick=dismiss;
  render(0);wake()
 },
 shrink(){dismiss();tapReady=false;ptr.clear();controls=card=close=null;big=replay=playing=false;root.quaternion.identity();panX=panY=0;zoom=1;render(0);wake()},
 repaint(){if(!dead&&!big)render(0)},
 destroy(){window.removeEventListener('resize',resize);canvas.onclick=canvas.onwheel=null;dead=true;cancelAnimationFrame(raf);observer?.disconnect();document.removeEventListener('visibilitychange',wake);canvas.onpointerdown=canvas.onpointerup=canvas.onpointercancel=canvas.onpointermove=null;canvas.removeEventListener('webglcontextlost',onLost);canvas.removeEventListener('webglcontextrestored',onRestored);dispose(root);halo?.dispose();renderer.renderLists.dispose();idle=setTimeout(()=>{renderer.dispose();sharedRenderer=null},12000)}
}
}
window.SetkaDayPlanet={mount};
})();
