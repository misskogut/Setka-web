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
    {key:'symptoms',label:'Состояния',icon:'<path d="m12 3 8 9-8 9-8-9Z"></path>',open:()=>C.showSymptoms()},
    {key:'me',label:'Я',icon:'<circle cx="12" cy="8" r="4"></circle><path d="M5 21v-2a7 7 0 0 1 14 0v2"></path>',open:()=>C.showMe()}
  ];
  const pageByTitle={'Сегодня':'today','Заметки':'notes','Записать мысль':'notes','Пульс':'pulse','Состояния':'symptoms','Симптомы':'symptoms','Я':'me'};
  function panelPage(screenTitle=title(),kicker=wrap.querySelector('.st-kicker')?.textContent){return pageByTitle[screenTitle]||(['ПЕРЕД СЕССИЕЙ','ОЦЕНКА ПОСЛЕ','ГОТОВО'].includes(kicker)?'today':null)}
  const visible=()=>!layer.classList.contains('hidden');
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
  const dockStyle=document.createElement('style');dockStyle.textContent=`
  body.setka-sheet-layout #st34Nav{grid-template-columns: minmax(52px,1fr) minmax(0,4fr) minmax(52px,1fr)}
  #st34Nav .st-dock-lane{display:flex;min-width:0;overflow-x:auto;scrollbar-width:none;touch-action:pan-x;overscroll-behavior-x:contain}
  #st34Nav .st-dock-lane::-webkit-scrollbar{display:none}
  #st34Nav .st-dock-lane button{flex:1 0 62px}
  .st-dock-editor{padding:12px;color:#fff}
  .st-dock-editor h3{margin:0 0 8px;font-size:15px}
  .st-dock-editor p{font-size:11px;color:#aaa;margin:8px 0}
  .st-dock-edit-row{display:flex;gap:5px;overflow-x:auto;padding:8px 0;align-items:center}
  .st-dock-edit-item{position:relative;flex:0 0 60px;text-align:center;border:1px solid #555;border-radius:16px;padding:12px 2px 6px;font-size:9px;user-select:none;touch-action:none}
  .st-dock-edit-item svg{width:22px;height:22px;display:block;margin:0 auto 5px;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}
  .st-dock-edit-item button{color:white;background:#222;border:1px solid #777;border-radius:50%;width:24px;height:24px;padding:0}
  .st-dock-edit-item .st-dock-remove{position:absolute;right:0;top:0;width:19px;height:19px}
  .st-dock-edit-item[data-dragging]{opacity:.5;outline:1px solid white;touch-action:none}
  .st-dock-edit-item[data-fixed]{opacity:.7}
  .st-dock-edit-item.st-dock-add{background:transparent;color:white;cursor:pointer}
  `;document.head.append(dockStyle);
  function renderDock(){
    lane.replaceChildren(...order.map(k=>originalButtons.get(k)));
    nav.replaceChildren(originalButtons.get('today'),lane,originalButtons.get('me'));
  }
  function persistDock(){try{localStorage.setItem(dockKey,JSON.stringify(order))}catch(_){}renderDock();queueSync()}
  function mountDockEditor(body){
    const editor=document.createElement('section');editor.className='st-card st-dock-editor';body.prepend(editor);
    const heading=document.createElement('h3');heading.textContent='Нижняя панель';
    const hint=document.createElement('p');hint.textContent='Сегодня и Я закреплены. Удерживай значок, чтобы переместить его.';
    const row=document.createElement('div');row.className='st-dock-edit-row';
    const label=document.createElement('p');label.textContent='Добавить вкладку';
    const available=document.createElement('div');available.className='st-dock-edit-row';
    editor.append(heading,hint,row,label,available);
    function icon(t){return '<svg viewBox="0 0 24 24" aria-hidden="true">'+t.icon+'</svg>'}
    function change(next){order=next;persistDock();draw()}
    function draw(){
      row.replaceChildren();available.replaceChildren();
      for(const key of ['today',...order,'me']){
        const t=tabs.find(t=>t.key===key),item=document.createElement('div');
        item.className='st-dock-edit-item';item.dataset.key=key;item.innerHTML=icon(t)+t.label;row.append(item);
        if(!middle.includes(key)){item.dataset.fixed='';continue}
        const remove=document.createElement('button');remove.type='button';remove.className='st-dock-remove';remove.textContent='×';remove.setAttribute('aria-label','Убрать '+t.label);remove.onclick=()=>change(order.filter(k=>k!==key));item.append(remove);
        item.tabIndex=0;item.setAttribute('aria-label',t.label+'. Стрелки влево и вправо меняют порядок');
        item.onkeydown=e=>{if(!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();const next=order.slice(),i=next.indexOf(key),j=i+(e.key==='ArrowLeft'?-1:1);if(j>=0&&j<next.length){[next[i],next[j]]=[next[j],next[i]];change(next);row.querySelector('[data-key="'+key+'"]')?.focus()}};
        let gesture=null,timer=0;
        item.onpointerdown=e=>{if(e.target.closest('button')||e.button!==0)return;gesture={id:e.pointerId,x:e.clientX,y:e.clientY,ready:false};timer=setTimeout(()=>{if(!gesture)return;gesture.ready=true;item.dataset.dragging='';try{item.setPointerCapture(gesture.id)}catch(_){}},350)};
        item.onpointermove=e=>{if(!gesture||gesture.id!==e.pointerId)return;if(!gesture.ready&&Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)>8){clearTimeout(timer);gesture=null}};
        function finish(e,cancel=false){clearTimeout(timer);const g=gesture;gesture=null;delete item.dataset.dragging;if(!g?.ready||cancel)return;const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('.st-dock-edit-item[data-key]')?.dataset.key;if(!order.includes(target)||target===key)return;const next=order.filter(k=>k!==key);next.splice(order.indexOf(target),0,key);change(next)}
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
  const nativeScreen=C.screen.bind(C);
  C.screen=function(screenTitle,copy='',kicker='SETKA',back){
    const rootBack=back===C.showPatterns||(fromDock&&pageByTitle[screenTitle]===page);
    const body=nativeScreen(screenTitle,copy,kicker,rootBack?()=>close('back'):back);
    if(screenTitle==='Я')mountDockEditor(body);
    page=panelPage(screenTitle,kicker)||page;contentPage=page;wrap.scrollTop=0;savedRoute=null;sync();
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
  window.addEventListener('setka:standalone-event',e=>{
    if(e.detail?.type==='note_create'){
      const editor=wrap.querySelector('textarea');if(editor&&!wrap.querySelector('.st-note-editor-inline'))savedComposers.add(editor);
      drafts.delete('notes');contentPage=null;
    }
  });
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
    const form=keyboardForm.getBoundingClientRect(),view=wrap.getBoundingClientRect();
    const header=keyboardForm.closest('.st34-note-card')?.querySelector('.st34-note-header')?.getBoundingClientRect();
    // Include the original date when space permits; always prioritize the
    // editable text and its Save/Cancel row, not the replay preview.
    const top=header&&form.bottom-header.top<=view.height-12?header.top:form.top;
    if(!wasEditing||top<view.top+6||form.bottom>view.bottom-6){
      wrap.scrollTop+=top-view.top-6;
    }
  }
  wrap.addEventListener('focusin',()=>{viewport();requestAnimationFrame(viewport)});
  window.visualViewport?.addEventListener('resize',viewport);window.visualViewport?.addEventListener('scroll',viewport);window.addEventListener('resize',viewport);
  window.__SETKA_SHEET_LAYOUT_V1__={version:'1.3.0',close,activate};sync();
})();
