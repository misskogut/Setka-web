(() => {
  'use strict';
  const C=window.SetkaStandaloneV34,S=window.SetkaApp;
  const layer=document.getElementById('st34Layer'),nav=document.getElementById('st34Nav'),game=document.getElementById('gameScreen');
  const wrap=layer?.querySelector('.st-wrap');
  if(!C||!S||!layer||!nav||!game||!wrap||window.__SETKA_SHEET_LAYOUT_V1__)return;
  const tabs=[
    {key:'today',label:'Сегодня',icon:'<circle cx="12" cy="12" r="8"></circle><path d="M12 7v5l3 2"></path>',open:()=>C.showToday()},
    {key:'notes',label:'Заметки',icon:'<path d="M12 5v14M5 12h14"></path>',open:()=>C.showNotes()},
    {key:'pulse',label:'Пульс',icon:'<path d="M20 5.8a5 5 0 0 0-8 1 5 5 0 0 0-8-1C1 9.6 6 14.9 12 19c6-4.1 11-9.4 8-13.2Z"></path>',open:()=>C.showPhysio()},
    {key:'symptoms',label:'Состояния',icon:'<path d="'+C.contextIconPath("state")+'"></path>',open:()=>C.showSymptoms()},
    {key:'events',label:'События',icon:'<path d="'+C.contextIconPath("event")+'"></path>',open:()=>C.showEvents()},
    {key:'me',label:'Я',icon:'<circle cx="12" cy="8" r="4"></circle><path d="M5 21v-2a7 7 0 0 1 14 0v2"></path>',open:()=>C.showMe()}
  ];
  const pageByTitle={'Сегодня':'today','Журнал дня':'today','Заметки':'notes','Записать мысль':'notes','Пульс':'pulse','Состояния':'symptoms','Симптомы':'symptoms','Я':'me','События':'events'};
  function panelPage(screenTitle=title(),kicker=wrap.querySelector('.st-kicker')?.textContent){return pageByTitle[screenTitle]||(['ПЕРЕД СЕССИЕЙ','ОЦЕНКА ПОСЛЕ','ГОТОВО'].includes(kicker)?'today':null)}
  const visible=()=>!layer.classList.contains('hidden');
  const getScroller=()=>wrap.querySelector(':scope > .st-today-header')?wrap.querySelector(':scope > .st-today-panorama-reverse:not([hidden])')||wrap.querySelector(':scope > #stBody')||wrap:wrap;
  const title=()=>wrap.querySelector('.st-title')?.textContent?.trim()||'';
  let page=pageByTitle[title()]||'today',contentPage=page,frame=0,savedRoute=null,fromDock=false;
  const drafts=new Map(),savedComposers=new WeakSet();
  document.body.classList.add('setka-sheet-layout');
  nav.setAttribute('role','navigation');nav.setAttribute('aria-label','Основные разделы SETKA');
  nav.innerHTML=tabs.map(t=>`<button type="button" data-p="${t.key}" aria-label="${t.label}" aria-controls="st34Layer" aria-expanded="false"><span class="st-dock-icon"><svg viewBox="0 0 24 24" aria-hidden="true">${t.icon}</svg></span><span class="st-dock-label">${t.label}</span></button>`).join('');
  layer.setAttribute('role','region');
  const grip=document.createElement('button');grip.type='button';grip.id='st34SheetGrip';grip.className='st-sheet-grip';grip.setAttribute('aria-label','Свернуть карточку');grip.innerHTML='<span aria-hidden="true"></span>';layer.prepend(grip);
  const backdrop=document.createElement('button');backdrop.type='button';backdrop.id='st34SheetBackdrop';backdrop.className='hidden';backdrop.tabIndex=-1;backdrop.setAttribute('aria-label','Свернуть открытую карточку');document.body.appendChild(backdrop);

  function sync(){
    if(visible()){page=panelPage()||page;contentPage=page}
    const opened=visible();
    layer.setAttribute('aria-hidden',String(!opened));backdrop.classList.toggle('hidden',!opened);
    const heading=wrap.querySelector('.st-title');if(heading){heading.id='st34SheetTitle';layer.setAttribute('aria-labelledby',heading.id)}
    for(const button of nav.querySelectorAll('[data-p]')){
      const active=opened&&button.dataset.p===page;
      button.classList.toggle('active',active);button.setAttribute('aria-expanded',String(active));
    }
    C.updateGameControls();viewport();
  }
  function queueSync(){if(frame)return;frame=requestAnimationFrame(()=>{frame=0;sync()})}
  function saveDraft(){
    if((title()!=='Записать мысль'&&!wrap.querySelector('.st-note-editor'))||!wrap.querySelector('textarea')||wrap.querySelector('.st40-form'))return;
    const editor=wrap.querySelector('textarea');
    if(savedComposers.has(editor))return;
    if(wrap.querySelector('.st-note-editor-inline')&&!editor.value.trim()&&!wrap.querySelector('.st-note-editor-inline').dataset.pendingNoteId){drafts.delete('notes');return;}
    // Retain only live DOM nodes for an unsaved note. No text or credentials
    // are copied into browser storage or analytics by the sheet controller.
    drafts.set('notes',{nodes:[...wrap.childNodes],scrollTop:wrap.scrollTop,route:window.SetkaStandaloneNavigationV34?.getCurrentPanel?.()});
  }
  const nativeHide=C.hideLayer.bind(C);
  function close(reason='toggle'){
    if(!visible())return;
    saveDraft();savedRoute=window.SetkaStandaloneNavigationV34?.getCurrentPanel?.();
    C.recordEvent('nav',{page,action:'collapse',presentation:'bottom-sheet-v1'},false);
    nativeHide();
    if(S.getState()?.view==='library')window.SetkaStandaloneNavigationV34?.markPanel?.({kind:'library',page:S.getState().libraryPage||'all'});
    window.dispatchEvent(new CustomEvent('setka:sheet-presentation',{detail:{open:false,page,reason}}));sync();
  }
  C.hideLayer=function(){saveDraft();nativeHide();sync()};
  // One reversible section surface. Keep the original body and all its live draft nodes.

  // Presentation only. Static SVG, no canvas loop, network, or saved images.
  const panoramaStyle=document.createElement("style");
  panoramaStyle.textContent=".st-panorama{display:grid;gap:12px;margin:0 0 22px;color:#eee;min-width:0}.st-panorama h2{margin:0;font-size:18px}.st-panorama small{color:#aaa;font-size:12px}.st-panorama-nav{display:grid;grid-template-columns:25px repeat(7,minmax(0,1fr)) 25px;align-items:center;gap:3px;touch-action:pan-y}.st-panorama-nav button{border:0;background:transparent;color:#bbb;min-width:0;padding:5px 0;display:grid;justify-items:center;gap:4px;font-size:11px;cursor:pointer}.st-panorama-nav button:disabled{opacity:.25}.st-panorama-nav button b{width:29px;max-width:100%;height:29px;display:grid;place-items:center;border-radius:50%;font-size:13px;font-weight:500}.st-panorama-nav button[aria-pressed=true] b{border:1px solid #e6d8f7;background:#292332;color:#fff}.st-panorama-nav i{height:3px;width:3px;border-radius:50%;background:transparent}.st-panorama-nav .has-data i{background:#c8a8f5}.st-panorama-visual{border-radius:20px;overflow:hidden;position:relative;background:#536763;isolation:isolate}.st-panorama-visual svg{width:100%;height:auto;display:block}.st-panorama-caption{position:absolute;bottom:14px;left:16px;right:16px;color:#fff;font-size:15px;font-weight:600;text-shadow:0 1px 8px #171321}.st-panorama-tags{display:flex;gap:6px;flex-wrap:wrap}.st-panorama-tags span{border:1px solid #414047;padding:6px 9px;border-radius:20px;font-size:11px;color:#ddd}.st-panorama-tools{display:flex;justify-content:space-between;align-items:center;gap:8px}.st-panorama-tools button{background:transparent;color:#ccc;border:1px solid #444;border-radius:14px;padding:7px 12px;font-size:12px}.st-panorama-tools input{color:#ddd;background:#171717;border:1px solid #444;border-radius:10px;padding:5px;max-width:135px;color-scheme:dark}.st-section-reverse .st-panorama+details{margin-top:12px}.st-section-reverse .st-panorama+details summary{font-size:13px;color:#aaa;cursor:pointer;padding:10px 0}";
  panoramaStyle.textContent+="body.setka-sheet-layout #st34Layer > .st-wrap:has(> .st-today-header) > .st-today-panorama-reverse:not([hidden]){flex:1 1 0;min-height:0;min-width:0;overflow-y:auto;overflow-x:hidden;display:block;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:0 18px 22px;box-sizing:border-box}.st-top.st-today-header .st-today-panorama-flip{width:29px;height:29px;margin-left:0;flex:0 0 29px}.st-today-panorama-flip svg{width:17px;height:17px}";
  panoramaStyle.textContent+="\n/* The reverse is the whole card, not an illustration inside a second card. */\nbody.setka-sheet-layout #st34Layer > .st-wrap:has(> .st-today-panorama-reverse:not([hidden])){position:relative;isolation:isolate;overflow:hidden;padding:0;background:#293f52}\nbody.setka-sheet-layout #st34Layer > .st-wrap:has(> .st-today-panorama-reverse:not([hidden])) > .st-today-header{position:relative;z-index:4;background:transparent;margin:0;padding:8px 18px 0;pointer-events:auto}\nbody.setka-sheet-layout #st34Layer > .st-wrap:has(> .st-today-panorama-reverse:not([hidden])) > .st-today-header .st-today-tool,\nbody.setka-sheet-layout #st34Layer > .st-wrap:has(> .st-today-panorama-reverse:not([hidden])) > .st-today-header .st-section-flip,\nbody.setka-sheet-layout #st34Layer > .st-wrap:has(> .st-today-panorama-reverse:not([hidden])) > .st-today-header .st-back{background:#14233660;border-color:#ffffff45;color:#fff}\nbody.setka-sheet-layout #st34Layer > .st-wrap:has(> .st-today-header) > .st-today-panorama-reverse:not([hidden]){position:absolute;inset:0;display:block;overflow:hidden;padding:0!important;z-index:1}\n.st-today-panorama-reverse .st-panorama{position:relative;display:block;width:100%;height:100%;margin:0;overflow:hidden;color:#fff;isolation:isolate}\n.st-today-panorama-reverse .st-panorama-visual{position:absolute;inset:0;border-radius:0;background:#405769;overflow:hidden;isolation:auto}\n.st-today-panorama-reverse .st-panorama-visual>svg{display:block;width:100%;height:100%}\n.st-panorama-shade{position:absolute;inset:0;pointer-events:none;background:linear-gradient(180deg,#101b30b8 0%,#101b3050 22%,transparent 38%,transparent 78%,#0d17225c 100%)}\n.st-panorama-calendar-overlay{position:absolute;z-index:3;top:58px;left:14px;right:14px;padding:5px 0 0;color:white;text-shadow:0 1px 6px #12243c}\n.st-panorama-date-row{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 8px 7px}\n.st-panorama-date-picker{position:relative;display:inline-flex;align-items:center;font-size:12px;color:#fff;min-height:25px}\n.st-panorama-date-picker input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer}\n.st-panorama-calendar-overlay .st-panorama-nav{grid-template-columns:22px repeat(7,minmax(0,1fr)) 22px;gap:1px;touch-action:pan-y}\n.st-panorama-calendar-overlay .st-panorama-nav button{color:#fff;padding:2px 0;min-height:54px;gap:2px;font-size:11px}\n.st-panorama-calendar-overlay .st-panorama-nav button b{width:31px;height:31px;color:#fff;font-size:14px}\n.st-panorama-calendar-overlay .st-panorama-nav button[aria-pressed=true] b{background:#ffffff25;border-color:#fff;box-shadow:0 0 10px #fff3}\n.st-panorama-calendar-overlay .st-panorama-nav .has-data i{background:#fff;box-shadow:0 0 5px #fff}\n.st-panorama-calendar-overlay .st-panorama-nav button:disabled{opacity:.3}\n.st-panorama-example{border:1px solid #ffffff40;background:#17273c35;color:#fff;border-radius:20px;padding:5px 10px;font:11px system-ui;cursor:pointer}\n.st-panorama-marker{position:absolute;z-index:2;display:grid;place-items:center;transform:translate(-50%,-50%);width:44px;height:44px;min-width:44px;padding:0;background:none;border:0;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}\n.st-panorama-marker::before{content:\"\";width:12px;height:12px;border:1.5px solid #fffdf4;border-radius:50%;background:#fff5d8;box-shadow:0 0 0 4px #ffffff2b,0 0 14px 4px #ffe4ac80,0 1px 4px #18253780;transition:transform .18s,box-shadow .18s}\n.st-panorama-marker[aria-pressed=true]::before,.st-panorama-marker:focus-visible::before{transform:scale(1.35);box-shadow:0 0 0 5px #fff6,0 0 18px 6px #fff1bb}\n.st-panorama-detail{position:absolute;z-index:5;left:12px;right:12px;bottom:12px;max-height:min(48%,350px);display:flex;flex-direction:column;gap:9px;padding:14px 15px;border:1px solid #ffffff35;border-radius:20px;background:#142332ee;color:#fff;box-shadow:0 8px 30px #0005;overflow:hidden}\n.st-panorama-detail[hidden]{display:none!important}\n.st-panorama-detail-head{display:flex;justify-content:space-between;align-items:center;gap:12px;flex:none}\n.st-panorama-detail-head strong{font-size:16px;font-weight:600}\n.st-panorama-detail-head button{width:34px;height:34px;border:1px solid #ffffff35;border-radius:50%;background:#fff1;color:#fff;font-size:20px;line-height:1}\n.st-panorama-detail-list{overflow-y:auto;min-height:0;overscroll-behavior:contain;display:grid;gap:0}\n.st-panorama-detail-item{display:grid;gap:4px;padding:9px 0;border-bottom:1px solid #ffffff18;overflow-wrap:anywhere}\n.st-panorama-detail-item:last-child{border-bottom:0}\n.st-panorama-detail-item b{font-size:13px;font-weight:550;color:#fff}\n.st-panorama-detail-item time{font-size:11px;color:#d1dce7}\n.st-panorama-detail-item p{font-size:13px;line-height:1.45;white-space:pre-wrap;margin:0;color:#edf0f4}\n.st-panorama-empty-note{position:absolute;bottom:22px;left:15px;right:15px;text-align:center;font-size:12px;color:#fff;text-shadow:0 1px 5px #12232f;pointer-events:none}\n";
  panoramaStyle.textContent+="body.setka-sheet-layout #st34Layer:has(.st-today-panorama-reverse:not([hidden])){background:#283a4c}.st-panorama-detail-list{touch-action:pan-y;-webkit-overflow-scrolling:touch}.st-panorama-marker:focus-visible{outline:1px solid #fff8;outline-offset:-4px;border-radius:50%}";
  document.head.append(panoramaStyle);
  const panoPalette={
    0:["#8f9da9","#d9d2c8","#e8c7a6","#a6a0a0","#777c83","#515c61","#39484a"],
    1:["#334457","#77768e","#d4a3a0","#898495","#686f84","#4b5e70","#344956"],
    2:["#637d93","#b6b3bb","#efc1a5","#aaa1a4","#81838e","#5d6e76","#43585b"],
    3:["#83a2b2","#d5d9d4","#f8d9b2","#b6aaa7","#9a9695","#747f7e","#526763"],
    4:["#82a6b4","#d0dfd9","#f6dfb9","#b3b9ac","#8faaa2","#688e84","#456e65"],
    5:["#8589b2","#e4cbd8","#ffdbb4","#c3aabb","#a18fa9","#787f9b","#555f7e"]
  };
  const panoEmpty={moods:[],events:[],states:[],notes:0,pulse:false,played:false};
  const panoDemo={moods:[2,3,4],events:[{key:"work",label:"Работа"},{key:"walk",label:"Прогулка"},{key:"social",label:"Общение"},{key:"rest",label:"Отдых"}],states:[{name:"Усталость",intensity:5},{name:"Спокойствие",intensity:6}],notes:3,pulse:false,played:true};
  const panoDate=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
  function panoOffset(k,n){const d=new Date(k+"T12:00:00");d.setDate(d.getDate()+n);return panoDate(d)}
  function panoEventPositions(day,data){
    const seed=[...day].reduce((v,c)=>(Math.imul(v,31)+c.charCodeAt(0))>>>0,7),rand=i=>((Math.sin(seed%10007+i*78.233)*43758.5453)%1+1)%1;
    const keys=[...new Set(data.events.map(e=>String(e.key||e.label)))];
    const slots=[267,82,216,132,320,39,170,295];
    return keys.slice(0,8).map((key,i)=>({key,x:key==="sleep"?307:slots[i],y:key==="sleep"?48:225+(i>=4?35:0)+Math.round(rand(i+100)*8),index:i+1}));
  }
  function panoramaArt(day,data){
    const seed=[...day].reduce((v,c)=>(Math.imul(v,31)+c.charCodeAt(0))>>>0,7),rand=i=>((Math.sin(seed%10007+i*78.233)*43758.5453)%1+1)%1;
    const mood=data.moods.length?data.moods:[0],p=mood.map(v=>panoPalette[v]||panoPalette[0]),last=p.at(-1),first=p[0];
    const keys=new Map();for(const e of data.events){const k=String(e.key||e.label);if(!keys.has(k))keys.set(k,e)}
    const count=data.states.length,level=data.states.reduce((sum,x)=>sum+(x.intensity??4),0)/Math.max(1,count);
    const words=data.states.map(x=>x.name).join(" ").toLowerCase(),tension=/тревог|напряж|стресс|раздраж|беспокой/.test(words),tired=/устал|сонлив|слабост|истощ/.test(words),calm=/спокой|расслаб|умиротвор/.test(words);
    const night=keys.has("sleep")&&data.events.length===1,id="pano-"+seed;
    const url=k=>"url(#"+id+k+")",n=x=>Number(x).toFixed(2),stop=(at,color,opacity=1)=>'<stop offset="'+at+'%" stop-color="'+color+'" stop-opacity="'+opacity+'"/>';
    const linear=(key,stops,x2="0%",y2="100%")=>'<linearGradient id="'+id+key+'" x1="0%" y1="0%" x2="'+x2+'" y2="'+y2+'">'+stops.join("")+'</linearGradient>';
    const radial=(key,color,opacity)=>'<radialGradient id="'+id+key+'">'+stop(0,color,opacity)+stop(38,color,opacity*.5)+stop(100,color,0)+'</radialGradient>';
    let svg='<svg viewBox="0 0 360 515" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Художественный портрет дня"><defs>';
    svg+=linear("sky",[stop(0,night?"#263850":first[0]),stop(44,night?"#617086":last[1]),stop(80,last[2]),stop(100,last[2])]);
    svg+=linear("mood",p.map((a,i)=>stop(p.length===1?0:i/(p.length-1)*100,a[1],.22)),"100%","0%");
    svg+=radial("sun","#ffe8bc",.85)+radial("mist","#fff0d9",.52)+radial("r","#ffedb6",.8)+radial("shade","#172c35",.2);
    for(let i=0;i<4;i++)svg+=linear("hill"+i,[stop(0,last[3+i]),stop(100,last[Math.min(6,4+i)])]);
    svg+=linear("water",[stop(0,last[2],.57),stop(35,last[1],.64),stop(100,last[5],.94)]);
    svg+=linear("trail",[stop(0,"#ead3b4",.5),stop(100,"#b99e88",.84)]);
    svg+=linear("bottom",[stop(0,last[6],0),stop(100,"#182b2c",.16)]);
    svg+='</defs><rect width="360" height="515" fill="'+url("sky")+'"/><rect width="360" height="515" fill="'+url("mood")+'"/><g transform="translate(0 185)">';
    // Broad soft light, not rectangular tint bands.
    const sunX=228+rand(8)*35,sunY=84+rand(9)*13;
    if(data.moods.length||night){svg+='<ellipse cx="'+n(sunX)+'" cy="'+n(sunY)+'" rx="136" ry="106" fill="'+url("sun")+'"/><circle cx="'+n(sunX)+'" cy="'+n(sunY)+'" r="23" fill="'+(night?"#eeeef0":"#fff2d4")+'" opacity=".96"/>';if(night)svg+='<circle cx="'+n(sunX+9)+'" cy="'+n(sunY-8)+'" r="21" fill="#52647b"/>'}
    // Cloud ribbons with no hard edges; weather is symbolic.
    for(let i=0;i<(tension?6:3);i++){const x=rand(i+10)*420-30,y=26+rand(i+20)*86,w=38+rand(i+30)*80;svg+='<ellipse cx="'+n(x)+'" cy="'+n(y)+'" rx="'+n(w)+'" ry="'+(tension?7:4)+'" fill="'+url("mist")+'" opacity="'+(tension?.55:.3)+'"/>'}
    if(night)for(let i=0;i<25;i++)svg+='<circle cx="'+n(rand(i+40)*360)+'" cy="'+n(rand(i+75)*105)+'" r="'+n(.35+rand(i+90)*.7)+'" fill="#fff4db" opacity=".65"/>';
    // Four differently shaped ridges. Far peaks are lighter, close ones darker.
    const ridges=[
      "M-15 150 C12 139 25 107 48 110 C66 112 79 141 101 142 C123 143 141 115 161 119 C190 125 193 150 224 147 C248 144 267 110 286 108 C315 104 327 136 375 127",
      "M-15 174 C16 163 33 137 62 141 C92 145 111 171 139 158 C168 145 186 133 207 146 C224 156 237 181 262 173 C292 162 316 131 345 138 L375 149",
      "M-15 210 C27 208 36 182 65 178 C98 173 119 193 148 193 C175 193 188 168 214 169 C253 171 263 197 292 195 C317 194 340 175 375 179",
      "M-15 253 C13 240 37 217 66 222 C100 228 115 250 145 245 C175 240 196 208 228 210 C265 213 294 244 320 230 C343 217 356 210 375 214"
    ];
    const shifts=[Math.round(rand(100)*10-5),Math.round(rand(101)*8-4),0,0];
    for(let i=0;i<ridges.length;i++){
      svg+='<g transform="translate(0 '+shifts[i]+')"><path d="'+ridges[i]+' V340 H-15Z" fill="'+url("hill"+i)+'"/>';
      if(i<3)svg+='<path d="'+ridges[i]+'" fill="none" stroke="#f6e6d4" stroke-width=".65" opacity="'+(.23-i*.06)+'"/>';
      svg+='</g>';
      if(i<3)svg+='<ellipse cx="'+(i===1?238:115)+'" cy="'+(150+i*30)+'" rx="218" ry="'+(tired?18:10)+'" fill="'+url("mist")+'" opacity="'+(tired?.75:.44)+'"/>';
    }
    // Lake nestled into the valley; reflection and ripples replace floating rings.
    svg+='<path d="M119 238 C144 225 163 221 189 225 C209 227 220 239 246 244 C261 247 267 258 250 267 C225 280 170 284 133 270 C110 262 101 248 119 238Z" fill="'+url("water")+'"/>';
    if(data.moods.length)svg+='<ellipse cx="203" cy="246" rx="45" ry="10" fill="'+url("sun")+'" opacity=".44"/>';
    for(let i=0;i<11;i++){let yy=235+i*3,xx=143+rand(190+i)*54,w=9+rand(210+i)*32;svg+='<path d="M'+n(xx)+' '+yy+'h'+n(w)+'" stroke="#fff2dc" stroke-width=".55" opacity="'+n(.11+rand(230+i)*.23)+'" stroke-linecap="round"/>'}
    // Near banks add depth and asymmetry.
    svg+='<path d="M-5 260 C30 238 56 245 84 269 C109 290 141 296 172 288 C212 277 239 260 270 267 C304 274 332 253 365 246 V330H-5Z" fill="'+last[6]+'"/><path d="M-5 293 C48 270 72 293 108 307 C149 320 198 297 235 294 C282 290 306 312 365 280 V330H-5Z" fill="#263e40" opacity=".32"/>';
    if(keys.has("walk")||keys.has("work")||keys.has("trip"))svg+='<path d="M360 315 C305 300 293 276 306 259 C321 240 305 229 267 222 C289 234 300 241 284 253 C257 275 273 307 318 330 H360Z" fill="'+url("trail")+'"/>';
    // Small shoreline grasses and distant trees, drawn only once.
    for(let i=0;i<44;i++){const x=rand(300+i)*360,y=293+rand(360+i)*41,h=2+rand(420+i)*8;svg+='<path d="M'+n(x)+' '+n(y)+'q-2 -'+n(h/2)+' -3 -'+n(h)+' m3 '+n(h)+'q2 -'+n(h/2)+' 4 -'+n(h*.8)+'" stroke="#c0c6ac" stroke-width=".5" opacity="'+n(.12+rand(480+i)*.2)+'" fill="none"/>'}
    const tree=(x,y,z)=>'<g transform="translate('+x+' '+y+') scale('+z+')"><path d="M0 0V-34" stroke="#3d3b4b" stroke-width="2"/><path d="M0 -48 Q-21 -26 -12 -17 Q0 -10 12 -17 Q21 -26 0 -48Z" fill="#596e69"/><path d="M0 -42 Q-13 -26 -7 -20 Q0 -16 6 -20" fill="#a9b7a0" opacity=".45"/></g>';
    const house='<path d="M-23 0V-23L0 -42 25 -23V0Z" fill="#82736c"/><path d="M-27 -22L0 -45 29 -22" stroke="#e5bda8" stroke-width="2" fill="none"/><rect x="-15" y="-18" width="11" height="12" rx="1" fill="#ffd69e"/><rect x="5" y="-18" width="11" height="18" fill="#51495d"/>';
    for(const {key,x,y,index:i} of panoEventPositions(day,data)){const k=key.toLowerCase();let art="";
      if(k==="work")art='<rect x="-25" y="-49" width="24" height="49" rx="2" fill="#697b83"/><rect x="0" y="-32" width="25" height="32" rx="2" fill="#8b8585"/>'+[-42,-32,-22,-12].map(y=>'<path d="M-20 '+y+'h5m5 0h5" stroke="#f9d4ad" stroke-width="3"/>').join("")+'<path d="M5 -24h5m5 0h5 M5 -14h5m5 0h5" stroke="#e7bfad" stroke-width="3"/>';
      else if(k==="walk")art=tree(-19,0,.9)+tree(1,0,1.2)+tree(23,0,.75)+'<path d="M-7 2Q0 12 13 21T4 45" fill="none" stroke="#d6bca6" stroke-width="3" opacity=".7"/>';
      else if(k==="social")art='<path d="M-24 -3V-27H24V-3M-30 -27L0 -44 30 -27Z" fill="#8a716e" stroke="#d4b0a9" stroke-width="1.4"/><path d="M-24 -23Q0 -9 24 -23" fill="none" stroke="#e9c49c"/>'+[-19,-9,0,9,19].map(x=>'<circle cx="'+x+'" cy="'+(-16-Math.abs(x)*.3)+'" r="2" fill="#ffe2a5"/>').join("")+'<path d="M-17 -8H17" stroke="#f4d9bd" stroke-width="2"/>';
      else if(k==="rest"||k==="home")art=house+tree(30,0,.65);
      else if(k==="study")art='<path d="M-24 -28L0 -43 24 -28Z" fill="#b5a1aa"/><rect x="-21" y="-26" width="42" height="26" fill="#6c667d"/><path d="M-14 -26V-3M-5 -26V-3M5 -26V-3M14 -26V-3" stroke="#dfc3ad" stroke-width="3"/><path d="M-26 0H26" stroke="#dfc3ad" stroke-width="3"/>';
      else if(k==="sport")art='<ellipse cx="0" cy="-9" rx="27" ry="10" fill="none" stroke="#e3b6a1" stroke-width="4"/><ellipse cx="0" cy="-9" rx="20" ry="6" fill="none" stroke="#c8b6c5"/><path d="M-21 -9H21" stroke="#a09ab0" stroke-dasharray="2 3"/>';
      else if(k==="trip")art='<path d="M-35 9Q-9 -12 32 -4" stroke="#c5b9bf" stroke-width="7" fill="none"/><path d="M-35 9Q-9 -12 32 -4" stroke="#f6d9b3" stroke-width="1" stroke-dasharray="4 5" fill="none"/><rect x="-10" y="-14" width="25" height="10" rx="4" fill="#ba93a6"/><circle cx="-5" cy="-3" r="3" fill="#363346"/><circle cx="10" cy="-3" r="3" fill="#363346"/>';
      else if(k==="hobby")art='<path d="M-13 0L0 -38 13 0M0 -9V2" stroke="#d4b9a8" stroke-width="2" fill="none"/><rect x="-15" y="-35" width="30" height="24" rx="2" fill="#dcc4c0"/><path d="M-13 -14L-4 -26 2 -20 8 -29 13 -14Z" fill="#8b8ca2"/>';
      else if(k==="sleep")art='<path d="M-4 -26 A12 12 0 1 0 8 -9 A10 10 0 0 1 -4 -26Z" fill="#fff1d6" opacity=".9"/><circle cx="12" cy="-26" r="1.2" fill="#fff1d6"/><circle cx="-17" cy="-11" r=".8" fill="#fff1d6"/>';
      else art='<path d="M0 0V-25" stroke="#cbb9c9" stroke-width="2"/><circle cy="-29" r="10" fill="url(#'+id+'r)"/><circle cy="-29" r="4" fill="#ffdfac"/>';
      svg+='<g transform="translate('+x+' '+y+') scale('+(i>4?.7:.82)+')"><ellipse cy="2" rx="27" ry="4" fill="#393b40" opacity=".18"/>'+art+'</g>';
    }

    // A small constellation is anchored to the notes point, not scattered across the landscape.
    const stars=[[100,65],[78,43],[124,39],[143,57],[154,30],[57,70],[113,24],[89,91]];
    const visibleStars=stars.slice(0,Math.min(stars.length,data.notes));
    for(let j=0;j<visibleStars.length;j++){const [x,y]=visibleStars[j];if(j)svg+='<path d="M'+visibleStars[j-1].join(" ")+'L'+x+' '+y+'" fill="none" stroke="#fff1d6" stroke-width=".55" opacity=".38"/>';svg+='<circle cx="'+x+'" cy="'+y+'" r="7" fill="'+url("r")+'"/><circle cx="'+x+'" cy="'+y+'" r="1.5" fill="#fff1d6"/>'}

    if(data.played||calm){for(let i=0;i<(data.played?3:1);i++)svg+='<ellipse cx="185" cy="254" rx="'+(16+i*9)+'" ry="'+(2.1+i*1.3)+'" fill="none" stroke="#f4e4df" stroke-width=".6" opacity="'+(.48-i*.11)+'"/>'}
    if(count&&level>=0){svg+='<ellipse cx="120" cy="188" rx="135" ry="'+(tired?16:8)+'" fill="'+url("mist")+'" opacity="'+n(.16+Math.min(10,level)*.035)+'"/>'}
    if(data.pulse){for(let i=0;i<4;i++)svg+='<path d="M'+(95+i*16)+' 270q8 -3 16 0" fill="none" stroke="#ebc5c2" stroke-width=".7" opacity=".6"/>'}
    return svg+'<rect y="278" width="360" height="52" fill="'+url("bottom")+'"/></g></svg>';
  }
  function mountPanorama(parent,selectedDay){
    const root=document.createElement("section");root.className="st-panorama";parent.append(root);
    let days=C.dayPanoramaDays?.()||new Map(),today=panoDate(new Date()),day=selectedDay&&selectedDay<=today?selectedDay:today,demo=false,active=null;
    const visual=document.createElement("div");visual.className="st-panorama-visual";root.append(visual);
    const shade=document.createElement("div");shade.className="st-panorama-shade";root.append(shade);
    const calendar=document.createElement("div");calendar.className="st-panorama-calendar-overlay";root.append(calendar);
    const dateRow=document.createElement("div");dateRow.className="st-panorama-date-row";calendar.append(dateRow);
    const picker=document.createElement("label");picker.className="st-panorama-date-picker";dateRow.append(picker);
    const dateText=document.createElement("span");picker.append(dateText);
    const input=document.createElement("input");input.type="date";input.max=today;input.setAttribute("aria-label","Выбрать дату");picker.append(input);
    const test=document.createElement("button");test.type="button";test.className="st-panorama-example";dateRow.append(test);
    const nav=document.createElement("div");nav.className="st-panorama-nav";nav.setAttribute("aria-label","Календарь панорамы");calendar.append(nav);
    const panel=document.createElement("section");panel.className="st-panorama-detail";panel.hidden=true;panel.setAttribute("role","region");panel.setAttribute("aria-label","Отметки выбранного элемента");root.append(panel);
    const head=document.createElement("div");head.className="st-panorama-detail-head";panel.append(head);
    const heading=document.createElement("strong");head.append(heading);
    const close=document.createElement("button");close.type="button";close.textContent="×";close.setAttribute("aria-label","Закрыть отметки");head.append(close);
    const list=document.createElement("div");list.className="st-panorama-detail-list";panel.append(list);
    function hideDetails(){if(active)active.setAttribute("aria-pressed","false");active=null;panel.hidden=true;list.replaceChildren()}
    close.onclick=hideDetails;
    function showDetails(marker,label,items){
      if(active===marker){hideDetails();return}
      hideDetails();active=marker;active.setAttribute("aria-pressed","true");heading.textContent=label;panel.hidden=false;
      for(const item of items){const row=document.createElement("div");row.className="st-panorama-detail-item";
        const title=document.createElement("b");title.textContent=item.title||label;if(/^#[0-9a-f]{6}$/i.test(item.color||""))title.style.color=item.color;row.append(title);
        if(item.time){const time=document.createElement("time");time.textContent=item.time;row.append(time)}
        if(item.detail){const p=document.createElement("p");p.textContent=item.detail;row.append(p)}list.append(row)
      }
    }
    function marker(x,y,label,items){
      if(!items?.length)return;
      const b=document.createElement("button");b.type="button";b.className="st-panorama-marker";
      b.style.left=(x/360*100)+"%";b.style.top=((y+185)/515*100)+"%";
      b.setAttribute("aria-label",label+": "+items.length);b.setAttribute("aria-pressed","false");b.title=label;
      b.onclick=e=>{e.stopPropagation();showDetails(b,label,items)};visual.append(b)
    }
    function select(k){if(!/^\d{4}-\d{2}-\d{2}$/.test(k)||k>today||!Number.isFinite(+new Date(k+"T12:00:00")))return;day=k;demo=false;draw()}
    function button(label,action){const b=document.createElement("button");b.type="button";b.textContent=label;b.onclick=action;return b}
    const demoDetails=()=>({mood:[{title:"Плохо",time:"09:00"},{title:"Нормально",time:"13:00"},{title:"Хорошо",time:"18:00"}],state:panoDemo.states.map(x=>({title:x.name,detail:x.intensity+"/10"})),event:panoDemo.events.map(x=>({key:x.key,title:x.label})),note:[{title:"Пример заметки",detail:"Сегодня заметил, как менялось настроение."},{title:"Пример заметки",detail:"Появилась новая идея."},{title:"Пример заметки",detail:"Хочется запомнить этот вечер."}],session:[{title:"Игра со сквишами",detail:"Пример сессии"}],pulse:[]});
    function draw(){
      hideDetails();if(!demo)days=C.dayPanoramaDays?.()||new Map();const data=demo?panoDemo:days.get(day)||panoEmpty;const details=demo?demoDetails():C.dayPanoramaDetails?.(day)||{};
      input.value=day;dateText.textContent=demo?"Пример · вымышленные отметки":new Date(day+"T12:00:00").toLocaleDateString("ru-RU",{weekday:"long",day:"numeric",month:"long"});
      test.textContent=demo?"Мои отметки":"Пример";test.setAttribute("aria-pressed",String(demo));
      nav.replaceChildren();const prev=button("‹",()=>select(panoOffset(day,-1)));prev.setAttribute("aria-label","Предыдущий день");nav.append(prev);
      for(let i=-3;i<=3;i++){const k=panoOffset(day,i),date=new Date(k+"T12:00:00"),b=button("",()=>select(k));b.disabled=k>today;b.setAttribute("aria-pressed",String(k===day));b.setAttribute("aria-label",date.toLocaleDateString("ru-RU",{day:"numeric",month:"long"}));b.classList.toggle("has-data",days.has(k));const wk=document.createElement("span");wk.textContent=date.toLocaleDateString("ru-RU",{weekday:"short"});const num=document.createElement("b");num.textContent=date.getDate();b.append(wk,num,document.createElement("i"));nav.append(b)}
      const next=button("›",()=>select(panoOffset(day,1)));next.disabled=day>=today;next.setAttribute("aria-label","Следующий день");nav.append(next);
      visual.innerHTML=panoramaArt(day,data);
      marker(160,119,"Настроение",details.mood);marker(64,173,"Состояния",details.state);
      const positions=panoEventPositions(day,data),shown=new Set(positions.map(x=>x.key));
      for(const {key,x,y} of positions){const rows=(details.event||[]).filter(e=>e.key===key);marker(x,y-19,rows[0]?.title||"Событие",rows)}
      marker(321,142,"Другие события",(details.event||[]).filter(e=>!shown.has(e.key)));
      marker(100,65,"Заметки",details.note);marker(185,254,"Сквиши",details.session);marker(113,286,"Пульс",details.pulse);
      if(!demo&&!days.has(day)){const empty=document.createElement("div");empty.className="st-panorama-empty-note";empty.textContent="В этот день пока нет отметок";visual.append(empty)}
    }
    visual.addEventListener("click",hideDetails);input.onchange=()=>select(input.value);test.onclick=()=>{demo=!demo;draw()};
    let gesture=null,suppress=false;nav.addEventListener("pointerdown",e=>{gesture={x:e.clientX,y:e.clientY,id:e.pointerId}});nav.addEventListener("pointercancel",()=>gesture=null);
    nav.addEventListener("pointerup",e=>{const g=gesture;gesture=null;if(g?.id===e.pointerId&&Math.abs(e.clientX-g.x)>40&&Math.abs(e.clientX-g.x)>1.5*Math.abs(e.clientY-g.y)){suppress=true;select(panoOffset(day,e.clientX<g.x?1:-1));setTimeout(()=>suppress=false,350)}});
    nav.addEventListener("click",e=>{if(suppress){e.preventDefault();e.stopImmediatePropagation()}},true);
    draw();
  }

  const flipSections=new Set(["Сегодня","Заметки","Пульс","Состояния","События"]);
  function mountFlip(screenTitle,front){
    if(!flipSections.has(screenTitle)||!front)return;
    const header=wrap.querySelector(".st-top");if(!header)return;const isToday=screenTitle==="Сегодня";
    if(isToday){const old=header.querySelector(".st-today-panorama-flip");if(old){const tools=header.querySelector("#stTodayTools");if(tools&&old.parentElement!==tools)tools.prepend(old);return}}
    const toggle=document.createElement("button");toggle.type="button";toggle.className="st-section-flip"+(isToday?" st-today-panorama-flip":"");toggle.setAttribute("aria-label",isToday?"Перевернуть карточку: панорама дня":"Перевернуть карточку: аналитика");if(isToday)toggle.title="Панорама дня";toggle.setAttribute("aria-pressed","false");
    toggle.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h15l-4-4m4 4-4 4M20 16H5l4-4m-4 4 4 4"/></svg>';
    if(isToday){toggle.id="stTodayPanoramaFlip";toggle.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="17" cy="6.5" r="2"/><path d="M3 18l6-8 4 5 3-3 5 6H3Z"/></svg>';const tools=header.querySelector("#stTodayTools");(tools||header).prepend(toggle)}else header.append(toggle);
    const reverse=document.createElement("section");reverse.className="st-section-reverse"+(isToday?" st-today-panorama-reverse":"");reverse.hidden=true;front.after(reverse);
    const copy=wrap.querySelector(".st-copy");let flipped=false,busy=false,scroll=0;
    function render(){
      reverse.replaceChildren();if(isToday){mountPanorama(reverse,front.dataset.renderedDay);return}const d=C.getData(),O=window.SetkaObservationsV1;
      const h=document.createElement("h2");h.textContent="Аналитика · "+screenTitle;reverse.append(h);
      const desc=document.createElement("p");desc.textContent="По сохранённым личным записям";desc.className="st-muted";reverse.append(desc);
      function line(label,value){const row=document.createElement("div");row.className="st-section-stat";const a=document.createElement("span"),b=document.createElement("b");a.textContent=label;b.textContent=String(value);row.append(a,b);reverse.append(row)}
      const counts=(items,key)=>{const m=new Map();for(const i of items){const k=key(i);if(k)m.set(k,(m.get(k)||0)+1)}return [...m].sort((a,b)=>b[1]-a[1])};
      if(screenTitle==="Заметки"){const notes=d.notes||[];line("Заметок",notes.length);line("Дней с заметками",new Set(notes.map(n=>{const t=Date.parse(n.observedAt);return Number.isFinite(t)?new Date(t+(n.localOffsetMinutes||0)*60000).toISOString().slice(0,10):null}).filter(Boolean)).size);line("Со связанными событиями",notes.filter(n=>n.linkedEventsV1?.length).length)}
      if(screenTitle==="События"){const events=O.eventObservations(d);line("Отметок событий",events.length);for(const [name,n] of counts(events,e=>e.label).slice(0,12))line(name,n)}
      if(screenTitle==="Состояния"){const rows=O.stateObservations(d);line("Отметок состояний",rows.length);for(const [name,n] of counts(rows,e=>d.symptoms.find(x=>x.id===e.symptomId)?.name||e.label).slice(0,12))line(name,n)}
      if(screenTitle==="Пульс"){const rows=C.pulse?.realHeartRates?.(d.physio?.samples)||[];line("Измерений датчика",rows.length);if(rows.length){let min=Infinity,max=-Infinity;for(const row of rows){const value=Number(row.value);if(Number.isFinite(value)){min=Math.min(min,value);max=Math.max(max,value)}}if(Number.isFinite(min))line("Диапазон, уд/мин",Math.round(min)+"–"+Math.round(max))}}
      const p=document.createElement("p");p.className="st-muted";p.textContent="Предварительная сводка. Подробные показатели будут определены отдельно.";reverse.append(p);
    }
    async function flip(){
      if(busy||!toggle.isConnected)return;busy=true;
      const motion=!window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches&&typeof wrap.animate==="function";
      try{
        if(!flipped){scroll=isToday?front.scrollTop:wrap.scrollTop;render()}
        if(motion)await wrap.animate([{transform:"perspective(900px) rotateY(0deg)"},{transform:"perspective(900px) rotateY(90deg)"}],{duration:150,fill:"none"}).finished;
        if(!toggle.isConnected)return;
        flipped=!flipped;front.classList.toggle("st-section-front-hidden",flipped);reverse.hidden=!flipped;if(copy)copy.hidden=flipped;toggle.setAttribute("aria-pressed",String(flipped));toggle.setAttribute("aria-label",flipped?"Вернуть лицевую сторону":isToday?"Перевернуть карточку: панорама дня":"Перевернуть карточку: аналитика");if(isToday){if(flipped)reverse.scrollTop=0;else front.scrollTop=scroll}else wrap.scrollTop=flipped?0:scroll;
        if(!flipped&&isToday)reverse.replaceChildren();
        if(motion)await wrap.animate([{transform:"perspective(900px) rotateY(-90deg)"},{transform:"perspective(900px) rotateY(0deg)"}],{duration:150,fill:"none"}).finished;
      }catch(_){/* Navigation or reduced-motion may interrupt a transient animation. */}finally{busy=false}
    }
    toggle.onclick=flip;let gesture=null;
    header.addEventListener("pointerdown",e=>{if(e.target.closest("button")||e.button!==0)return;gesture={id:e.pointerId,x:e.clientX,y:e.clientY};header.setPointerCapture?.(e.pointerId)});
    header.addEventListener("pointercancel",()=>{gesture=null});
    header.addEventListener("pointerup",e=>{const g=gesture;gesture=null;if(g?.id===e.pointerId&&Math.abs(e.clientX-g.x)>65&&Math.abs(e.clientX-g.x)>2*Math.abs(e.clientY-g.y))void flip()});
  }
  C.mountTodayPanoramaFlip=front=>{if(front?.isConnected&&title()==="Сегодня")mountFlip("Сегодня",front)};
  const nativeScreen=C.screen.bind(C);
  C.screen=function(screenTitle,copy='',kicker='SETKA',back){
    const rootBack=back===C.showPatterns||(fromDock&&pageByTitle[screenTitle]===page);
    const body=nativeScreen(screenTitle,copy,kicker,rootBack?()=>close('back'):back);
    page=panelPage(screenTitle,kicker)||page;contentPage=page;wrap.scrollTop=0;savedRoute=null;if(screenTitle!=="Сегодня")mountFlip(screenTitle,body);sync();
    return body;
  };
  function activate(key){
    const tab=tabs.find(t=>t.key===key);if(!tab)return;
    if(visible()&&page===key){close();return}
    saveDraft();
    C.recordEvent('nav',{page:key,action:visible()?'switch':'expand',presentation:'bottom-sheet-v1'},false);
    const draft=drafts.get(key);
    const canReopen=!visible()&&contentPage===key&&!!wrap.querySelector('#stBody');
    page=key;
    if(draft){
      wrap.replaceChildren(...draft.nodes);layer.classList.remove('hidden');contentPage=key;wrap.scrollTop=draft.scrollTop;
      window.SetkaStandaloneNavigationV34?.markPanel?.(draft.route);
      window.dispatchEvent(new CustomEvent('setka:overlay-visibility',{detail:{visible:true,title:title()}}));
    }else if(canReopen){
      layer.classList.remove('hidden');window.SetkaStandaloneNavigationV34?.markPanel?.(savedRoute);
      window.dispatchEvent(new CustomEvent('setka:overlay-visibility',{detail:{visible:true,title:title()}}));
    }else{fromDock=true;try{tab.open();contentPage=key}finally{fromDock=false}}
    if(key==='notes')C.refreshNotesFeed?.();
    sync();window.dispatchEvent(new CustomEvent('setka:sheet-presentation',{detail:{open:true,page}}));
  }
  // When the dock is hidden during full-screen gameplay, the in-pattern "+"
  // must still reopen the user's unsaved note instead of replacing it with
  // an empty composer. Intercept only when a collapsed draft already exists.
  game.querySelector('#st34Note')?.addEventListener('click',e=>{
    if(visible()||!drafts.has('notes'))return;
    e.preventDefault();e.stopImmediatePropagation();
    activate('notes');
  },true);
  // Window capture owns dock routing before the older document-level listeners.
  // Their working section renderers stay intact and are called above.
  window.addEventListener('click',e=>{
    const button=e.target?.closest?.('#st34Nav button[data-p]');if(!button)return;
    e.preventDefault();e.stopImmediatePropagation();activate(button.dataset.p);
  },true);
  grip.onclick=()=>close('handle');backdrop.onclick=()=>close('outside');
  window.SetkaPanelResizeV1?.attach(layer,{handle:grip,minHeight:160});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&visible()&&!document.querySelector('#st34InfoOverlay,#st34Choice,.modal-backdrop.active'))close('escape')});
  new MutationObserver(queueSync).observe(layer,{attributes:true,attributeFilter:['class'],childList:true,subtree:true});
  new MutationObserver(queueSync).observe(game,{attributes:true,attributeFilter:['class']});
  function clearSavedComposer(){
    const editor=wrap.querySelector('textarea');if(editor&&!wrap.querySelector('.st-note-editor-inline'))savedComposers.add(editor);
    drafts.delete('notes');contentPage=null;
  }
  window.addEventListener('setka:standalone-event',e=>{if(e.detail?.type==='note_create')clearSavedComposer()});
  window.addEventListener('setka:gameplay-composer-saved',clearSavedComposer);
  layer.addEventListener('transitionend',e=>{
    if(e.target===layer&&e.propertyName==='transform')window.dispatchEvent(new CustomEvent('setka:sheet-settled',{detail:{open:visible(),page}}));
  });
  // Keep the last focused note form during keyboard button taps. Never
  // substitute the new-note composer for an existing note being edited.
  let keyboardForm=null;
  function viewport(){
    const v=window.visualViewport,height=v?.height||innerHeight,offset=v?.offsetTop||0;
    const inset=Math.max(0,innerHeight-height-offset);
    document.body.style.setProperty('--setka-visible-height',`${height}px`);
    document.body.style.setProperty('--setka-keyboard-inset',`${inset}px`);
    const focused=document.activeElement?.closest?.('.st34-note-edit,.st-note-editor-inline,.st34-state-note-field');
    if(focused&&wrap.contains(focused))keyboardForm=focused;
    const keyboardOpen=visible()&&innerHeight-height>100;
    if(!keyboardOpen||!keyboardForm||!wrap.contains(keyboardForm)){
      if(!keyboardOpen||!keyboardForm||!wrap.contains(keyboardForm))keyboardForm=null;
      // Before the keyboard opens, retain the currently focused form for resize.
      if(visible()&&focused&&wrap.contains(focused))keyboardForm=focused;
    }
    const editing=Boolean(keyboardOpen&&keyboardForm);
    const wasEditing=layer.classList.contains('st-note-keyboard');
    layer.classList.toggle('st-note-keyboard',editing);
    if(!editing)return;
    layer.style.setProperty('--st-note-viewport-top',`${offset}px`);
    const scroller=getScroller(),form=keyboardForm.getBoundingClientRect(),view=scroller.getBoundingClientRect();
    const header=keyboardForm.closest('.st34-note-card')?.querySelector('.st34-note-header')?.getBoundingClientRect();
    // Include the original date when space permits; always prioritize the
    // editable text and its Save/Cancel row, not the replay preview.
    const top=header&&form.bottom-header.top<=view.height-12?header.top:form.top;
    if(!wasEditing||top<view.top+6||form.bottom>view.bottom-6){
      scroller.scrollTop+=top-view.top-6;
    }
  }
  wrap.addEventListener('focusin',()=>{viewport();requestAnimationFrame(viewport)});
  window.visualViewport?.addEventListener('resize',viewport);window.visualViewport?.addEventListener('scroll',viewport);window.addEventListener('resize',viewport);
  window.__SETKA_SHEET_LAYOUT_V1__={version:'1.3.2',close,activate,getScroller};if(title()==='Сегодня')C.mountTodayPanoramaFlip(wrap.querySelector('#stBody'));sync();
})();
