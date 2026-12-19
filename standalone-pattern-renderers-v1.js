(() => {
"use strict";
const window=typeof globalThis.window==="object"?globalThis.window:globalThis;
const registry=window.SetkaPatternRegistryV1;
if(!registry)throw new Error("pattern_registry_required");
  const TENTACLE_ID="tentacle-orbit";
  const DANDELION_ID="dandelion";
  const FISH_ID="fish-wave";
  const BREATH_ID="breathing-fractal";
  const GROWTH_ID="breathing-fractal-growth";
  const RGB_ID="rgb-glitch-rings";
  const DNA_ID="stereo-dna";
  const GRID_ID="breathing-grid";

  const FIRST_LEVEL_FACTOR=2,clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),mod=(n,m)=>((n%m)+m)%m,rad=d=>d*Math.PI/180;
  function circle(t,x,d,u=d/Math.max(1,t.canvas.width)){
    if(!(d>0))return
    const v=t.setkaView
    if(!v?.custom||[1,2,5,6,7,10,12].includes(v.glyph)){
      t.beginPath();t.arc(x,0,d/2,0,Math.PI*2);t.stroke();return
    }
    const pen=v.ctx,r=d/2,n=clamp(Math.round(Math.PI*d/13),4,72)
    pen.beginPath()
    for(let i=0;i<n;i++){
      const a=i*2*Math.PI/n
      const [px,py]=v.projectLocal(x+r*Math.cos(a),r*Math.sin(a))
      v.mark(px,py,Math.min(4.6,r*.4)*(v.motion===6?v.flow(u,u).size:1),a+Math.PI/2)
    }
    pen.stroke()
  }
  // Explicit spatial coordinates for paired orbits and spiral arms.
  function projection(t){
    const v=t.setkaView;if(!v?.space)return null;
    v.native=true;
    const cy=Math.cos(v.yaw),sy=Math.sin(v.yaw),cx=Math.cos(v.pitch),sx=Math.sin(v.pitch);
    return (x,y,z)=>[x*cy+z*sy,y*cx-(z*cy-x*sy)*sx];
  }
  // Genesis 07. Keep the phase, two projected endpoints and depth order together.
  // Resolve the published SETKA sliders relative to the mother recipe at runtime.
  function spatialArms(view,W,H,c,frame){
    view.native=true;
    const {sin,cos,hypot,min,max,PI,abs}=Math,T=2*PI
    const pen=view.ctx,arms=c.numTentacles,steps=Math.ceil(c.tentacleLength/c.segmentStep)
    const zoom=c.tentacleLength/100,kind=view.glyph<0?1:view.glyph
    const phase=frame/60*.88*c.movementSpeed,spin=view.spinTime*.256
    const yaw=.51+(view.yaw-.4)+(spin-view.startTime*.256)*.55
    const tilt=.52+(view.pitch-.31)+.18*sin(spin),az=.112+.16*sin(phase*.35)+spin*.48
    const cy=cos(yaw),sy=sin(yaw),cx=cos(tilt),sx=sin(tilt),ca=cos(az),sa=sin(az)
    const R=min(W*.567,H*.378,495)
    const unit=min(W*.01,H*.0125,4.8)
    const lift=H>W?-view.rise*unit*.5:0
    const fit=1+view.expansion*(max(.25,min(1,.465*W/R,(H-125-(view.rise+16)*unit)/(2*R)))-1)
    const extent=(3*c.tentacleLength+c.baseRadius)/300+Math.max(.02,c.tentacleLength*c.circleSize/6000);
    const size=view.preview?min(W,H)*.36/Math.max(1,extent):R*fit*.755,depth=.48+.65*.52
    const rows=[],width=c.lineWeight
    const a=.43,freq=.473
    const shift=frame*c.colorSpeed*.5
    const audio=!view.preview&&window.SetkaAudioReactiveV1?.offsets?.(TENTACLE_ID,W,H)
    pen.save();pen.fillStyle='#000';pen.fillRect(0,0,W,H)
    pen.translate(W/2+(audio?.x||0),H/2+lift+(audio?.y||0))
    pen.lineCap=pen.lineJoin='round'
    function project(x,y,z){
      const X=x*cy+z*sy,Z=z*cy-x*sy,Y=y*cx-Z*sx,D=y*sx+Z*cx
      const f=size/(1-.26*D/Math.max(1,zoom))
      return [(X*ca-Y*sa)*f,(X*sa+Y*ca)*f,D,f]
    }
    // Use the very same arm and segment indices as in the flat recipe.
    for(let j=0;j<arms;j++)for(let i=0;i<steps;i++){
      const q=i*c.segmentStep,u=q/c.tentacleLength,h=T*j/arms
      const m=(1.08+1.55*a)*u*cos((1-u)*(1.35+2*freq)+phase)
      const v=(3*q+c.baseRadius)/300
      const e=view.flow(u,.065+.86*u,phase)
      const [x,y]=view.applyFlow(v*cos(h-m),v*sin(h-m),e)
      const P=project(x,y,depth*(.55*q/100*sin(phase+u*4+h*2)+e.dz))
      const radius=max(.075,(c.tentacleLength-q)*c.circleSize/20)*P[3]/300*e.size
      const angle=h-m+.65+az+e.angle
      const len=2*radius
      rows.push([P,[P[0]+len*cos(angle),P[1]+len*sin(angle)],radius,u,j])
    }
 rows.sort((a,b)=>a[0][2]-b[0][2])
 for(let [P,Q,r,u,arm] of rows){
 pen.strokeStyle=pen.fillStyle=tentacleColor(c.colorModeIndex,360*arm/arms,u*c.tentacleLength,P[0],P[1],shift,frame)
 let [x,y,z]=P,[X,Y]=Q,dx=X-x,dy=Y-y,h=Math.atan2(dy,dx),k=kind===15?Math.floor(u*8)%4:kind
 let alpha=clamp(.78+.44*z,0,1)
 pen.globalAlpha=alpha*(k===0||k===3||k===14?.96:.78)
 pen.lineWidth=width*max(.55,1+z*.38)
 let D=max(.65,r*.29)
 pen.beginPath()
 function circle(x,y,r){pen.moveTo(x+r,y);pen.arc(x,y,r,0,T)}
 function path(x,y,X,Y){pen.moveTo(x,y);pen.lineTo(X,Y)}
 function polygon(n,outer,inner=outer){for(let j=0;j<n;j++){let a=h+T*j/n,R=j%2?inner:outer;pen.lineTo(x+R*cos(a),y+R*sin(a))}pen.closePath()}
 if(k===0){circle(x,y,min(r*.48,4.3)*Math.sqrt(width));pen.fill();continue}
 if(k===1||k===12)circle(x,y,r)
 if(k===2)polygon(3,r*1.22)
 if(k===3||k===4||k===11)path(x,y,X,Y)
 if(k===4){for(let j=-2;j<=2;j++){let a=h+PI+j*.47;path(x,y,x+r*cos(a),y+r*sin(a))}}
 if(k===5)polygon(4,r*1.17)
 if(k===6)polygon(4,r*1.42,r*.47)
 if(k===7)pen.arc(x,y,r,h+phase,h+phase+PI*1.38)
 if(k===8){pen.moveTo(x,y);pen.quadraticCurveTo(x+dx*.5-dy*.23,y+dy*.5+dx*.23,X,Y);pen.quadraticCurveTo(x+dx*.5+dy*.23,y+dy*.5-dx*.23,x,y)}
 if(k===9||k===13){let N=k===9?14:4;for(let i=0;i<=N;i++){let f=i/N,v=k===9?.088*sin(f*PI*6):i%2?.14:-.04;pen.lineTo(x+dx*f-dy*v,y+dy*f+dx*v)}}
 if(k===10)polygon(10,r*1.24,r*.46)
 if(k===11)for(let j=1;j<5;j++)for(let s of [-1,1]){let f=j/6;path(x+dx*f,y+dy*f,x+dx*(f+.19)-dy*.13*s,y+dy*(f+.19)+dx*.13*s)}
 if(k===14){for(let j=0;j<6;j++)circle(x+dx*j/6,y+dy*j/6,max(.6,width*.74));pen.fill();continue}
 pen.stroke()
 if(k===3||k===12){pen.beginPath();circle(x,y,k===12?D:max(.6,width*1.125));if(k===3)circle(X,Y,width*.872);pen.fill()}
 }
 pen.restore()
 }
  function renderTentacle(t,w,h,c,f,thumb){if(t.setkaView?.space)return spatialArms(t.setkaView,w,h,c,f);const view=t.setkaView
    if(view)view.rigid=view.managed=view.localFlow=true
    t.save();t.fillStyle="#000";t.fillRect(0,0,w,h);const audioOffset=!thumb?window.SetkaAudioReactiveV1?.offsets?.("tentacle-orbit",w,h):null;t.translate(w/2+(audioOffset?.x||0),h/2+(audioOffset?.y||0));if(thumb){const ext=Math.max(40,c.tentacleLength*3+c.baseRadius+c.tentacleLength*c.circleSize/20),s=Math.min(.95,(Math.min(w,h)/2-5)/ext);t.scale(s,s)}const shift=f*c.colorSpeed*.5;for(let arm=0;arm<c.numTentacles;arm++){const i=arm*360/c.numTentacles,x0=Math.sin(rad(i))*c.baseRadius,y0=Math.cos(rad(i))*c.baseRadius;for(let q=0;q<c.tentacleLength;q+=c.segmentStep){const a=Math.cos(rad(c.tentacleLength-q+f*c.movementSpeed))*q,x=Math.sin(rad(i-a))*(q*3),y=Math.cos(rad(i-a))*(q*3),d=(c.tentacleLength-q)*c.circleSize/10;t.strokeStyle=tentacleColor(c.colorModeIndex,i,q,x,y,shift,f);t.lineWidth=c.lineWeight;t.beginPath();if(view&&view.motion>=0){
      const u=q/c.tentacleLength,e=view.flow(u,.065+.86*u,f/60*.88*c.movementSpeed)
      const [X,Y]=view.applyFlow(x0+x,y0+y,e,3*c.tentacleLength)
      t.arc(X,Y,Math.max(.075,d/2)*e.size,0,Math.PI*2)
    }else t.arc(x0+x,y0+y,Math.max(.075,d/2),0,Math.PI*2);t.stroke()}}t.restore()}
  function tentacleColor(m,i,q,x,y,s,f){switch(m){case 0:return"#fff";case 1:return`hsl(${mod(i+q*2+s,360)} 100% 50%)`;case 2:return`hsl(${mod(f+q*2,360)} 100% 50%)`;case 3:return"hsl(200 100% 50%)";case 4:return"hsl(330 100% 50%)";case 5:return`hsl(${mod(Math.atan2(y,x)*180/Math.PI+180+s,360)} 100% 50%)`;case 6:return`hsl(${mod(i+s,360)} 100% 50%)`;case 7:return`hsl(${mod(q*5+s,360)} 100% 50%)`;case 8:return`hsl(${mod(x+y+s,360)} 100% 50%)`;default:return"#fff"}}
  const dx1=(z,v)=>Math.sin(z/10)*100+Math.cos(z/v)*100,dy1=(z,v)=>Math.cos(z/10)*100+Math.sin(z/v)*100,dx2=(z,v)=>Math.sin(z/10)*10+Math.cos(z/v)*100,dy2=(z,v)=>Math.cos(z/10)*10+Math.sin(z/v)*100;
  function renderDandelion(t,w,h,c,f,thumb){t.save();t.fillStyle=thumb||c.backgroundAlpha>=254?"#000":`rgba(0,0,0,${clamp(c.backgroundAlpha/255,0,1)})`; t.fillRect(0,0,w,h);const audioOffset=!thumb?window.SetkaAudioReactiveV1?.offsets?.("dandelion",w,h):null;t.translate(w/2+(audioOffset?.x||0),h/2+(audioOffset?.y||0));if(thumb){const ext=Math.max(220,220*c.zoom),s=Math.min(.95,(Math.min(w,h)/2-6)/ext);t.scale(s,s)}t.scale(c.zoom,c.zoom);t.rotate(Math.sin(f*c.angleSpeed));const project=projection(t),tv=f*c.tSpeed,shift=f*.5;for(let i=1;i<c.numShapes;i++){const z=tv+i;let x1=dx1(z,c.v1),y1=dy1(z,c.v1),x2=dx2(z,c.v1),y2=dy2(z,c.v1);
const v=t.setkaView
let factor=1,offsetZ=0
if(v&&v.motion>=0){
 v.localFlow=true
 const unit=100/.47
 const e=v.flow(i/c.numShapes,Math.hypot(x1,y1)/unit)
 ;[x1,y1]=v.applyFlow(x1,y1,e,unit)
 ;[x2,y2]=v.applyFlow(x2,y2,e,unit)
 factor=e.size;offsetZ=e.dz*unit
}
if(project){
 const depth=2*Math.sin((z/c.v1+z/10-Math.PI/2)/2);
 [x1,y1]=project(x1,y1,100*depth+offsetZ);
 [x2,y2]=project(x2,y2,Math.sqrt(1000)*depth);
}
const coord=mod(((Math.atan2(y1,x1)+Math.PI)*180/Math.PI)*2+shift,360),idx=mod(i*.8+shift,360);t.strokeStyle=[1,3,4].includes(c.colorModeIndex)?`hsl(${coord} 100% 50%)`:[5,6,8].includes(c.colorModeIndex)?`hsl(${idx} 100% 50%)`:"#fff";t.lineWidth=c.lineWeight;t.beginPath();t.moveTo(x1,y1);t.lineTo(x2,y2);t.stroke();t.fillStyle=[1,2].includes(c.colorModeIndex)?`hsl(${coord} 100% 50%)`:[5,7].includes(c.colorModeIndex)?`hsl(${idx} 100% 50%)`:[4,8].includes(c.colorModeIndex)?"#000":"#fff";const r=Math.max(.25,c.pointSize/2)*factor;t.beginPath();t.arc(x1,y1,r,0,Math.PI*2);t.fill();t.beginPath();t.arc(x2,y2,r,0,Math.PI*2);t.fill()}t.restore()}
  function renderFish(t,w,h,c,f,thumb){t.save();t.fillStyle="#000";t.fillRect(0,0,w,h);const audioOffset=!thumb?window.SetkaAudioReactiveV1?.offsets?.("fish-wave",w,h):null;t.translate(w/2+(audioOffset?.x||0),h/2+(audioOffset?.y||0));if(thumb){const md=c.baseRadius+Math.max(0,c.numLayers-1)*c.ringSpacing,ext=md/2+c.waveAmplitude+c.glitchOffset*2+4,s=Math.min(1,(Math.min(w,h)/2-5)/Math.max(1,ext));t.scale(s,s)}const tt=f*c.waveSpeed,a=c.ringAlpha/255;t.lineWidth=c.strokeW;for(let i=0;i<c.numLayers;i++){const side=Math.sin(tt-i*.2)*c.waveAmplitude,d=c.baseRadius+i*c.ringSpacing;if(c.glitchEnabled&&c.colorModeIndex!==0){t.strokeStyle=`rgba(255,0,0,${a})`;circle(t,side,d);t.strokeStyle=`rgba(0,255,0,${a})`;circle(t,c.glitchOffset+side,d);t.strokeStyle=`rgba(0,100,255,${a})`;circle(t,c.glitchOffset*2+side,d)}t.strokeStyle=c.colorModeIndex===1?`rgba(255,255,255,${a})`:c.colorModeIndex===2?`hsla(${mod(tt*100+i*5,360)},100%,50%,${a})`:`rgba(255,255,255,${a})`;circle(t,side,d)}t.restore()}
  function branchBreath(t,len,d,c,f){if(!d)return;t.strokeStyle=c.colorModeIndex===1?"rgb(170,190,255)":c.colorModeIndex===2?`hsl(${mod(f*c.hueRate*100+len*.4,360)} 80% 55%)`:"#fff";t.lineWidth=c.strokeW;t.beginPath();t.moveTo(0,0);t.lineTo(len,0);t.stroke();t.save();t.translate(len,0);t.save();t.rotate(Math.PI/6);branchBreath(t,len*.6,d-1,c,f);t.restore();t.save();t.rotate(-Math.PI/6);branchBreath(t,len*.6,d-1,c,f);t.restore();t.restore()}
  function renderBreath(t,w,h,c,f,thumb){t.save();t.fillStyle="#000";t.fillRect(0,0,w,h);const audioOffset=!thumb?window.SetkaAudioReactiveV1?.offsets?.("breathing-fractal",w,h):null;t.translate(w/2+(audioOffset?.x||0),h/2+(audioOffset?.y||0));const sm=1+Math.sin(f*c.pulseSpd)*c.pulseAmp;if(thumb){const ext=Math.max(50,c.baseLen*(1+Math.abs(c.pulseAmp))*2.5),s=Math.min(.96,(Math.min(w,h)/2-5)/ext);t.scale(s,s)}for(let i=0;i<c.branches;i++){t.save();t.rotate(Math.PI*2/c.branches*i);branchBreath(t,c.baseLen*sm,c.layers,c,f);t.restore()}t.restore()}
  const growthAt=(f,s)=>{const p=mod(f*s,2);return p<=1?p:2-p},levelWeight=(d,c)=>d===1?c.firstLevelFactor:Math.pow(c.levelSpeedRatio,d-1);
  function totalWeight(c){let s=c.firstLevelFactor;for(let i=2;i<=c.maxDepth;i++)s+=Math.pow(c.levelSpeedRatio,i-1);return Math.max(.00001,s)}
  function levelStart(d,c){if(d===1)return 0;let s=c.firstLevelFactor;for(let i=2;i<d;i++)s+=Math.pow(c.levelSpeedRatio,i-1);return s}
  function branchGrowth(t,len,d,g,c,f,sum){if(d>c.maxDepth)return;const w=levelWeight(d,c),from=levelStart(d,c)/sum,to=(levelStart(d,c)+w)/sum;if(g<from)return;const p=clamp((g-from)/Math.max(.00001,to-from),0,1),x2=len*p;t.strokeStyle=c.colorModeIndex===1?"rgb(170,190,255)":c.colorModeIndex===2?`hsl(${mod(f*c.hueRate*100+x2*.4,360)} 80% 55%)`:"#fff";t.lineWidth=c.strokeW;t.beginPath();t.moveTo(0,0);t.lineTo(x2,0);t.stroke();if(p>=1&&d<c.maxDepth){t.save();t.translate(len,0);t.save();t.rotate(Math.PI/6);branchGrowth(t,len*.6,d+1,g,c,f,sum);t.restore();t.save();t.rotate(-Math.PI/6);branchGrowth(t,len*.6,d+1,g,c,f,sum);t.restore();t.restore()}}
  function renderGrowth(t,w,h,c,f,thumb){
    if(t.setkaView&&(t.setkaView.space||(!thumb&&t.setkaView.custom)))return radialGrowth(t.setkaView,w,h,c,f)
    t.save();t.fillStyle="#000";t.fillRect(0,0,w,h);const audioOffset=!thumb?window.SetkaAudioReactiveV1?.offsets?.("breathing-fractal-growth",w,h):null;t.translate(w/2+(audioOffset?.x||0),h/2+(audioOffset?.y||0));const g=Math.max(.055,growthAt(f,c.pulseSpeed));if(thumb){const ext=Math.max(60,c.baseLen*2.6),s=Math.min(.95,(Math.min(w,h)/2-5)/ext);t.scale(s*c.zoom,s*c.zoom)}else t.scale(c.zoom,c.zoom);const sum=totalWeight(c);for(let i=0;i<c.branches;i++){t.save();t.rotate(Math.PI*2/c.branches*i);branchGrowth(t,c.baseLen,1,g,c,f,sum);t.restore()}t.restore()}
  // Project a tree once per generation. The cached local directions survive
  // style changes. Growth only changes the fraction of the last generation.
  let treeKey='',levels=[]
  function radialGrowth(v,w,h,c,f){
    const {cos,sin,sqrt,PI}=Math,pen=v.ctx,T=2*PI
    const key=[c.branches,c.maxDepth,v.space].join('/')
    if(key!==treeKey){
      levels=Array.from({length:c.maxDepth},()=>[])
      function fork(d,x,y,z,a,b,k){
        const L=.6**d,dx=L*a,dy=L*b,dz=L*k
        levels[d].push([x,y,z,dx,dy,dz])
        if(d+1===c.maxDepth)return
        // Pick a perpendicular in the local tangent plane. Rotate the
        // plane around the branch from one fork to the next in 3D.
        const n=Math.hypot(a,b)||1,u=-b/n,V=a/n
        const angle=v.space?d*2.39996323:0,C=cos(angle),S=sin(angle)
        const tx=u*C-k*V*S,ty=V*C+k*u*S,tz=n*S
        for(const sign of [-.5,.5])fork(d+1,x+dx,y+dy,z+dz,
          .8660254*a+sign*tx,.8660254*b+sign*ty,.8660254*k+sign*tz)
      }
      for(let j=0;j<c.branches;j++){
        const z=v.space?1-2*(j+.5)/c.branches:0,r=sqrt(1-z*z),a=v.space?j*2.39996323:j*T/c.branches
        fork(0,0,0,0,r*cos(a),r*sin(a),z)
      }
      treeKey=key
    }
    const yaw=v.space?v.yaw:0,tilt=v.space?v.pitch:0
    const cy=cos(yaw),sy=sin(yaw),cp=cos(tilt),sp=sin(tilt)
    const L=v.preview?Math.min(c.baseLen*c.zoom,Math.min(w,h)*.16):c.baseLen*c.zoom,g=Math.max(.055,growthAt(f,c.pulseSpeed)),sum=totalWeight(c)
    const off=!v.preview&&window.SetkaAudioReactiveV1?.offsets?.(GROWTH_ID,w,h)
    function project(x,y,z,u){
      if(v.motion>=0){const e=v.flow(u,Math.hypot(x,y)/2.5);[x,y]=v.applyFlow(x,y,e,2.5);z+=e.dz}
      const Z=z*cy-x*sy,Y=y*cp-Z*sp,D=y*sp+Z*cp
      const X=x*cy+z*sy,k=L/(1-D*.085)
      return [X*k,Y*k]
    }
    v.managed=v.native=true
    pen.save();pen.fillStyle='#000';pen.fillRect(0,0,w,h);pen.translate(w/2+(off?.x||0),h/2+(off?.y||0))
    pen.lineWidth=c.strokeW*c.zoom;pen.lineCap='round';pen.lineJoin='round'
    for(let d=0;d<levels.length;d++){
      const p=clamp((g*sum-levelStart(d+1,c))/levelWeight(d+1,c),0,1)
      if(!p)break
      const length=L*.6**d*p
      const u=(d+p)/c.maxDepth,weight=v.motion===6?v.flow(u,u).size:1
      pen.lineWidth=c.strokeW*c.zoom*weight
      const color=c.colorModeIndex===1?'rgb(170,190,255)':c.colorModeIndex===2?'hsl('+mod(f*c.hueRate*100+length*.4/c.zoom,360)+' 80% 55%)':'#fff'
      pen.strokeStyle=color
      // Keep fine twigs thin when several thousand leaf symbols coincide.
      const nodes=levels[d],stride=Math.max(1,Math.ceil(nodes.length/1200))
      const symbols=v.custom&&length>1.35
      for(let pass=0;pass<=(symbols?1:0);pass++){
        pen.globalAlpha=pass?.92:(symbols?.34:.86)
        pen.beginPath()
        let count=0
        for(let i=0;i<nodes.length;i+=pass?stride:1){
          const [x,y,z,dx,dy,dz]=nodes[i],A=project(x,y,z,d/c.maxDepth),B=project(x+p*dx,y+p*dy,z+p*dz,u)
          if(!pass){pen.moveTo(...A);pen.lineTo(...B)}
          else{
            const angle=Math.atan2(B[1]-A[1],B[0]-A[0])
            const r=clamp(length*.23,1.2,9)*weight
            const back=[3,4,8,9,11,13,14].includes(v.glyph)?2*r:0
            v.mark(B[0]-back*cos(angle),B[1]-back*sin(angle),r,angle)
          }
          if(++count===128){pen.stroke();pen.beginPath();count=0}
        }
        if(count)pen.stroke()
      }
      if(p<1)break
    }
    pen.restore()
  }

  function renderRgb(t,w,h,c,f,thumb){if(t.setkaView)t.setkaView.managed=true;t.save();t.fillStyle="#000";t.fillRect(0,0,w,h);const audioOffset=!thumb?window.SetkaAudioReactiveV1?.offsets?.("rgb-glitch-rings",w,h):null;t.translate(w/2+(audioOffset?.x||0),h/2+(audioOffset?.y||0));const tt=f*c.waveSpeed;if(thumb){const maxD=c.numRings*c.baseSpacing+Math.abs(c.waveAmplitude),ext=maxD/2+c.glitchOffset+4,s=Math.min(1,(Math.min(w,h)/2-5)/Math.max(1,ext));t.scale(s,s)}const a=c.ringAlpha/255;for(let i=1;i<=c.numRings;i++){const phase=c.invertDirection?-i:i,off=Math.sin(tt+phase*.3)*c.waveAmplitude,d=i*c.baseSpacing+off;if(c.glitchEnabled&&c.colorModeIndex!==0){t.lineWidth=c.strokeW;t.strokeStyle=`rgba(255,0,0,${a})`;circle(t,-c.glitchOffset,d,i/c.numRings);t.strokeStyle=`rgba(0,255,0,${a})`;circle(t,0,d,i/c.numRings);t.strokeStyle=`rgba(0,100,255,${a})`;circle(t,c.glitchOffset,d,i/c.numRings)}if(c.colorModeIndex===0){t.lineWidth=c.strokeW;t.strokeStyle=`rgba(255,255,255,${a})`;circle(t,0,d,i/c.numRings)}else if(c.colorModeIndex===1){t.lineWidth=.6;t.strokeStyle=`rgba(255,100,180,${a})`;circle(t,0,d,i/c.numRings)}else if(c.colorModeIndex===2){t.lineWidth=.6;t.strokeStyle=`hsla(${mod(tt*100+i*5,360)},100%,50%,${a})`;circle(t,0,d,i/c.numRings)}}t.restore()}

  function dnaPoint(t,x,y,size,color){t.fillStyle=color;t.beginPath();t.arc(x,y,Math.max(.5,size/2),0,Math.PI*2);t.fill()}
  function drawDnaSpiral(t,xOffset,angleShift,c,phase,pointLimit=c.numPoints){
    t.save();if(!t.setkaView?.space)t.translate(xOffset,0);
    const alpha=clamp(c.glowStrength/255,0,1);
    const start=Math.max(0,Math.floor((c.numPoints-pointLimit)/2));
    const end=Math.min(c.numPoints,start+pointLimit);
    for(let i=start;i<end;i++){
      const angle=i*c.angleStep+phase;
      const y=(i-c.numPoints/2)*c.spacing;
      const x1=Math.cos(angle+angleShift)*c.amplitude;
      const x2=Math.cos(angle+Math.PI+angleShift)*c.amplitude;
      const r1=clamp(100+80*Math.sin(i*.1+phase),0,255);
      const g2=clamp(100+100*Math.sin(i*.15+phase),0,255);
      // Zero = black/white, one = the ORIGINAL cyan/magenta pair. The
      // other seven modes are actual palettes, never forced back to zero.
      const mode=c.colorModeIndex;
      let left,right;
      if(mode===0){left=right=`rgba(255,255,255,${alpha})`;}
      else if(mode===1){left=`rgba(${r1},200,255,${alpha})`;right=`rgba(255,${g2},255,${alpha})`;}
      else{
        const hues=[0,0,176,277,322,124,225,38,mod(i*3+phase*48,360)];
        const h=hues[mode]??176,drift=mode===8?i*2.3+phase*65:Math.sin(i*.06+phase)*8;
        left=`hsla(${mod(h+drift,360)},86%,72%,${alpha})`;
        right=`hsla(${mod(h+55+drift,360)},85%,74%,${alpha})`;
      }
      if(!t.setkaView){
        dnaPoint(t,x1,y,c.pointSize,left);dnaPoint(t,x2,y,c.pointSize,right)
      }else{
        const v=t.setkaView,pen=v.ctx
        // Both eyes share the same helix, motion phase and sample index.
        for(let j=0;j<2;j++){
          const [x,Y,z,weight]=v.helix[2*i+j]
          // Rotate the complete helices in world space, not their projected
          // silhouette. The stereo offset is part of the object.
          const ca=Math.cos(angleShift),sa=Math.sin(angleShift);
          const [px,py,depth]=v.space?v.projectXYZ(xOffset+x*ca-z*sa,Y,z*ca+x*sa):[x*ca-z*sa,Y,z];
          const k=weight*(v.space?1+.19*clamp(depth/c.amplitude,-1,1):1)
          if(v.custom){
            const r=Math.max(3.4,c.pointSize*1.38)*k
            pen.strokeStyle=j?right:left;pen.lineWidth=Math.max(1.05,c.pointSize*.41)
            pen.beginPath();v.mark(px,py,r,angle+j*Math.PI);pen.stroke()
          }else dnaPoint(pen,px,py,c.pointSize*k,j?right:left)
        }
      }
    }
    t.restore();
  }
  function renderDna(t,w,h,c,f,thumb){
    t.save();
    if(thumb||f<2||t.setkaView){t.fillStyle="#000";t.fillRect(0,0,w,h)}else{t.fillStyle=window.SetkaAudioReactiveV1?.isActive?.()?"rgba(0,0,0,0.36)":"rgba(0,0,0,0.1176470588)";t.fillRect(0,0,w,h)}
    const audioOffset=!thumb?window.SetkaAudioReactiveV1?.offsets?.("stereo-dna",w,h):null;
    t.translate(w/2+(audioOffset?.x||0),h/2+(audioOffset?.y||0));
    // The catalogue is a small window into the same helix, not a miniature
    // of thousands of pixels of length. Frame its central intact turns.
    const depthPreview=thumb&&t.setkaView?.space;
    const visibleRows=Math.max(24,Math.ceil(3*(c.eyeSeparation/2+c.amplitude)/c.spacing));
    const previewPoints=thumb?Math.min(depthPreview?visibleRows:72,c.numPoints):c.numPoints;
    let scale=c.zoom;
    if(thumb){const vertical=(previewPoints/2)*c.spacing,horizontal=c.eyeSeparation/2+c.amplitude+8,ext=Math.max(vertical,horizontal);scale=Math.min(.96,(Math.min(w,h)/2-5)/Math.max(1,t.setkaView?.space?Math.hypot(vertical,horizontal,c.amplitude):ext))*c.zoom}
    const v=t.setkaView
    if(v){
      v.native=v.managed=true
      const yaw=v.space?v.yaw:0,pitch=v.space?v.pitch:0
      const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch)
      v.helix=[]
      for(let i=0;i<c.numPoints;i++)for(let j=0;j<2;j++){
        const u=i-c.numPoints/2,tau=f/60,ph=i*c.angleStep+f*c.timeSpeed+j*Math.PI
        let a=ph,r=c.amplitude,y=u*c.spacing,x0=0
        // Common phase for the two eyes. Turn around the helix axis.
        const e=v.flow(i/c.numPoints,Math.abs(u)*2/c.numPoints)
        a+=e.angle;r*=e.k
        if(v.motion===0)x0=.17*r*Math.sin(2*tau-u*.25)
        if(v.motion===7)x0=.13*r*Math.sin(y*6/r+e.clock)
        y+=e.dy*c.amplitude
        const x=x0+r*Math.cos(a),z=r*Math.sin(a),Z=z*cy-x*sy
        v.helix.push(v.space?[x,y,z,e.size]:[x*cy+z*sy,y*cp-Z*sp,Z,e.size])
      }
    }
    t.scale(scale,scale);
    // A normal-size DNA dot becomes subpixel at 180px; never let thumbnails disappear.
    const previewConfig=thumb?{...c,pointSize:Math.max(c.pointSize,(depthPreview?1.65:3.4)/Math.max(.01,scale))}:c;
    const phase=f*c.timeSpeed;
    drawDnaSpiral(t,-c.eyeSeparation/2,-c.stereoAngle,previewConfig,phase,previewPoints);
    drawDnaSpiral(t,c.eyeSeparation/2,c.stereoAngle,previewConfig,phase,previewPoints);
    t.restore();
  }

  // 90° clockwise portrait adaptation of the original p5 sketch.
  // Both gameplay and mini previews use the same native Canvas2D algorithm.
  function gridRgba(h,s,v,a){
    const sector=mod(h,360)/60, chroma=v*s, x=chroma*(1-Math.abs(sector%2-1)),m=v-chroma;
    let r=0,g=0,b=0;
    if(sector<1){r=chroma;g=x}else if(sector<2){r=x;g=chroma}
    else if(sector<3){g=chroma;b=x}else if(sector<4){g=x;b=chroma}
    else if(sector<5){r=x;b=chroma}else{r=chroma;b=x}
    return "rgba("+Math.round((r+m)*255)+","+Math.round((g+m)*255)+","+Math.round((b+m)*255)+","+a+")";
  }
  const GRID_PALETTES=[
    [0,0,0],      // 0: canonical first mode is strictly white on black
    [178,.80,.1], // turquoise
    [275,.54,.12],
    [323,.64,.12],
    [125,.72,.11],
    [222,.80,.14],
    [35,.75,.1],
    [0,.40,1],    // original moving HSB gradient from the supplied sketch
    [70,.92,1.55]
  ];
  function renderGrid(t,w,h,c,f,thumb){
    t.save();t.fillStyle="#000";t.fillRect(0,0,w,h);
    // Orient ONLY the geometry. All UI, gesture zones and saved snapshots
    // remain portrait; this is exactly a clockwise phone rotation.
    t.translate(w,0);t.rotate(Math.PI/2);
    // The square mother thumbnail defines this pattern's original geometry:
    // after the clockwise rotation, cells are c.cols/c.rows times wider than tall.
    // Using h/c.cols on a portrait phone stretched the short preview rectangles
    // toward squares. Keep ONE uniform reference scale for both views and
    // extend the repeated grid offscreen to cover the taller/wider viewport.
    const vw=h,vh=w,reference=Math.min(vw,vh);
    const sx=reference/c.cols,sy=reference/c.rows;
    const visibleCols=Math.ceil(vw/sx),visibleRows=Math.ceil(vh/sy);
    const time=f*c.speed*2.25;
    const palette=GRID_PALETTES[c.colorModeIndex]||GRID_PALETTES[0];
    const white=c.colorModeIndex===0;
    const saturation=palette[1],hueBase=palette[0],spread=palette[2];
    const a=clamp(c.alpha*180/255,0,1);
    const offset=!thumb?window.SetkaAudioReactiveV1?.offsets?.(GRID_ID,w,h):null;
    if(offset)t.translate(offset.y,-offset.x);
    t.lineJoin="miter";t.lineWidth=c.lineWidth;
    if(white)t.strokeStyle="rgba(255,255,255,"+a+")";
    for(let i=0;i<visibleCols;i++){
      const cx=(i+.5)*sx;
      for(let j=0;j<visibleRows;j++){
        const cy=(j+.5)*sy;
        const breath=1+c.amp*Math.sin(time+i*c.phaseX+j*c.phaseY);
        const rw=sx*c.scale*breath,rh=sy*c.scale*breath;
        if(!white){
          const hue=(time*c.hueSpeed+i*8+j*4)*spread+hueBase;
          t.strokeStyle=gridRgba(hue,saturation,.90,a);
        }
        t.strokeRect(cx-rw/2,cy-rh/2,rw,rh);
      }
    }
    t.restore();
  }


for(const [id,render] of [[TENTACLE_ID,renderTentacle],[DANDELION_ID,renderDandelion],[FISH_ID,renderFish],[BREATH_ID,renderBreath],[GROWTH_ID,renderGrowth],[RGB_ID,renderRgb],[DNA_ID,renderDna],[GRID_ID,renderGrid]])registry.bindRenderer(id,render);
})();
