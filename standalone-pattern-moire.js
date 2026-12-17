/* SETKA_PATTERN_DESCRIPTOR
{
  "id": "moire",
  "title": "Муар",
  "version": 1,
  "introducedAt": "2026-12-17T08:00:00.000Z",
  "schemaVersion": 1,
  "module": "standalone-pattern-moire.js",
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
    "patternId": "moire",
    "speed": 1,
    "zoom": 1,
    "count": 380,
    "weight": 1.17,
    "waves": 6,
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
      "Волны",
      "waves",
      2,
      16,
      1,
      "Бегунок",
      0,
      "Число волн в каждом кольце."
    ]
  ],
  "keyFields": [
    "speed",
    "zoom",
    "count",
    "weight",
    "waves",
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

  const a=(i-1)*T/c.count,j=i%2?-1:1,l=a*c.waves+phase,b=sin(l);
  const r=.47+.27*sin(l*2+(342*T/997+phase*.38)*j);
  const A=[r*cos(a+j*.13),r*sin(a+j*.13),.38*b],B=[.84*cos(a+j*.31),.84*sin(a+j*.31),.5*cos(l)]
  const [P,Q,weight]=view?.localFlow?view.pair(...A,...B,(i-1)/c.count,phase):[A,B,1]
  rows.push([project(...P),project(...Q),i,(.06+.035*b)*weight])

 }
 if(space)rows.sort((a,b)=>a[0][2]-b[0][2]);
 for(const [[x,y,z,k],[X,Y],i,r] of rows){
  ctx.strokeStyle=ctx.fillStyle=mode<7?'rgb('+palette.join(',')+')':'hsl('+((mode===7?360*i/c.count:phase*55+i*.08)%360)+' 93% 72%)';
  ctx.lineWidth=c.weight*Math.max(.55,1+.38*z)*Math.sqrt(c.zoom);
  const a=atan2(Y-y,X-x);
  ctx.beginPath();

  ctx.globalAlpha=space?Math.min(.95,.78*(.78+.44*z)):.75;
  ctx.arc(x,y,r*k,a+phase,a+phase+PI*1.38);ctx.stroke();

 }
 ctx.restore();
}
registry.bindRenderer(id,render);
})();
