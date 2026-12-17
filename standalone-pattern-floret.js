/* SETKA_PATTERN_DESCRIPTOR
{
  "id": "floret",
  "title": "Пушинка",
  "version": 1,
  "introducedAt": "2026-12-17T08:00:01.000Z",
  "schemaVersion": 1,
  "module": "standalone-pattern-floret.js",
  "colorModes": 9,
  "palettes": [
    [
      255,
      255,
      255
    ],
    [
      97,
      218,
      255
    ],
    [
      146,
      118,
      255
    ],
    [
      255,
      134,
      203
    ],
    [
      255,
      143,
      90
    ],
    [
      255,
      215,
      112
    ],
    [
      119,
      255,
      200
    ],
    [
      239,
      238,
      255
    ],
    [
      242,
      255,
      255
    ]
  ],
  "defaults": {
    "patternId": "floret",
    "speed": 1,
    "zoom": 1,
    "count": 380,
    "weight": 1.17,
    "frequency": 0.473,
    "colorModeIndex": 0
  },
  "controls": [
    [
      "Скорость",
      "speed",
      0,
      3,
      0.01,
      "По экрану ←→",
      1,
      "Вправо быстрее, влево медленнее."
    ],
    [
      "Масштаб",
      "zoom",
      0.2,
      3,
      0.01,
      "Пинч",
      2,
      "Разведите пальцы для увеличения."
    ],
    [
      "Плотность",
      "count",
      60,
      642,
      1,
      "По экрану ↑↓",
      1,
      "Вверх больше элементов, вниз меньше."
    ],
    [
      "Толщина",
      "weight",
      0.3,
      4,
      0.05,
      "Бегунок",
      0,
      "Толщина линий."
    ],
    [
      "Частота",
      "frequency",
      0.17,
      1.5,
      0.001,
      "Бегунок",
      0,
      "Частота колебаний центра."
    ]
  ],
  "keyFields": [
    "speed",
    "zoom",
    "count",
    "weight",
    "frequency",
    "colorModeIndex"
  ]
}
END_SETKA_PATTERN_DESCRIPTOR */
(()=>{
"use strict";
const registry=window.SetkaPatternRegistryV1,id=document.currentScript?.dataset.patternId;
if(!registry?.has(id))return;
const {sin,cos,sqrt,PI,atan2}=Math,T=2*PI;
registry.bindInteraction(id,(c,e)=>{
 if(e.type==="patch")return {...c,...e.patch};
 if(e.type!=="gesture"||e.phase!=="move")return c; // start, end and cancel carry no deltas
 if(e.fingers===2)return {...c,zoom:c.zoom*(e.pinch||1)};
 return {...c,speed:c.speed+e.dx*.005,count:c.count-Math.round(e.dy*2)};
});
function render(ctx,w,h,c,f){
 const view=ctx.setkaView,space=!!view?.space;
 if(view){view.native=true;view.localFlow=view.motion>=0}
 const phase=f*c.speed*.88/60,spin=f*c.speed*.256/60;
 const size=Math.min(w,h)*c.zoom*(space?.43:.49);
 const yaw=space?view.yaw+spin*.55:0,tilt=space?view.pitch+.18*sin(spin):0;
 const sy=sin(yaw),cy=cos(yaw),sx=sin(tilt),cx=cos(tilt);
 function project(x,y,z){
  if(!space)return [x*size,y*size,0,size];
  const X=x*cy+z*sy,Z=z*cy-x*sy,Y=y*cx-Z*sx,D=y*sx+Z*cx,k=size/(1-.26*D);
  return [X*k,Y*k,D,k];
 }
 ctx.save();ctx.fillStyle="#000";ctx.fillRect(0,0,w,h);ctx.translate(w/2,h/2);
 ctx.rotate(.112+.16*sin(phase*.35)+spin*.48);
 ctx.lineCap="round";
 const rows=[],mode=c.colorModeIndex,palette=registry.get(id).palettes[mode];
 for(let i=1;i<=c.count;i++){

  // Equal-area latitude bands and golden-angle spacing from Genesis 06.
  const y=1-2*(i-.5)/c.count,belt=sqrt(1-y*y);
  const a=i*PI*(3-sqrt(5))+.21*phase+.18*sin(phase+4*y)*(.5+c.frequency);
  const core=.24+.14*sin(i/c.frequency+phase*.84),lag=.4232*(.74+.26*sin(phase+y*6));
  const A=[.955*belt*cos(a),.955*y,.955*belt*sin(a)],B=[core*belt*cos(a-lag),core*y,core*belt*sin(a-lag)]
  const [P,Q,weight]=view?.localFlow?view.pair(...A,...B,i/c.count,phase):[A,B,1]
  rows.push([project(...P),project(...Q),i,weight])

 }
 if(space)rows.sort((a,b)=>a[0][2]-b[0][2]);
 for(const [[x,y,z,k],[X,Y],i,r] of rows){
  ctx.strokeStyle=ctx.fillStyle=mode<7?'rgb('+palette.join(',')+')':'hsl('+((mode===7?360*i/c.count:phase*55+i*.08)%360)+' 93% 72%)';
  ctx.lineWidth=c.weight*Math.max(.55,1+.38*z)*Math.sqrt(c.zoom);
  const a=atan2(Y-y,X-x);
  ctx.beginPath();

  ctx.globalAlpha=space?Math.min(.96,.96*(.54+.52*z)):.82;
  ctx.lineWidth*=r*(space?.75:1);
  ctx.moveTo(x,y);ctx.lineTo(X,Y);
  if(!view?.custom){
   for(let j=-1;j<=1;j++){const b=a+PI+.84*j;ctx.moveTo(x,y);ctx.lineTo(x+.0369*k*cos(b),y+.0369*k*sin(b))}
   ctx.stroke();ctx.beginPath();ctx.arc(x,y,ctx.lineWidth,0,T);ctx.fill();
  }else ctx.stroke();

 }
 ctx.restore();
}
registry.bindRenderer(id,render);
})();
