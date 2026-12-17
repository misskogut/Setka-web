(()=>{
'use strict'
const dock=document.querySelector('#gameScreen .bottom-controls')
if(!dock)return
const style=document.createElement('style')
style.textContent=`
#gameScreen .bottom-controls{--u:min(1vw,calc((100dvh - 32px - env(safe-area-inset-bottom,0px)) / 88),4.8px);height:calc(16 * var(--u));font-size:var(--u)}
#gameScreen .bottom-controls>.round-control[id]{
 position:absolute!important;inset:50% auto auto 50%!important;
 translate:calc(-50% + var(--offset) * var(--u)) calc(-50% - var(--rise) * var(--u));
 width:calc(var(--diam) * var(--u))!important;height:calc(var(--diam) * var(--u))!important;
 min-width:0!important;min-height:0!important;--diam:11;--rise:4.1}
#gameScreen .bottom-controls>#colorButton[id]{--offset:-39;--diam:13;--rise:10}
#gameScreen .bottom-controls>#st34Note[id]{--offset:39;--diam:13;--rise:10}
#st34Eye{--offset:-25}
#instructionsButton{--offset:25}
#gameScreen #instructionsButton .key-icon{width:55%;height:55%}
#gameScreen .bottom-controls>#st34EndSession[id]{--offset:39;--rise:25}
#gameScreen.st34-hidden-ui #setkaFan{display:none}
#gameScreen #instructionsModal.open{z-index:12}
#gameScreen #setkaFan{position:absolute;left:50%;top:50%;width:0;height:0;z-index:4}
`
document.head.append(style)
const host=document.createElement('div')
host.id='setkaFan'
dock.append(host)
const root=host.attachShadow({mode:'open'}),$=id=>root.getElementById(id)
root.innerHTML=`<style>
button{display:grid;place-items:center;box-sizing:border-box;pointer-events:auto;cursor:pointer;touch-action:manipulation;border:1px solid #aaa;border-radius:50%;padding:0;background:black;-webkit-tap-highlight-color:transparent}
button:focus-visible{outline:2px solid white;outline-offset:3px}
svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:1.55;stroke-linejoin:round;stroke-linecap:round}
#smile button{position:absolute;left:0;top:0;width:var(--dia,11em);height:var(--dia,11em);font-size:inherit;transform:translate(-50%,-50%) translate(var(--x,0em),var(--y,0em));color:#fff}
#smile svg{width:50%;height:50%}
#smile #hub{--dia:16em;box-shadow:inset 0 0 0 2px black,inset 0 0 0 3px #aaa;z-index:3}
#hub svg{width:62%;height:62%;stroke-width:1}
#smile #hub[aria-expanded=true]{box-shadow:0 0 10px #fff6,inset 0 0 0 2px black,inset 0 0 0 3px white}
#smile .branch,#smile .leaf{--x:0em;--y:0em;--s:.12;opacity:0;pointer-events:none;transform:translate(-50%,-50%) translate(var(--x),var(--y)) scale(var(--s));transition:transform .29s cubic-bezier(.22,.83,.24,1.12),opacity .2s,background .14s}
#smile .branch{--dia:12em;z-index:2}
#smile #glyph svg{width:78%;height:78%}
#smile .branch.visible,#smile .leaf.visible{--s:1;opacity:1;pointer-events:auto}
#smile .branch.chosen{box-shadow:0 0 9px #fff6; border-color:white}
#smile [aria-pressed=true]{color:#000;background:white;border-color:white}
#smile .leaf{--dia:10.45em;--y:-17em}
#smile .leaf.visible{transition-delay:var(--lag)}
#smile button:active{filter:brightness(1.7);border-color:white}
#smile .leaf:active{--s:.87}
#smile .leaf svg{width:56%;height:56%;overflow:hidden}
.breath,.spin,.swing{transform-origin:12px 12px}
.breath{animation:breathe 2.5s ease-in-out infinite alternate}
@keyframes breathe{from{transform:scale(.46)}to{transform:scale(1)}}
.spin{animation:orbit 2.5s linear infinite}
@keyframes orbit{to{transform:rotate(360deg)}}
.wave{animation:travel 1.4s linear infinite}
@keyframes travel{to{transform:translateX(-12px)}}
.pulse{stroke-dasharray:11 36;animation:run 1.6s linear infinite}
@keyframes run{to{stroke-dashoffset:-47}}
.meet{animation:meet 1s ease-in-out infinite alternate}
.meet.reverse{animation-name:other}
@keyframes meet{to{transform:translateX(4px)}}
@keyframes other{to{transform:translateX(-4px)}}
.drop{animation:drop 1.6s ease-in-out infinite alternate}
@keyframes drop{from{transform:translateY(-3px)}to{transform:translateY(7px)}}
.tide{animation:tide 1.4s ease infinite alternate}
@keyframes tide{from{transform:translateX(-3px)}to{transform:translateX(3px)}}
.swing{transform-origin:12px 4px;animation:swing 1s ease-in-out infinite alternate}
@keyframes swing{from{transform:rotate(-30deg)}to{transform:rotate(30deg)}}
@media(prefers-reduced-motion:reduce){#smile button,#smile button.visible{transition:none!important}#smile svg *,#smile .cube{animation:none}}

#smile .leaf svg{width:56%;height:56%;overflow:hidden}
#smile .branch:not(.visible) *,#smile .leaf:not(.visible) *{animation-play-state:paused}

#smile #motion svg{width:62%;height:62%}
#smile .badge{--dia:6.4em;z-index:5;background:#fff;color:#000;border:1px solid #000;box-shadow:0 0 0 1px #fff9}
#smile .badge[hidden]{display:none}
#smile .badge svg{width:72%;height:72%;overflow:hidden}
#smile .badge::before{content:"";position:absolute;inset:-2em -3em -0.7em -1.8em;border-radius:50%}
#smile .badge .clear{display:grid;place-items:center;position:absolute;top:-1.25em;right:-2.3em;width:3.65em;height:3.65em;border:1px solid #ddd;border-radius:50%;background:#060606;color:white}
#smile .badge .clear svg{stroke-width:3;width:76%;height:76%}
#smile .leaf{box-shadow:0 0 0 .45em #000,0 0 3em 1em #000c}
#smile .leaf[aria-pressed=true]{box-shadow:0 0 0 1px #000,0 0 0 2px #fffc,0 0 3em #fff8}
#smile .leaf.visible{transition-delay:var(--lag),var(--lag),0ms}
.meter{transform-origin:12px 12px;animation:meter .76s ease-in-out infinite alternate}
@keyframes meter{from{transform:scaleY(.22)}to{transform:scaleY(1)}}
.echo{transform-origin:12px 12px;animation:echo 2s ease-out infinite}
@keyframes echo{0%{transform:scale(.22);opacity:1}85%,100%{transform:scale(1);opacity:0}}

#smile .branch.active{border-color:white;box-shadow:0 0 6px #fff5}
#depth{perspective:32em}
.cube{width:41%;height:41%;transform-style:preserve-3d;animation:cube 6s linear infinite}
.cube i{position:absolute;inset:0;border:1px solid currentColor;backface-visibility:hidden}
@keyframes cube{from{transform:rotateX(-24deg) rotateY(25deg)}to{transform:rotateX(-24deg) rotateY(385deg)}}
</style><div id="smile"><button id="hub" aria-label="Настроить сквиш"></button><button id="glyph" class="branch"></button><button id="motion" class="branch"></button><button id="depth" class="branch"></button></div>`
const {sin,cos,PI,abs}=Math,T=2*PI
const state={glyph:-1,motion:-1,space:false,yaw:.4,pitch:.31}
const glyphs=['Точки','Окружности','Треугольники','Линии','Кисточки','Квадраты','Ромбы','Дуги','Лепестки','Пружины','Звёзды','Перья','Кольца с ядром','Ломаные','Пунктир','Сплетение']
const flows=['Волна','Дыхание','Встречный ход','Каскад','Закручивание','Прилив','Бегущий импульс','Колебания','Эхо']

const svg=html=>'<svg aria-hidden="true" viewBox="0 0 24 24">'+html+'</svg>'
const pathIcon=d=>svg('<path d="'+d+'"/>')
const dots=(pts,r=1.55)=>pts.map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="currentColor" stroke="none"/>').join('')
const ring='<circle cx="12" cy="12" r="8"/>'
const shapes=[
 svg(dots([[7,7],[17,7],[7,17],[17,17],[12,12]],1.85)),svg(ring),
 pathIcon('M12 3 22 20H2Z'),pathIcon('M4 20 20 4'),
 pathIcon('M12 22V10M12 13 3 8M12 13 6 4M12 13 12 2M12 13 18 4M12 13 21 8'),
 pathIcon('M4 4H20V20H4Z'),pathIcon('M12 2 19 12 12 22 5 12Z'),
 pathIcon('M4 18A9 9 0 0 1 20 10'),pathIcon('M4 20Q2 4 20 4Q20 21 4 20Z'),
 pathIcon('M2 12Q4 1 6 12T10 12 14 12 18 12 22 12'),
 pathIcon('M12 2 15 9 22 10 17 15 18 22 12 18 6 22 7 15 2 10 9 9Z'),
 pathIcon('M3 21 20 4M8 16V9M12 12V5M16 8V3M8 16H15M12 12H19M16 8H21'),
 svg(ring+dots([[12,12]],3)),pathIcon('M2 15 7 6 12 18 17 6 22 15'),
 svg(dots([[4,20],[8,16],[12,12],[16,8],[20,4]],1.35)),
 pathIcon('M3 6C14 6 10 18 21 18M3 18C14 18 10 6 21 6M6 3C6 14 18 10 18 21M18 3C18 14 6 10 6 21')]
const moveIcons=[
 '<path class="tide" d="M3 12 Q7 1 12 12T21 12"/>',
 '<circle class="breath" cx="12" cy="12" r="9"/><circle class="breath" cx="12" cy="12" r="4"/>',
 '<path class="meet" d="M2 5 7 12 2 19"/><path class="meet reverse" d="M22 5 17 12 22 19"/>',
 [5,12,19].map((x,i)=>'<path class="drop" style="animation-delay:-'+(i*.31)+'s" d="M'+x+' 6v7"/>').join(''),
 '<path class="spin" d="M12 12q1-4 4 0c2 8-12 8-11-1C6 0 21 2 21 13q0 6-6 9"/>',
 [6,12,18].map((y,i)=>'<path class="tide" style="animation-delay:-'+(i*.33)+'s" d="M4 '+y+'q4-4 8 0t8 0"/>').join(''),
 '<path opacity=".32" d="M1 13H7L10 5 14 20 17 13H23"/><path class="pulse" d="M1 13H7L10 5 14 20 17 13H23"/>',
 '<g class="swing"><path d="M12 4V17"/><circle cx="12" cy="18" r="3" fill="currentColor"/></g><path d="M8 3H16"/>'
 ,'<circle cx="12" cy="12" r="1.5" fill="currentColor"/><circle cx="12" cy="12" r="6" opacity=".52"/><circle cx="12" cy="12" r="10" opacity=".5"/><circle class="echo" cx="12" cy="12" r="10"/><circle class="echo" style="animation-delay:-.67s" cx="12" cy="12" r="10"/>'
].map(svg)
let opened='',leaves=[]
const branches=['glyph','motion','depth']
$('hub').innerHTML=pathIcon('M12 1Q12 12 1 12Q12 12 12 23Q12 12 23 12Q12 12 12 1Z')
$('glyph').innerHTML='<svg viewBox="-24 -24 48 48" aria-hidden="true" style="stroke-width:1.45">'+[3,4,5,6].map((n,i)=>{
 let points=Array.from({length:n},(_,j)=>{let t=j*T/n-PI/2+[0,PI/4,.14,.52][i],r=[6.6,11.6,16.4,22][i];return [r*cos(t),r*sin(t)].join(',')})
 return '<polygon points="'+points.join(' ')+'"/>'
}).join('')+'</svg>'
function place(el,x,y,show){
 el.style.setProperty('--x',x+'em');el.style.setProperty('--y',y+'em')
 el.classList.toggle('visible',show);el.inert=!show;el.tabIndex=show?0:-1
 el.setAttribute('aria-hidden',String(!show))
}
function menu(level=''){

 const prev=opened
 opened=level
 for(let el of leaves){
 el.style.setProperty('--lag','0ms')
 el.style.transitionDelay='0ms'
 place(el,0,level?-17:0,false)
 setTimeout(()=>el.remove(),350)}
 leaves=[]
 $('hub').setAttribute('aria-expanded',String(!!level))
 branches.forEach((id,i)=>{
 let only=id===level,el=$(id)
 el.classList.toggle('chosen',only)
 el.style.transitionDelay=level&&!prev?(i*30)+'ms':'0ms'
 place(el,level?(i-1)*16:0,level?(i===1?-20:-15.8):0,!!level)
 if(id!=='depth')el.setAttribute('aria-expanded',String(only))
 })
 sync()
 if(!level||level==='main')return
 let isShape=level==='glyph',values=isShape?glyphs:flows,icons=isShape?shapes:moveIcons
 let arcs=isShape?[[4,21,58],[5,34,57],[7,47,60]]:[[4,21,58],[5,34,57]]
 let index=0
 for(let [count,radius,spread] of arcs)for(let j=0;j<count;j++){
 let i=index++,ang=(j*2/(count-1)-1)*spread*PI/180
 let b=document.createElement('button')
 b.className='leaf';b.innerHTML=icons[i];b.title=b.ariaLabel=values[i];b.dataset.index=i

 b.refresh=()=>b.setAttribute('aria-pressed',String(state[level]===i))
 b.refresh()
 b.style.setProperty('--lag',((prev==='main'?140:40)+(radius-18)*2+abs(ang)*28)+'ms')
 b.onclick=()=>{
  if(opened!==level||b.inert)return
  state[level]=i
  sync()
 }
 $('smile').append(b);leaves.push(b)
 place(b,0,-17,false)
 b.getBoundingClientRect()
 place(b,radius*sin(ang),-27-radius*cos(ang),true)
 }

}
$('motion').innerHTML=svg([6,13,18,13,6].map((h,i)=>{
 const x=4+i*4
 return '<path stroke-width="2.3" class="meter" style="animation-delay:-'+[.32,.78,.03,.51,1.15][i]+'s" d="M'+x+' '+(12-h/2)+'v'+h+'"/>'
}).join(''))
for(const id of ['glyph','motion']){
 const badge=document.createElement('button')
 badge.id=id+'Clear';badge.className='badge';badge.hidden=true
 badge.style.setProperty('--x',id==='glyph'?'-16em':'0em')
 badge.style.setProperty('--y',id==='glyph'?'-26em':'-30.2em')
 badge.onclick=()=>{
  state[id]=-1
  sync()
  $(id).focus({preventScroll:true})
 }
 $('smile').append(badge)
}
$('depth').innerHTML='<span class="cube">'+['Y0','Y90','Y180','Y270','X90','X-90'].map(a=>'<i style="transform:rotate'+a[0]+'('+a.slice(1)+'deg) translateZ(2.35em)"></i>').join('')+'</span>'
function sync(){
 for(const id of ['glyph','motion']){
  const i=state[id],shape=id==='glyph',btn=$(id)
  const badge=$(id+'Clear')
  badge.hidden=!opened||i<0
  if(i>=0&&badge.dataset.index!==String(i)){
   badge.dataset.index=i
   badge.innerHTML=(shape?shapes:moveIcons)[i]+'<span class="clear">'+pathIcon('M5 5L19 19M19 5L5 19')+'</span>'
   badge.title=badge.ariaLabel=(shape?'Сбросить фигуру «':'Сбросить движение «')+(shape?glyphs:flows)[i]+'»'
  }
  btn.classList.toggle('active',i>=0)
  btn.title=btn.ariaLabel=(shape?'Фигуры':'Стиль движения')+(i<0?'':' · '+(shape?glyphs:flows)[i])
 }
 for(const b of leaves)b.refresh()
 $('depth').setAttribute('aria-pressed',String(state.space))
 $('depth').title=$('depth').ariaLabel=state.space?'Вернуть 2D':'Включить 3D'
}
$('hub').onclick=()=>menu(opened?'':'main')
for(const id of ['glyph','motion'])$(id).onclick=()=>menu(opened===id?'main':id)
$('depth').onclick=()=>{
 if(!opened)return
 state.space=!state.space;startFrame=null
 sync()
}
document.addEventListener('pointerdown',e=>{if(opened&&!e.composedPath().includes(host)&&!e.target.closest('#patternCanvas,#prevButton,#nextButton'))menu()},true)
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&opened)menu()})
window.addEventListener('setka:view',e=>{if(opened&&e.detail?.view!=='game')menu()})
sync();menu()

// A frame-local Canvas adapter. Native coordinates and transient view controls
// never enter a pattern's persistent recipe or the library preview pipeline.
// Keep the camera steady during a drag without stopping the travelling wave.
const touches=new Set()
let rise=0,expansion=0,holdFrame=null,pausedFrames=0,startFrame=null,lastFrame=0
document.getElementById('patternCanvas').addEventListener('pointerdown',e=>touches.add(e.pointerId))
for(const type of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(type,e=>touches.delete(e.pointerId),true)
window.addEventListener('blur',()=>touches.clear())
// Two travelling crests on the same radius, separated by 380 ms.
function echo(time,radius){
 const a=time*2.6-radius*5.8
 return ((1+cos(a))*.5)**18+.47*((1+cos(a-.988))*.5)**18
}
function frameContext(ctx,w,h,f){
 const {glyph,motion,space,yaw,pitch}=state
 const custom=glyph>=0, view={space,yaw,pitch,custom,native:false}
 if(f<lastFrame||!space||startFrame===null){
  startFrame=space?f:null;pausedFrames=0;holdFrame=null
 }
 const amount=1-Math.exp(-Math.max(0,f-lastFrame)*.2)
 rise+=((opened==='glyph'?74:opened==='motion'?62:opened?31:0)-rise)*amount
 expansion+=((opened?1:0)-expansion)*amount
 lastFrame=f
 if(touches.size)holdFrame??=f
 else if(holdFrame!==null){pausedFrames+=f-holdFrame;holdFrame=null}
 Object.assign(view,{ctx,echo,glyph,motion,rise,expansion,spinTime:((holdFrame??f)-pausedFrames)/60,startTime:startFrame/60})
 const t=f/60,rad=Math.min(w,h)/2,sy=sin(yaw),cy=cos(yaw),sx=sin(pitch),cx=cos(pitch)
 const base=ctx.getTransform(),inverse=base.inverse()
 let local,back,last,marks=0
 function refresh(){
  local=inverse.multiply(ctx.getTransform())
  back=local.inverse()
 }
 refresh()
 function point(x,y){
  if((!space||view.native)&&motion<0)return [x,y]
  let X=local.a*x+local.c*y+local.e-w/2,Y=local.b*x+local.d*y+local.f-h/2
  const r=Math.sqrt(X*X+Y*Y)/rad
  if(motion>=0){
   const wave=sin(t*2-r*8)
   let a=0,k=1
   switch(motion){
    case 0:Y+=rad*.08*sin(t*2+X*5/rad);break
    case 1:k=.83+.17*cos(t*1.8+r*3);break
    case 2:a=.52*sin(t+Y*3/rad)*cos(X*4/rad);break
    case 3:Y+=rad*.15*sin(t*2-X*3/rad-Y*3/rad);break
    case 4:a=.96*sin(t*.8+r*4);break
    case 5:k=.83+.17*wave;a=.32*wave;break
    case 6:k=.91+.22*((wave+1)*.5)**4;break
    case 7:X+=rad*.13*sin(Y*6/rad+t);a=.24*cos(t*2);break
    case 8:{const e=echo(t,r);k=1+.17*e;a=.10*e;break}
   }
   const c=k*cos(a),s=k*sin(a),xx=X*c-Y*s;Y=X*s+Y*c;X=xx
  }
  if(space&&!view.native){
   // A continuous corrugated surface for planar renderers, evaluated at
   // each vertex, including transformed branches and individual particles.
   const z=rad*(.34*sin(r*5+t*.43)+.24*cos(X*4/rad)*sin(Y*4/rad))
   const Z=z*cy-X*sy,scale=.9/Math.max(.6,1-.18*(Y*sx+Z*cx)/rad)
   X=(X*cy+z*sy)*scale;Y=(Y*cx-Z*sx)*scale
  }
  X+=w/2;Y+=h/2
  return [back.a*X+back.c*Y+back.e,back.b*X+back.d*Y+back.f]
 }
 function mark(x,y,r,a=0,len=r*2){
  const n=marks++,k=glyph===15?n%4:glyph
  if(n>=3600&&n%4)return
  r=Math.max(.85,r)
  const dx=len*cos(a),dy=len*sin(a),X=x+dx,Y=y+dy
  function dot(x,y,d){ctx.moveTo(x+d,y);ctx.arc(x,y,d,0,T)}
  function line(x,y,X,Y){ctx.moveTo(x,y);ctx.lineTo(X,Y)}
  function poly(count,outer,inner=outer){
   for(let i=0;i<count;i++){const v=a+T*i/count,R=i%2?inner:outer
    if(i)ctx.lineTo(x+R*cos(v),y+R*sin(v));else ctx.moveTo(x+R*cos(v),y+R*sin(v))}
   ctx.closePath()
  }
  switch(k){
   case 0:dot(x,y,Math.max(.4,Math.min(3,.29*r)));break
   case 1:dot(x,y,r);break
   case 2:poly(3,1.15*r);break
   case 3:line(x,y,X,Y);break
   case 4:line(x,y,X,Y);for(let j=-2;j<=2;j++)line(x,y,x-r*cos(a+j*.47),y-r*sin(a+j*.47));break
   case 5:poly(4,r*1.17);break
   case 6:poly(4,r*1.42,r*.47);break
   case 7:ctx.moveTo(x+r*cos(a+t),y+r*sin(a+t));ctx.arc(x,y,r,a+t,a+t+PI*1.38);break
   case 8:ctx.moveTo(x,y);ctx.quadraticCurveTo(x+dx*.5-dy*.3,y+dy*.5+dx*.3,X,Y);ctx.quadraticCurveTo(x+dx*.5+dy*.3,y+dy*.5-dx*.3,x,y);break
   case 9:case 13:{
    const N=k===9?14:4;ctx.moveTo(x,y)
    for(let i=1;i<=N;i++){const u=i/N,v=k===9?.09*sin(u*PI*6):i%2?.14:-.04;ctx.lineTo(x+dx*u-dy*v,y+dy*u+dx*v)}break}
   case 10:poly(10,1.24*r,.46*r);break
   case 11:line(x,y,X,Y);for(let j=1;j<5;j++)for(let s of [-1,1]){const u=j/6;line(x+dx*u,y+dy*u,x+dx*(u+.19)-dy*.13*s,y+dy*(u+.19)+dx*.13*s)}break
   case 12:dot(x,y,r);dot(x,y,r*.28);break
   case 14:for(let i=0;i<6;i++)dot(x+dx*i/6,y+dy*i/6,.65)
  }
 }
 function segment(p){
  if(!custom||!last)ctx.lineTo(...p)
  else{
   const dx=p[0]-last[0],dy=p[1]-last[1],d=Math.sqrt(dx*dx+dy*dy)
   mark(...last,Math.min(24,Math.max(1.6,d*.3)),Math.atan2(dy,dx),Math.max(d,3))
  }
  last=p
 }
 function particle(x,y,a,b){
  const p=point(x+a/2,y+b/2)
  if(!custom)return ctx.fillRect(p[0]-a/2,p[1]-b/2,a,b)
  const before=ctx.strokeStyle
  ctx.strokeStyle=ctx.fillStyle;ctx.beginPath();mark(...p,Math.max(1.9,Math.min(28,(abs(a)+abs(b))/4)),t);ctx.stroke();ctx.strokeStyle=before
 }
 const hooks={
  setkaView:view,
  beginPath(){last=null;ctx.beginPath()},
  moveTo(x,y){last=point(x,y);ctx.moveTo(...last)},
  lineTo(x,y){segment(point(x,y))},
  closePath(){if(!custom)ctx.closePath()},
  arc(x,y,r,...args){
   const p=point(x,y)
   // Concentric families have no moving centre. Transform their circumference.
   if(r>9&&(motion>=0||space&&!view.native)){
    if(custom){
     const edge=point(x+r,y)
     const radius=Math.hypot(edge[0]-p[0],edge[1]-p[1])
     mark(...p,radius,Math.atan2(edge[1]-p[1],edge[0]-p[0])+t*.22)
    }else{
     const start=args[0],delta=args[1]-start,steps=Math.min(100,Math.max(20,Math.ceil(abs(delta)*r/8)))
     for(let i=0;i<=steps;i++){
      const a=start+delta*i/steps,v=point(x+r*cos(a),y+r*sin(a))
      if(i)ctx.lineTo(...v);else ctx.moveTo(...v)
     }
    }
   }else if(custom)mark(...p,r,args[0]||t);else ctx.arc(...p,r,...args)
  },
  strokeRect(x,y,a,b){
   if(custom){
    const p=point(x+a/2,y+b/2)
    ctx.beginPath();mark(...p,(abs(a)+abs(b))/4,t);ctx.stroke()
   }else{
    ctx.beginPath();ctx.moveTo(...point(x,y));ctx.lineTo(...point(x+a,y))
    ctx.lineTo(...point(x+a,y+b));ctx.lineTo(...point(x,y+b));ctx.closePath();ctx.stroke()
   }
  },
  fill(...args){
   if(!custom)return ctx.fill(...args)
   const color=ctx.strokeStyle
   ctx.strokeStyle=ctx.fillStyle;ctx.stroke();ctx.strokeStyle=color
  },
  ellipse(x,y,a,b,...args){const p=point(x,y);if(custom)mark(...p,(a+b)/2,args[0]);else ctx.ellipse(...p,a,b,...args)},
  quadraticCurveTo(x,y,X,Y){if(custom)segment(point(X,Y));else ctx.quadraticCurveTo(...point(x,y),...point(X,Y))},
  bezierCurveTo(x,y,a,b,X,Y){if(custom)segment(point(X,Y));else ctx.bezierCurveTo(...point(x,y),...point(a,b),...point(X,Y))},
  fillRect(x,y,a,b){if(abs(a)>=w*.97&&abs(b)>=h*.97)return ctx.fillRect(x,y,a,b);particle(x,y,a,b)},
  drawImage(img,x,y,a,b){if(custom)return particle(x,y,a,b);const p=point(x+a/2,y+b/2);ctx.drawImage(img,p[0]-a/2,p[1]-b/2,a,b)}
 }
 for(const key of ['scale','translate','rotate','restore','setTransform','resetTransform','transform']){
  hooks[key]=(...args)=>{ctx[key](...args);refresh()}
 }
 const bound=new Map()
 return new Proxy(ctx,{get(target,key){
  if(Object.hasOwn(hooks,key))return hooks[key]
  if(bound.has(key))return bound.get(key)
  const value=target[key]
  if(typeof value!=='function')return value
  const fn=value.bind(target);bound.set(key,fn);return fn
 },set(target,key,value){target[key]=value;return true}})
}
window.SetkaFanV1={
 context(ctx,w,h,f){return state.space||state.motion>=0||state.glyph>=0?frameContext(ctx,w,h,f):ctx},
 rotate(dx,dy){
  if(!state.space)return false
  const speed=PI/Math.max(1,Math.min(dock.clientWidth*.567,dock.parentElement.clientHeight*.378,495))
  state.yaw=(state.yaw-dx*speed)%T
  state.pitch=(state.pitch+dy*speed)%T
  return true
 },
 getState:()=>({...state})
}
})()
