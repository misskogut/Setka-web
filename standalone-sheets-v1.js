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

  // APP-140: presentation preferences only; canonical routes and icons remain unchanged.
  const dockKey='setka:dock-order:v1', middle=tabs.slice(1,-1).map(t=>t.key);
  let order=middle.slice();
  try{const saved=JSON.parse(localStorage.getItem(dockKey));if(Array.isArray(saved))order=[...new Set(saved.filter(k=>middle.includes(k)))];}catch(_){}
  const originalButtons=new Map([...nav.querySelectorAll('button[data-p]')].map(b=>[b.dataset.p,b]));
  const lane=document.createElement('div');lane.className='st-dock-lane';
  const deskKey='setka:desktop:v1';
  const desks=[{key:'cycle',label:'Цикл'},...tabs.filter(t=>t.key!=='me')];
  let desktop='cycle';
  try{const saved=localStorage.getItem(deskKey);if(desks.some(t=>t.key===saved))desktop=saved}catch(_){}
  function icon(t){
    if(t.key==='cycle')return C.desktopLotus();
    return '<svg viewBox="0 0 24 24" aria-hidden="true">'+t.icon+'</svg>';
  }
  function mountDesktop(body){
    if(!document.getElementById('setkaCycleBack'))return;
    const box=document.createElement('section');
    box.className='st-card st-desk';
    box.innerHTML='<h3>Мой рабочий стол</h3><div class="st-desk-top"><div class="st-desk-orbit" aria-hidden="true"><div class="st-desk-spin"><div class="st-desk-face"></div><div class="st-desk-face st-desk-back"></div></div></div><div class="st-desk-current" aria-live="polite"></div></div><div class="st-desk-options" role="group" aria-label="Оборот карточки"></div>';
    body.append(box);
    const front=box.querySelector('.st-desk-face'),rear=box.querySelector('.st-desk-back');
    const current=box.querySelector('.st-desk-current'),options=box.querySelector('.st-desk-options');
    // Reuse the same catalogue renderers without opening a pattern or recording a view.
    const R=window.SetkaPatternRegistryV1;
    const ids=R?.list().filter(t=>R.ready(t.id)).slice(0,6)||[];
    for(const {id} of ids){
      const canvas=document.createElement('canvas');canvas.width=canvas.height=110;
      try{R.render(canvas.getContext('2d'),110,110,R.defaults(id),110,true,id)}catch(_){continue}
      front.append(canvas);
    }
    if(!front.childElementCount)front.textContent='Сквиши';
    function select(key){
      desktop=key;
      try{localStorage.setItem(deskKey,key)}catch(_){}
      draw();
      options.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
    }
    function draw(){
      const t=desks.find(item=>item.key===desktop);
      rear.innerHTML=icon(t)+'<span>'+t.label+'</span>';
      current.innerHTML='<div>'+icon(t)+'</div><strong>'+t.label+'</strong>';
      if(desktop!=='cycle'){
        const reset=document.createElement('button');reset.type='button';reset.className='st-dock-remove';
        reset.textContent='×';reset.setAttribute('aria-label','Вернуть цикл на оборот');
        reset.onclick=()=>select('cycle');current.firstChild.append(reset);
      }
      options.replaceChildren();
      for(const item of desks){
        const b=document.createElement('button');b.type='button';
        b.innerHTML=icon(item)+item.label;b.setAttribute('aria-pressed',String(item===t));
        b.onclick=()=>select(item.key);options.append(b);
      }
    }
    draw();
  }

  // During a turn the existing sheet belongs to the reverse face. Never
  // duplicate forms, editors or account subscriptions for the desktop.
  let reverse=null,sheetResize=null;
  function prepareDesktop(back){
    if(document.body.hasAttribute('data-book')||reverse||desktop==='cycle')return;
    if(visible()&&page!==desktop)close('turn');
    reverse=desktop;
    back.dataset.desktop=reverse;
    back.setAttribute('aria-label',desks.find(t=>t.key===reverse).label);
    back.append(layer);
    if(!visible())activate(reverse);
    sync();
  }
  function restoreFront(back){
    if(!reverse)return;
    reverse=null;
    delete back.dataset.desktop;
    back.setAttribute('aria-label','Календарь-лотос ALMA');
    if(visible())close('turn');
    document.body.insertBefore(layer,backdrop);
    sync();
  }
  function renderDock(){
    lane.replaceChildren(...order.map(k=>originalButtons.get(k)));
    nav.replaceChildren(originalButtons.get('today'),lane,originalButtons.get('me'));
    window.SETKA_CYCLE_DOCK_ROTATION?.render(window.SETKA_CYCLE_DOCK_ROTATION.getAngle());
  }
  function persistDock(){try{localStorage.setItem(dockKey,JSON.stringify(order))}catch(_){}renderDock();queueSync()}
  function mountDockEditor(body){
    const editor=document.createElement('section');editor.className='st-card st-dock-editor';body.prepend(editor);
    const heading=document.createElement('h3');heading.textContent='Нижняя панель';
    const hint=document.createElement('p');hint.textContent='Сегодня и Я закреплены. Удерживай и перетаскивай значки между ними.';
    const row=document.createElement('div');row.className='st-dock-sample';
    const scroll=document.createElement('div');scroll.className='st-dock-scroll';
    const label=document.createElement('p');label.textContent='Добавить вкладку';
    const available=document.createElement('div');available.className='st-dock-edit-row';
    editor.append(heading,hint,row,label,available);

    function change(next){order=next;persistDock();draw()}
    function draw(){
      row.replaceChildren();scroll.replaceChildren();available.replaceChildren();
      for(const key of ['today',...order,'me']){
        const t=tabs.find(t=>t.key===key),item=document.createElement('div');
        item.className='st-dock-edit-item';item.dataset.key=key;item.innerHTML=icon(t)+t.label;if(key==='me')row.append(scroll);(middle.includes(key)?scroll:row).append(item);
        if(!middle.includes(key)){item.dataset.fixed='';continue}
        const remove=document.createElement('button');remove.type='button';remove.className='st-dock-remove';remove.textContent='×';remove.setAttribute('aria-label','Убрать '+t.label);remove.onclick=()=>change(order.filter(k=>k!==key));item.append(remove);
        item.tabIndex=0;item.setAttribute('aria-label',t.label+'. Стрелки влево и вправо меняют порядок');
        item.onkeydown=e=>{if(!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();const next=order.slice(),i=next.indexOf(key),j=i+(e.key==='ArrowLeft'?-1:1);if(j>=0&&j<next.length){[next[i],next[j]]=[next[j],next[i]];change(next);row.querySelector('[data-key="'+key+'"]')?.focus()}};
        let gesture=null,timer=0;
        item.onpointerdown=e=>{if(e.target.closest('button')||e.button!==0)return;item.setPointerCapture(e.pointerId);gesture={id:e.pointerId,x:e.clientX,y:e.clientY,ready:false};timer=setTimeout(()=>{if(!gesture)return;gesture.ready=true;item.dataset.dragging='';try{item.setPointerCapture(gesture.id)}catch(_){}},350)};
        item.onpointermove=e=>{if(!gesture||gesture.id!==e.pointerId)return;if(!gesture.ready&&Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)>8){clearTimeout(timer);gesture.swipe=true}
          if(gesture.swipe){scroll.scrollLeft+=gesture.x-e.clientX;gesture.x=e.clientX}
          else if(gesture.ready){const r=scroll.getBoundingClientRect();scroll.scrollLeft+=e.clientX<r.left+18?-6:e.clientX>r.right-18?6:0;item.style.transform='translateX('+(e.clientX-gesture.x)+'px)';item.style.pointerEvents='none';item.style.zIndex='1'}};
        function finish(e,cancel=false){clearTimeout(timer);const g=gesture;gesture=null;delete item.dataset.dragging;item.removeAttribute('style');if(!g?.ready||cancel)return;const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('.st-dock-edit-item[data-key]')?.dataset.key;if(!order.includes(target)||target===key)return;const next=order.filter(k=>k!==key);next.splice(order.indexOf(target),0,key);change(next)}
        item.onpointerup=e=>finish(e);item.onpointercancel=e=>finish(e,true);
      }
      for(const key of middle.filter(k=>!order.includes(k))){const t=tabs.find(t=>t.key===key),b=document.createElement('button');b.type='button';b.className='st-dock-edit-item st-dock-add';b.innerHTML=icon(t)+t.label;b.setAttribute('aria-label','Добавить '+t.label);b.onclick=()=>change([...order,key]);available.append(b)}
      label.hidden=!available.childElementCount;
    }
    draw();
  }
  renderDock();
  layer.setAttribute('role','region');
  const grip=document.createElement('button');grip.type='button';grip.id='st34SheetGrip';grip.className='st-sheet-grip';grip.setAttribute('aria-label','Свернуть карточку');grip.innerHTML='<span aria-hidden="true"></span>';layer.prepend(grip);
  const backdrop=document.createElement('button');backdrop.type='button';backdrop.id='st34SheetBackdrop';backdrop.className='hidden';backdrop.tabIndex=-1;backdrop.setAttribute('aria-label','Свернуть открытую карточку');document.body.appendChild(backdrop);

  function sync(){
    if(visible()){page=panelPage()||page;contentPage=page}
    const opened=visible();
    // On the reverse, only the selected root section is the desktop.
    // Other dock routes keep their ordinary sheet presentation.
    const desktopSurface=opened&&!!reverse&&page===reverse;
    const changed=layer.classList.contains('st-desktop-surface')!==desktopSurface;
    layer.classList.toggle('st-desktop-surface',desktopSurface);
    grip.hidden=desktopSurface;
    if(changed&&!desktopSurface)sheetResize?.refresh();
    layer.setAttribute('aria-hidden',String(!opened));backdrop.classList.toggle('hidden',!opened||!!reverse);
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
    if(reason==='back'&&layer.bookReturn?.())return;
    if(reverse&&reason!=='turn'){
      if(page!==reverse){activate(reverse);return}
      window.SETKA_CYCLE_LAB?.flip(false);return
    }
    saveDraft();savedRoute=window.SetkaStandaloneNavigationV34?.getCurrentPanel?.();
    C.recordEvent('nav',{page,action:'collapse',presentation:'bottom-sheet-v1'},false);
    nativeHide();
    if(S.getState()?.view==='library')window.SetkaStandaloneNavigationV34?.markPanel?.({kind:'library',page:S.getState().libraryPage||'all'});
    window.dispatchEvent(new CustomEvent('setka:sheet-presentation',{detail:{open:false,page,reason}}));sync();
  }
  C.hideLayer=function(){saveDraft();nativeHide();sync()};
  // One reversible section surface. Keep the original body and all its live draft nodes.

  // Presentation only. Static SVG, no canvas loop, network, or saved images.
  const panoramaStyle=document.createElement('style');
  panoramaStyle.textContent="\n/* My World: one read-only, lazily mounted artistic surface. */\nbody.setka-sheet-layout #st34Layer:has(.st-today-panorama-reverse:not([hidden])){background:#3d465f}\nbody.setka-sheet-layout #st34Layer:has(.st-today-panorama-reverse:not([hidden]))>.st-sheet-grip{position:absolute;top:0;left:0;right:0;z-index:7}\nbody.setka-sheet-layout #st34Layer>.st-wrap:has(>.st-today-panorama-reverse:not([hidden])){position:relative;isolation:isolate;overflow:hidden;padding:0;max-height:none;background:#3d465f}\nbody.setka-sheet-layout #st34Layer>.st-wrap:has(>.st-today-panorama-reverse:not([hidden]))>.st-today-header{position:relative;z-index:5;background:transparent;margin:34px 0 0;padding:0 18px 0;color:#fff}\nbody.setka-sheet-layout #st34Layer>.st-wrap:has(>.st-today-panorama-reverse:not([hidden]))>.st-today-header .st-title{color:#fff;text-shadow:0 1px 12px #15223780}\nbody.setka-sheet-layout #st34Layer>.st-wrap:has(>.st-today-panorama-reverse:not([hidden]))>.st-today-header :is(.st-today-tool,.st-section-flip,.st-back){background:#19283d30;border-color:#ffffff50;color:#fff}\nbody.setka-sheet-layout #st34Layer>.st-wrap:has(>.st-today-header)>.st-today-panorama-reverse:not([hidden]){position:absolute;inset:0;z-index:1;display:block;overflow:hidden;padding:0!important;min-height:0;min-width:0}\n.st-top.st-today-header .st-today-panorama-flip{width:29px;height:29px;margin-left:0;flex:0 0 29px}.st-today-panorama-flip svg{width:17px;height:17px}\n.st-my-world{position:relative;width:100%;height:100%;overflow:hidden;isolation:isolate;color:#fff;background:#3d465f;touch-action:pan-y}\n.st-world-art,.st-world-base,.st-world-terrain,.st-world-mood,.st-world-atmosphere,.st-world-shade,.st-world-stars,.st-world-lights{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}\n.st-world-art{isolation:isolate;overflow:hidden}\n.st-world-base{object-fit:fill;display:block}\n.st-world-terrain{overflow:hidden}\n.st-world-location{position:absolute;transform:translate(-50%,-50%);object-fit:fill;display:block;pointer-events:none;user-select:none}\n.st-world-art[data-skin=warm]{filter:saturate(.88) sepia(.13) brightness(1.025)}\n.st-world-art[data-skin=pearl]{filter:saturate(1.03)}\n.st-world-art[data-skin=quiet]{filter:saturate(.64) contrast(.95) brightness(1.04)}\n.st-world-art[data-skin=clear]{filter:saturate(1.12) contrast(1.06) hue-rotate(-8deg)}\n.st-world-mood{mix-blend-mode:soft-light;opacity:.63}\n.st-world-aurora{position:absolute;left:0;top:21%;width:100%;height:28%;opacity:.72;pointer-events:none;mix-blend-mode:screen}\n.st-world-atmosphere{background:radial-gradient(ellipse at 40% 54%,#f9e4d9ab 0%,transparent 56%);opacity:0;mix-blend-mode:screen}\n.st-world-shade{z-index:1;background:linear-gradient(180deg,#15213490 0%,#15213455 23%,transparent 39%,transparent 86%,#14202e35 100%)}\n.st-world-controls{position:absolute;z-index:4;top:80px;left:13px;right:13px;display:grid;gap:7px;text-shadow:0 1px 8px #17263c;color:white}\n.st-world-mode-row,.st-world-date-row{display:flex;justify-content:space-between;align-items:center;gap:6px;min-width:0}\n.st-world-periods{display:flex;gap:2px;padding:3px;border-radius:18px;background:#17243d38;border:1px solid #ffffff27}\n.st-world-periods button,.st-world-small{border:0;background:none;color:#fff;font:11px system-ui;white-space:nowrap;padding:5px 8px;border-radius:14px;cursor:pointer;touch-action:manipulation}\n.st-world-periods button[aria-pressed=true]{background:#ffffff2e;box-shadow:inset 0 0 0 1px #ffffff38}\n.st-world-small{border:1px solid #ffffff38;background:#18263d30}\n.st-world-skin{position:relative;color:#fff;font:11px system-ui;border:1px solid #ffffff38;border-radius:14px;background:#18263d30;padding:5px 5px;max-width:99px;color-scheme:dark}\n.st-world-date-picker{position:relative;display:flex;align-items:center;min-height:24px;font:12px system-ui;flex:1;min-width:0;color:white}\n.st-world-date-picker span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}\n.st-world-date-picker input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer}\n.st-world-nav{display:grid;grid-template-columns:22px repeat(7,minmax(0,1fr)) 22px;align-items:center;gap:1px;touch-action:pan-y}\n.st-world-nav[data-mode]:not([data-mode=day]){grid-template-columns:24px repeat(5,minmax(0,1fr)) 24px}\n.st-world-nav button{min-width:0;min-height:44px;border:0;background:transparent;color:#fff;display:grid;justify-items:center;align-content:center;gap:3px;font:10px system-ui;padding:1px 0;cursor:pointer;touch-action:manipulation}\n.st-world-nav button:disabled{opacity:.25}\n.st-world-nav b{display:grid;place-items:center;height:29px;min-width:29px;max-width:100%;padding:0 2px;box-sizing:border-box;border-radius:20px;font:13px system-ui}\n.st-world-nav[data-mode]:not([data-mode=day]) b{font-size:11px;min-width:36px}\n.st-world-nav button[aria-pressed=true] b{border:1px solid #fff;background:#ffffff24;box-shadow:0 0 11px #fff3}\n.st-world-nav i{height:3px;width:3px;border-radius:50%;background:transparent}\n.st-world-nav .has-data i{background:#fff;box-shadow:0 0 5px #fff}\n.st-world-point{position:absolute;z-index:3;display:grid;place-items:center;transform:translate(-50%,-50%);width:44px;height:44px;min-width:44px;padding:0;border:0;background:transparent;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}\n.st-world-point::before{content:\"\";width:7px;height:7px;border-radius:50%;background:#fff9e8;box-shadow:0 0 0 1px #fff9,0 0 9px 3px #ffedb986,0 1px 4px #182537a0}\n.st-world-point[aria-pressed=true]::before,.st-world-point:focus-visible::before{box-shadow:0 0 0 3px #fff5,0 0 12px 4px #fff3b8;transform:scale(1.15)}\n.st-world-point:focus-visible{outline:1px solid #fff8;border-radius:50%}\n.st-world-detail{position:absolute;top:calc(100% + 5px);left:2px;right:2px;z-index:6;max-height:min(170px,26dvh);display:flex;flex-direction:column;gap:4px;padding:9px 12px 10px;box-sizing:border-box;border:1px solid #ffffff4a;border-radius:15px;background:#202b42ed;box-shadow:0 7px 24px #12182938;overflow:hidden;text-shadow:none}\n.st-world-detail:not([hidden]){animation:st-world-reveal .18s ease-out}\n@keyframes st-world-reveal{from{opacity:0;transform:translateY(-7px)}to{opacity:1;transform:translateY(0)}}\n.st-world-detail[hidden]{display:none!important}\n.st-world-detail-head{display:flex;align-items:center;justify-content:space-between;gap:9px;flex:none}\n.st-world-detail-head strong{font:600 13px system-ui;color:#fff}\n.st-world-detail-head button{display:grid;place-items:center;flex:0 0 28px;height:28px;border:0;border-radius:50%;background:#ffffff12;color:#fff;font:18px system-ui;cursor:pointer}\n.st-world-detail-list{overflow-y:auto;min-height:0;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;touch-action:pan-y;display:grid;gap:0}\n.st-world-detail-row{display:grid;gap:3px;padding:6px 0;border-bottom:1px solid #ffffff14;overflow-wrap:anywhere}\n.st-world-detail-row:last-child{border-bottom:0}\n.st-world-detail-row b{font:500 12px system-ui;color:#fff}\n.st-world-detail-row time{font:10px system-ui;color:#cbd6e8}\n.st-world-detail-row p{font:12px/1.4 system-ui;margin:0;color:#edf1f8;white-space:pre-wrap}\n.st-world-empty{position:absolute;z-index:2;bottom:20px;left:16px;right:16px;text-align:center;font:11px system-ui;color:#fff;text-shadow:0 1px 6px #12233f;pointer-events:none}\n@media(max-height:610px){.st-world-controls{top:72px;gap:3px}.st-world-nav button{min-height:35px}.st-world-nav b{height:24px;min-width:24px}.st-world-periods button,.st-world-small{padding:4px 6px}}\n@media(prefers-reduced-motion:reduce){.st-world-detail:not([hidden]){animation:none}}\n";
  document.head.append(panoramaStyle);

  // Fixed geographic registry. Each asset is an independent, pre-painted scenic location.
  // Coordinates are percentages of the whole reverse surface; no stored per-day images.
  const worldAssetDir="world-art/";
  const worldLocations=Object.freeze({
    study:{label:"Учёба",x:24,y:47,w:43,h:16},
    work:{label:"Работа",x:76,y:47,w:43,h:16},
    trip:{label:"Поездка",x:50,y:57,w:45,h:15},
    walk:{label:"Прогулка",x:21,y:66,w:48,h:20},
    social:{label:"Общение",x:78,y:66,w:48,h:20},
    sport:{label:"Спорт",x:50,y:77,w:43,h:17},
    hobby:{label:"Хобби",x:22,y:88,w:49,h:21},
    rest:{label:"Отдых",x:77,y:88,w:49,h:21}
  });
  const worldMoodColors=Object.freeze({1:"#ff435f",2:"#ff9655",3:"#f4d45d",4:"#4fd39a",5:"#c45cff"});
  const worldKinds=["mood","state","event","note","session","pulse"];
  const worldModes=[["day","День"],["week","Неделя"],["month","Месяц"],["year","Год"]];
  const worldSkins=[["warm","Тёплый"],["pearl","Перламутр"],["quiet","Тишина"],["clear","Свежесть"]];
  let worldSkin="pearl",worldMode="day";
  const worldDay=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
  const worldDate=k=>new Date(k+"T12:00:00");
  function worldOffset(k,n){const d=worldDate(k);d.setDate(d.getDate()+n);return worldDay(d)}
  function worldStart(k,mode){const d=worldDate(k);if(mode==="week")d.setDate(d.getDate()-(d.getDay()+6)%7);if(mode==="month"||mode==="year")d.setDate(1);if(mode==="year")d.setMonth(0);return worldDay(d)}
  function worldStep(k,mode,n){const d=worldDate(worldStart(k,mode));if(mode==="year")d.setFullYear(d.getFullYear()+n);else if(mode==="month")d.setMonth(d.getMonth()+n);else d.setDate(d.getDate()+n*(mode==="week"?7:1));return worldDay(d)}
  function worldRange(k,mode,today){const start=worldStart(k,mode),end=worldOffset(worldStep(start,mode,1),-1);return {start,end:end>today?today:end}}
  function worldRangeLabel(r,mode){const d=worldDate(r.start),e=worldDate(r.end),fmt=(x,opts)=>x.toLocaleDateString("ru-RU",opts);if(mode==="day")return fmt(d,{weekday:"long",day:"numeric",month:"long"});if(mode==="week")return fmt(d,{day:"numeric",month:"short"})+" — "+fmt(e,{day:"numeric",month:"short"});if(mode==="month")return fmt(d,{month:"long",year:"numeric"});return String(d.getFullYear())+" год"}
  const worldEventKey=e=>String(e.key||e.label||"other");
  function worldSleep(e){return /^(sleep|сон|сновидение)$/i.test(worldEventKey(e))||/^сон$/i.test(String(e.label||e.title||"").trim())}
  function worldSummary(days,range){
    const out={moods:[],states:[],events:[],notes:0,played:false,pulse:false,active:false};
    for(const [k,d] of [...days.entries()].sort((a,b)=>a[0].localeCompare(b[0]))){
      if(k<range.start||k>range.end)continue;
      out.moods.push(...(d.moods||[]).filter(v=>worldMoodColors[v]));
      out.states.push(...(d.states||[]));out.events.push(...(d.events||[]).filter(e=>!worldSleep(e)));
      out.notes+=Number(d.notes)||0;out.played||=Boolean(d.played);out.pulse||=Boolean(d.pulse);
    }
    out.active=Boolean(out.moods.length||out.states.length||out.events.length||out.notes||out.played||out.pulse);
    return out
  }
  function worldGroups(events){const g=new Map();for(const e of events){const k=worldEventKey(e);g.set(k,(g.get(k)||0)+1)}return g}
  function worldMoodGradient(moods){
    if(!moods.length)return "transparent";
    // Preserve temporal order without generating hundreds of color stops.
    const seq=moods.length>14?Array.from({length:14},(_,i)=>moods[Math.round(i*(moods.length-1)/13)]):moods;
    if(seq.length===1)return "linear-gradient(150deg,"+worldMoodColors[seq[0]]+" 0%,transparent 92%)";
    return "linear-gradient(115deg,"+seq.map((v,i)=>worldMoodColors[v]+" "+Math.round(i/(seq.length-1)*100)+"%").join(",")+")"
  }
  const worldDemoDays=day=>new Map([[day,{moods:[2,3,4,5],states:[{name:"Внутреннее спокойствие",intensity:6},{name:"Вдохновение",intensity:5}],events:["work","walk","social","hobby","rest"].map(key=>({key,label:worldLocations[key].label})),notes:3,played:true,pulse:false}]]);
  const worldDemoDetails=day=>({mood:[{title:"Плохо",time:"09:00",day},{title:"Нейтрально",time:"12:00",day},{title:"Хорошо",time:"16:00",day},{title:"Отлично",time:"19:00",day}],state:[{title:"Внутреннее спокойствие",detail:"6/10",day},{title:"Вдохновение",detail:"5/10",day}],event:["work","walk","social","hobby","rest"].map(key=>({key,title:worldLocations[key].label,day})),note:[{title:"Заметка",detail:"Пример: появилась новая идея.",day},{title:"Заметка",detail:"Пример: запомнился этот вечер.",day},{title:"Заметка",detail:"Пример: мысль о будущем.",day}],session:[{title:"Пример сессии",detail:"2 мин",day}],pulse:[]});
  function worldNode(tag,cls,text){const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el}
  function worldButton(text,cls,action){const el=worldNode("button",cls,text);el.type="button";el.onclick=action;return el}
  function worldImage(key,cls){const img=worldNode("img",cls);img.alt="";img.draggable=false;img.decoding="async";img.src=new URL(worldAssetDir+"world-"+key+".webp",document.baseURI).href;return img}
  function mountPanorama(parent,selectedDay){
    const root=worldNode("section","st-my-world");root.setAttribute("aria-label","Мой мир");parent.append(root);
    let today=worldDay(new Date()),day=selectedDay&&selectedDay<=today?selectedDay:today,mode=worldMode,skin=worldSkin,demo=false,days=C.dayPanoramaDays?.()||new Map(),range,summary,active=null,detailCache=null;
    const art=worldNode("div","st-world-art"),base=worldImage("base","st-world-base"),terrain=worldNode("div","st-world-terrain"),mood=worldNode("div","st-world-mood"),atmosphere=worldNode("div","st-world-atmosphere"),aurora=worldNode("div","st-world-aurora"),lights=worldNode("div","st-world-lights");
    art.append(base,terrain,mood,aurora,atmosphere,lights);root.append(art,worldNode("div","st-world-shade"));
    const points=worldNode("div","st-world-points");points.style.cssText="position:absolute;inset:0;z-index:3;pointer-events:none";root.append(points);
    const controls=worldNode("div","st-world-controls");root.append(controls);
    const modeRow=worldNode("div","st-world-mode-row"),periods=worldNode("div","st-world-periods");modeRow.append(periods);
    const modeButtons=new Map();for(const [k,label] of worldModes){const b=worldButton(label,"",()=>{if(mode!==k){mode=k;worldMode=k;draw()}});modeButtons.set(k,b);periods.append(b)}
    const skinSelect=worldNode("select","st-world-skin");skinSelect.setAttribute("aria-label","Оформление мира");for(const [k,label] of worldSkins){const opt=worldNode("option","",label);opt.value=k;skinSelect.append(opt)}skinSelect.value=skin;skinSelect.onchange=()=>{if(worldSkins.some(x=>x[0]===skinSelect.value)){skin=skinSelect.value;worldSkin=skin;art.dataset.skin=skin}};modeRow.append(skinSelect);controls.append(modeRow);
    const dateRow=worldNode("div","st-world-date-row"),picker=worldNode("label","st-world-date-picker"),dateText=worldNode("span"),input=worldNode("input");input.type="date";input.max=today;input.setAttribute("aria-label","Выбрать дату");picker.append(dateText,input);
    const example=worldButton("Пример","st-world-small",()=>{demo=!demo;draw()});dateRow.append(picker,example);controls.append(dateRow);
    const nav=worldNode("div","st-world-nav");nav.setAttribute("aria-label","Календарь мира");controls.append(nav);
    const panel=worldNode("section","st-world-detail");panel.hidden=true;panel.setAttribute("role","region");panel.setAttribute("aria-label","Отметки локации");const head=worldNode("div","st-world-detail-head"),heading=worldNode("strong"),close=worldButton("×","",()=>hideDetails());close.setAttribute("aria-label","Закрыть отметки");head.append(heading,close);const list=worldNode("div","st-world-detail-list");panel.append(head,list);controls.append(panel);
    const empty=worldNode("div","st-world-empty","В этом периоде пока нет отметок для мира");empty.hidden=true;root.append(empty);
    function hideDetails(){if(active)active.setAttribute("aria-pressed","false");active=null;panel.hidden=true;list.replaceChildren()}
    function getDetails(){if(!detailCache)detailCache=demo?worldDemoDetails(day):C.dayPanoramaDetails?.(range.start,range.end)||{};return detailCache}
    function openDetails(b,label,kind,key){
      if(active===b){hideDetails();return}hideDetails();
      const d=getDetails();let rows=d[kind]||[];
      if(kind==="event"){rows=rows.filter(x=>!worldSleep(x));rows=key==="other"?rows.filter(x=>!worldLocations[worldEventKey(x)]):rows.filter(x=>worldEventKey(x)===key)}
      if(!rows.length)return;
      active=b;active.setAttribute("aria-pressed","true");heading.textContent=label+" · "+rows.length;panel.hidden=false;
      for(const item of rows){const row=worldNode("div","st-world-detail-row"),title=worldNode("b","",item.title||label);if(/^#[0-9a-f]{6}$/i.test(item.color||""))title.style.color=item.color;row.append(title);
        const stamp=[mode!=="day"&&item.day?worldDate(item.day).toLocaleDateString("ru-RU",{day:"numeric",month:"short"}):"",item.time||""].filter(Boolean).join(" · ");if(stamp)row.append(worldNode("time","",stamp));if(item.detail)row.append(worldNode("p","",item.detail));list.append(row)}
    }
    function point(x,y,label,kind,key,count){if(!count)return;const b=worldButton("","st-world-point",e=>{e.stopPropagation();openDetails(b,label,kind,key)});b.style.left=x+"%";b.style.top=y+"%";b.style.pointerEvents="auto";b.setAttribute("aria-label",label+(typeof count==="number"?": "+count:""));b.setAttribute("aria-pressed","false");b.title=label;points.append(b)}
    function drawCalendar(){
      for(const [k,b] of modeButtons)b.setAttribute("aria-pressed",String(mode===k));input.value=day;
      dateText.textContent=demo?"Пример · вымышленные отметки":worldRangeLabel(range,mode);example.textContent=demo?"Мои отметки":"Пример";example.setAttribute("aria-pressed",String(demo));
      nav.dataset.mode=mode;nav.replaceChildren();
      const prev=worldButton("‹","",()=>select(worldStep(day,mode,-1)));prev.setAttribute("aria-label","Предыдущий период");nav.append(prev);
      const steps=mode==="day"?3:2,anchor=worldStart(day,mode);
      for(let i=-steps;i<=steps;i++){
        const k=worldStep(anchor,mode,i),d=worldDate(k),b=worldButton("","",()=>select(k));b.disabled=k>today;b.setAttribute("aria-pressed",String(k===anchor));
        const r=worldRange(k,mode,today);b.setAttribute("aria-label",worldRangeLabel(r,mode));b.classList.toggle("has-data",!b.disabled&&worldSummary(days,r).active);
        const top=mode==="day"?d.toLocaleDateString("ru-RU",{weekday:"short"}):mode==="week"?"Нед.":mode==="month"?String(d.getFullYear()).slice(-2):"";
        const num=mode==="day"?String(d.getDate()):mode==="week"?d.toLocaleDateString("ru-RU",{day:"numeric",month:"numeric"}):mode==="month"?d.toLocaleDateString("ru-RU",{month:"short"}).replace(".",""):String(d.getFullYear());
        b.append(worldNode("span","",top),worldNode("b","",num),worldNode("i"));nav.append(b)
      }
      const nextKey=worldStep(day,mode,1),next=worldButton("›","",()=>select(nextKey));next.disabled=nextKey>today;next.setAttribute("aria-label","Следующий период");nav.append(next)
    }
    function drawArt(){
      art.dataset.skin=skin;terrain.replaceChildren();points.replaceChildren();lights.replaceChildren();
      mood.style.background=worldMoodGradient(summary.moods);
      const groups=worldGroups(summary.events);
      for(const [key,loc] of Object.entries(worldLocations)){
        const count=groups.get(key)||0;if(!count)continue;
        const img=worldImage(key,"st-world-location");img.style.left=loc.x+"%";img.style.top=loc.y+"%";img.style.width=loc.w+"%";img.style.height=loc.h+"%";terrain.append(img);
        // More observations enrich existing places with subtle light, never duplicate buildings.
        if(count>1){const light=worldNode("span");light.style.cssText="position:absolute;left:"+(loc.x+3)+"%;top:"+(loc.y+1)+"%;width:"+Math.min(22,7+Math.log2(count)*3)+"px;height:"+Math.min(22,7+Math.log2(count)*3)+"px;transform:translate(-50%,-50%);border-radius:50%;background:radial-gradient(circle,#ffe0a560,transparent 70%);mix-blend-mode:screen";lights.append(light)}
        point(loc.x,loc.y-loc.h*.34,loc.label,"event",key,count)
      }
      const unknown=summary.events.filter(e=>!worldLocations[worldEventKey(e)]).length;point(48,67,"Другие события","event","other",unknown);
      // Sky palette is independent of the terrain. Green and violet glow in daylight.
      const green=summary.moods.includes(4),violet=summary.moods.includes(5);
      aurora.innerHTML=green||violet?'<svg viewBox="0 0 400 180" preserveAspectRatio="none" width="100%" height="100%" aria-hidden="true"><defs><linearGradient id="stWorldAurora"><stop stop-color="'+(green?"#8ae8c6":"#c7a3ff")+'" stop-opacity="0"/><stop offset=".43" stop-color="'+(green?"#a5f9de":"#e4c5ff")+'" stop-opacity=".6"/><stop offset=".76" stop-color="'+(violet?"#d9afff":"#b5f4e1")+'" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><filter id="stWorldBlur"><feGaussianBlur stdDeviation="8"/></filter></defs><g fill="none" stroke="url(#stWorldAurora)" filter="url(#stWorldBlur)"><path d="M-40 110C40 10 84 142 171 65S300 10 445 65" stroke-width="24"/><path d="M-40 137C50 35 100 164 189 85S322 32 445 84" stroke-width="10"/></g></svg>':"";
      const words=summary.states.map(x=>x.name||"").join(" ").toLowerCase(),intensities=summary.states.map(x=>x.intensity).filter(Number.isFinite),strength=intensities.length?Math.max(...intensities)/10:.35;
      const fog=/туман|устал|сонлив|слабост/.test(words),clear=/ясност|бодрост|спокой|вдохнов/.test(words),wind=/напряж|тревог|стресс|раздраж/.test(words);
      atmosphere.style.background=[fog?"radial-gradient(ellipse at 45% 55%,#e9e4e4ac 0%,transparent 60%)":"",clear?"radial-gradient(ellipse at 72% 39%,#fff4d078 0%,transparent 46%)":"",wind?"linear-gradient(165deg,transparent 35%,#d6d5f143 47%,transparent 61%)":""].filter(Boolean).join(",")||"radial-gradient(ellipse at 40% 54%,#f9e4d970 0%,transparent 56%)";
      atmosphere.style.opacity=summary.states.length?String(.25+Math.min(1,strength)*.48):"0";
      point(72,34,"Настроение","mood",null,summary.moods.length);point(45,40,"Состояния","state",null,summary.states.length);
      // A decorative constellation; links imply no semantic relation between notes.
      if(summary.notes){const stars=[[23,35],[17,31],[29,30],[13,36],[32,37],[24,28],[35,32],[9,30],[18,39],[31,26],[37,35],[12,25]],n=Math.min(stars.length,summary.notes);for(let i=0;i<n;i++){const [x,y]=stars[i],dot=worldNode("span");dot.style.cssText="position:absolute;left:"+x+"%;top:"+y+"%;width:3px;height:3px;border-radius:50%;background:#fff8de;box-shadow:0 0 7px 2px #f7dbb880;transform:translate(-50%,-50%)";lights.append(dot)}point(23,35,"Заметки","note",null,summary.notes)}
      if(summary.played||summary.pulse){const glow=worldNode("span");glow.style.cssText="position:absolute;left:50%;top:94%;width:25%;height:7%;transform:translate(-50%,-50%);border-radius:50%;background:radial-gradient(ellipse,#dbc6ff55,transparent 70%);mix-blend-mode:screen";lights.append(glow)}
      point(48,92,"Сквиши","session",null,summary.played);point(60,84,"Пульс","pulse",null,summary.pulse);
      empty.hidden=summary.active;
    }
    function draw(){hideDetails();detailCache=null;days=demo?worldDemoDays(day):C.dayPanoramaDays?.()||new Map();range=worldRange(day,mode,today);summary=worldSummary(days,range);drawCalendar();drawArt()}
    function select(k){if(!/^\d{4}-\d{2}-\d{2}$/.test(k)||k>today||!Number.isFinite(+worldDate(k)))return;day=k;demo=false;draw()}
    input.onchange=()=>select(input.value);
    let gesture=null,suppress=false;nav.addEventListener("pointerdown",e=>{gesture={x:e.clientX,y:e.clientY,id:e.pointerId}});nav.addEventListener("pointercancel",()=>gesture=null);nav.addEventListener("pointerup",e=>{const g=gesture;gesture=null;if(g?.id===e.pointerId&&Math.abs(e.clientX-g.x)>40&&Math.abs(e.clientX-g.x)>1.5*Math.abs(e.clientY-g.y)){suppress=true;select(worldStep(day,mode,e.clientX<g.x?1:-1));setTimeout(()=>suppress=false,350)}});nav.addEventListener("click",e=>{if(suppress){e.preventDefault();e.stopImmediatePropagation()}},true);
    root.addEventListener("click",e=>{if(!e.target.closest(".st-world-controls,.st-world-point"))hideDetails()});root.addEventListener("keydown",e=>{if(e.key==="Escape")hideDetails()});
    draw();
  }

  const flipSections=new Set(["Сегодня","Заметки","Пульс","Состояния","События"]);
  function mountFlip(screenTitle,front){
    if(!flipSections.has(screenTitle)||!front)return;
    const header=wrap.querySelector(".st-top");if(!header)return;const isToday=screenTitle==="Сегодня";
    if(isToday){const old=header.querySelector(".st-today-panorama-flip");if(old){const tools=header.querySelector("#stTodayTools");if(tools&&old.parentElement!==tools)tools.prepend(old);return}}
    const toggle=document.createElement("button");toggle.type="button";toggle.className="st-section-flip"+(isToday?" st-today-panorama-flip":"");toggle.setAttribute("aria-label",isToday?"Перевернуть карточку: Мой мир":"Перевернуть карточку: аналитика");if(isToday)toggle.title="Мой мир";toggle.setAttribute("aria-pressed","false");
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
        flipped=!flipped;front.classList.toggle("st-section-front-hidden",flipped);reverse.hidden=!flipped;if(copy)copy.hidden=flipped;toggle.setAttribute("aria-pressed",String(flipped));toggle.setAttribute("aria-label",flipped?"Вернуть лицевую сторону":isToday?"Перевернуть карточку: Мой мир":"Перевернуть карточку: аналитика");if(isToday){if(flipped)reverse.scrollTop=0;else front.scrollTop=scroll}else wrap.scrollTop=flipped?0:scroll;
        if(isToday&&flipped)window.dispatchEvent(new CustomEvent("setka:metabook-discovery",{detail:{id:"world"}}));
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
    if(screenTitle==="Я"){mountDockEditor(body);mountDesktop(body)}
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
    if(visible()&&page!==key&&layer.bookPark)layer.bookPark(page,wrap);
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
    e.preventDefault();e.stopImmediatePropagation();
    if(!nav.dispatchEvent(new CustomEvent('setka:before-dock',{cancelable:true,detail:button})))return;
    activate(button.dataset.p);
  },true);
  grip.onclick=()=>close('handle');backdrop.onclick=()=>close('outside');
  sheetResize=window.SetkaPanelResizeV1?.attach(layer,{handle:grip,minHeight:160,enabled:()=>!layer.classList.contains('st-desktop-surface')});
  // WebKit can omit the compatibility click after the resize handle
  // captures a touch. Dispatch one tap, never a second click or a drag.
  let gripTouch=null;
  grip.addEventListener('touchstart',e=>{
    gripTouch=e.touches.length===1?e.touches[0]:null;
  },{passive:true});
  grip.addEventListener('touchmove',e=>{
    const p=e.touches[0];
    if(gripTouch&&(!p||Math.hypot(p.clientX-gripTouch.clientX,p.clientY-gripTouch.clientY)>=4))gripTouch=null;
  },{passive:true});
  grip.addEventListener('touchcancel',()=>gripTouch=null);
  grip.addEventListener('touchend',e=>{
    const tap=gripTouch;gripTouch=null;
    if(grip.hidden||!tap||e.touches.length||!e.cancelable)return;
    e.preventDefault();grip.click();
  },{passive:false});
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
  window.__SETKA_SHEET_LAYOUT_V1__={version:'1.4.2',close,activate,getScroller,prepareDesktop,restoreFront};if(title()==='Сегодня')C.mountTodayPanoramaFlip(wrap.querySelector('#stBody'));sync();
})();
