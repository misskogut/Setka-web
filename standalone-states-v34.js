(() => {
  "use strict";
  const C=window.SetkaStandaloneV34;
  if(!C)return;

  const PRESETS=["Внутреннее спокойствие","Радость","Вдохновение","Ясность мышления","Концентрация","Энергия","Расслабление","Качество сна","Внутреннее напряжение","Стресс","Усталость","Трудно заснуть","Головная боль","Туман в голове","Усталость глаз","Раздражительность"];
  const esc=C.esc,dt=C.dt;
  let currentRange=30;
  let expandedStateId=null;

  const style=document.createElement("style");
  style.textContent=`
    .st34-state-card{border:1px solid rgba(255,255,255,.15);border-radius:24px;background:#080808;padding:17px;margin:12px 0;overflow:hidden}
    .st34-state-head{display:flex;align-items:flex-start;gap:12px}.st34-state-name{font-size:18px;font-weight:650;line-height:1.2}.st34-state-last{font-size:10px;color:rgba(255,255,255,.4);margin-top:5px}.st34-state-now{margin-left:auto;font-size:25px;font-weight:650;white-space:nowrap}
    .st34-state-actions{display:grid;grid-template-columns:1.45fr 1fr;gap:8px;margin-top:14px}.st34-state-actions button{height:43px;border-radius:22px;font-size:12px}.st34-mark-btn{border:0;background:#fff;color:#000;font-weight:650}.st34-details-btn{border:1px solid rgba(255,255,255,.22);background:transparent;color:#fff}
    .st34-mark-editor{display:none;margin-top:13px;padding:13px 2px 2px;border-top:1px solid rgba(255,255,255,.09)}.st34-mark-editor.open{display:block}.st34-mark-value{font-size:24px;font-weight:650;text-align:center;margin-bottom:8px}.st34-mark-editor input{width:100%}.st34-mark-save{width:100%;height:42px;border:0;border-radius:21px;background:#fff;color:#000;font-weight:650;font-size:13px;margin-top:9px}
    .st34-state-details{display:none;margin-top:13px;padding-top:13px;border-top:1px solid rgba(255,255,255,.09)}.st34-state-details.open{display:block}
    .st34-states-periods{display:flex;gap:7px;margin:0 0 12px}.st34-states-periods button{height:34px;padding:0 13px;border:1px solid rgba(255,255,255,.18);border-radius:18px;background:#050505;color:rgba(255,255,255,.58);font-size:10px}.st34-states-periods button.active{background:#fff;color:#000;border-color:#fff}
    .st34-state-summary{padding:13px 14px;border:1px solid rgba(255,255,255,.09);border-radius:17px;background:#050505}.st34-state-summary strong{display:block;font-size:13px}.st34-state-summary span{display:block;margin-top:5px;font-size:11px;line-height:1.45;color:rgba(255,255,255,.48)}
    .st34-state-graph{display:block;width:100%;height:135px;margin-top:12px;border:1px solid rgba(255,255,255,.09);border-radius:17px;background:#040404}
    .st34-setka-observation{margin-top:12px;padding:14px;border:1px solid rgba(255,255,255,.12);border-radius:18px}.st34-setka-observation .eyebrow{font-size:9px;letter-spacing:.11em;color:rgba(255,255,255,.35)}.st34-setka-observation strong{display:block;font-size:14px;margin-top:6px}.st34-setka-observation p{margin:5px 0 0;font-size:11px;line-height:1.45;color:rgba(255,255,255,.5)}
    .st34-add-wrap{margin-top:22px;padding-top:17px;border-top:1px solid rgba(255,255,255,.08)}.st34-add-hint{font-size:10px;color:rgba(255,255,255,.34);margin:0 2px 9px}
    .st34-add-state{width:100%;height:50px;border:1px solid rgba(255,255,255,.22);border-radius:25px;background:#080808;color:#fff;font-size:14px}
    .st34-state-picker{display:none;border:1px solid rgba(255,255,255,.13);border-radius:22px;padding:14px;margin:10px 0 4px;background:#070707}.st34-state-picker.open{display:block}
    .st34-state-preset-row{display:flex;gap:7px;flex-wrap:wrap;margin-bottom:12px}.st34-state-preset{min-height:36px;padding:0 12px;border:1px solid rgba(255,255,255,.18);border-radius:18px;background:#050505;color:#fff;font-size:11px}
    .st34-state-custom{display:flex;gap:8px}.st34-state-custom input{flex:1;min-width:0;border:1px solid rgba(255,255,255,.2);border-radius:17px;background:#050505;color:#fff;padding:0 13px;height:44px;font-size:13px;outline:none}.st34-state-custom button{width:92px;border:1px solid rgba(255,255,255,.22);border-radius:17px;background:#0a0a0a;color:#fff;font-size:12px}
    .st34-state-empty{padding:28px 14px;text-align:center;border:1px solid rgba(255,255,255,.1);border-radius:22px;color:rgba(255,255,255,.42);font-size:12px;line-height:1.5}
    .st34-states-sync{font-size:11px;line-height:1.5;color:rgba(255,255,255,.55);padding:9px 2px 13px;display:flex;align-items:center;gap:12px;justify-content:space-between}
    .st34-states-sync button{flex:0 0 auto;border:1px solid rgba(255,255,255,.22);color:#fff;background:#090909;padding:9px 12px;border-radius:18px;font-size:11px;min-height:38px}
    .st34-states-sync button:disabled{opacity:.5}
    .st34-note-state-picker{margin:8px 0}.st34-note-state-add{background:transparent;color:#aaa;border:1px dashed rgba(255,255,255,.23);border-radius:18px;min-height:35px;padding:7px 12px;font-size:12px;text-align:left}
    .st34-note-state-panel{border:1px solid rgba(255,255,255,.12);border-radius:18px;padding:12px;margin-top:9px;background:#0c0c0c}.st34-note-state-panel[hidden],.st34-note-state-intensity[hidden],.st34-state-note-field[hidden]{display:none!important}
    .st34-note-state-panel .st34-state-preset[aria-pressed=true]{background:#ddd;color:#111;border-color:#ddd}.st34-note-state-intensity{display:grid;gap:8px;text-align:center}.st34-note-state-intensity input{width:100%;min-width:0}.st34-note-state-apply{min-height:38px;border:1px solid #444;border-radius:18px;color:#eee;background:#222}
    .st34-note-state-chips{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.st34-note-state-chips:empty{display:none}.st34-note-state-chip{display:inline-flex;align-items:center;gap:6px;color:#ddd;border:1px solid rgba(255,255,255,.19);border-radius:16px;padding:6px 10px;font-size:11px;line-height:1.4}.st34-note-state-chip button{border:0;background:transparent;color:#aaa;padding:0 2px;font-size:17px;line-height:1}
    .st34-state-note-toggle{display:block;margin:12px 0 4px;background:none;border:1px dashed rgba(255,255,255,.22);border-radius:18px;color:#aaa;padding:8px 13px;font-size:12px}.st34-state-note-field{margin-top:10px;display:grid;gap:6px}.st34-state-note-field textarea{width:100%;box-sizing:border-box;min-height:86px;font-size:16px;resize:vertical}
    .st34-linked-notes{margin:12px 0 4px;display:grid;gap:7px}.st34-linked-notes-title{color:#888;font-size:10px;margin-bottom:5px}.st34-linked-note{padding:10px 12px;border-left:2px solid #777;background:#111;border-radius:10px}.st34-linked-note-meta{font-size:10px;color:#aaa;margin-bottom:5px}.st34-linked-note-text{font-size:13px;color:#ddd;white-space:pre-wrap;overflow-wrap:anywhere}

    .st34-state-card{padding:10px 11px;margin:7px 0;border-radius:15px;background:#171719;border-color:#29292d}.st34-state-head{align-items:center;gap:8px}.st34-state-ico{display:grid;place-items:center;width:34px;height:34px;border-radius:50%;background:color-mix(in srgb,var(--state-accent) 12%,#202020);color:var(--state-accent);flex:none}.st34-state-ico svg{width:19px;height:19px}.st34-state-head>div:nth-child(2){flex:1;min-width:0}.st34-state-name{font-size:13px;line-height:1.3;font-weight:600;overflow-wrap:anywhere}.st34-state-last{font-size:10px;margin-top:3px;color:#a0a0a5}.st34-state-now{font-size:16px;color:var(--state-accent);margin-left:0}.st34-state-mini{width:40px;height:22px;flex:none;color:var(--state-accent)}.st34-state-actions{display:flex;justify-content:flex-end;gap:7px;margin:6px 0 0}.st34-state-actions button{height:30px;min-width:38px;border:1px solid #37373c;background:#222226;color:#d8d8de;font-size:11px;padding:0 10px;border-radius:10px}.st34-state-actions .st34-mark-btn{color:var(--state-accent);font-weight:600}.st34-add-wrap{margin:5px 0 12px;padding:0;border:0}.st34-add-state{height:auto;min-height:44px;border-radius:14px;text-align:left;padding:10px 12px;background:#1c1c20}.st34-add-hint{font-size:11px;color:#a0a0a5}.st34-state-preset{background:#222229;border-color:#35353a}.st34-states-sync{font-size:10px;color:#8c8c92}.st34-state-card .st34-mark-save{background:#f2f2f2;color:#171717}.st34-state-picker{border-radius:15px}.st34-state-preset:active{background:#463953}
  `;
  style.textContent+=`
    .st-states-quick{margin-bottom:14px}.st-state-quick-context[hidden],.st-states-quick [hidden]{display:none!important}.st-state-quick-context{margin-top:12px}.st-state-quick-context p{margin:4px 0}.st-state-quick-context textarea{min-height:86px}
    .st-state-history-section>h3{font-size:16px;margin:18px 0 10px}.st-state-history-metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:10px 0}.st-state-history-metrics>div{display:grid;gap:4px;background:#101010;border:1px solid #303030;border-radius:12px;padding:8px;min-width:0}.st-state-history-metrics b{font-size:17px}.st-state-history-metrics small{font-size:10px;color:#999;overflow-wrap:normal}
    .st-state-history-timeline{display:grid;gap:6px;margin:12px 0;font-size:12px}.st-state-history-timeline>div{display:flex;justify-content:space-between;gap:8px;padding:7px 0;border-bottom:1px solid #333;color:#ccc}.st-state-history-timeline>.st-observation-history-card{margin:3px 0}.st-state-history-timeline>div span:last-child{color:#aaa;white-space:nowrap}.st-state-history-timeline>small{color:#999}
  `;
  document.head.appendChild(style);

  function data(){return C.getData()}
  function cutoff(range){return range?Date.now()-range*86400000:0}
  function activeStates(){return (data().symptoms||[]).filter(x=>x.active!==false)}
  function pointsFor(s,range){const min=cutoff(range);return C.stateObservations(data(),{includeUnrated:false}).filter(x=>x.symptomId===s.id&&Date.parse(x.observedAt)>=min).sort((a,b)=>Date.parse(a.observedAt)-Date.parse(b.observedAt))}
  function avg(a){return a.length?a.reduce((p,q)=>p+q,0)/a.length:null}
  function latestFor(s){return C.stateObservations(data()).filter(x=>x.symptomId===s.id).sort((a,b)=>Date.parse(a.observedAt)-Date.parse(b.observedAt)).at(-1)||null}

  // This screen is local-first: never imply a cloud backup before its API
  // confirms a private archive write. A missing remote archive is not a zero.
  function requestStateSync(){
    window.dispatchEvent(new Event("setka:v34-sync-request"));
  }
  function cloudStatusText(){
    const a=window.__SETKA_TESTER_CABINET_V40__?.state?.();
    if(!a?.authenticated){const local=C.storageStatus?.();if(local?.pending)return "Сохраняем изменения на устройстве…";if(local?.ok===false)return "Пока не удалось сохранить изменения на устройстве. Оставь приложение открытым и попробуй ещё раз.";return "Отметки хранятся в этом браузере. Для сохранения в аккаунте требуется вход."}
    const status=window.__SETKA_PRIVATE_CORPUS_V40__?.status?.();
    if(status?.loadState==="loading")return "Загружаем состояния из аккаунта SETKA…";
    if(status?.loadState==="error")return "Не удалось загрузить архив аккаунта. Данные на сервере не удалены."; 
    if(!activeStates().length)return "Выбранных состояний пока нет. Добавь состояние ниже.";
    if(status?.ok&&status.statesVerified&&!status.statesPending&&status.updatedAt){
      const at=new Date(status.updatedAt),date=Number.isFinite(at.getTime())?at.toLocaleString("ru-RU",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"}):"—";
      return "Состояния и отметки сохранены в аккаунте · "+date;
    }
    const local=C.storageStatus?.();
    if(local?.pending)return "Сохраняем изменения на устройстве…";
    if(local?.ok===false)return "Сохранение на устройстве не подтверждено. Проверяем сохранение в аккаунте. Пока оставь приложение открытым.";
    if(status?.ok===false)return "Облачное сохранение не подтверждено. Изменения остаются в этом браузере.";
    return "Изменения сохранены в этом браузере. Ожидаем подтверждение аккаунта…";
  }

  function renderCloudStatus(parent){
    const wrap=document.createElement("div");
    wrap.className="st34-states-sync";
    const caption=document.createElement("span");caption.className="st34-states-sync-label";
    caption.textContent=cloudStatusText();wrap.appendChild(caption);
    const a=window.__SETKA_TESTER_CABINET_V40__?.state?.();
    if(a?.authenticated){
      const btn=document.createElement("button");btn.type="button";btn.textContent="Проверить сохранение";
      btn.onclick=async()=>{
        btn.disabled=true;caption.textContent="Проверяем сохранение в аккаунте…";
        try{
          const ok=await window.__SETKA_PRIVATE_CORPUS_V40__?.sync?.();
          const cloud=window.__SETKA_PRIVATE_CORPUS_V40__?.status?.();
          const local=data();
          if(ok&&cloud?.ok&&cloud.statesVerified&&!cloud.statesPending)
            caption.textContent="Состояния и отметки сохранены в аккаунте SETKA.";
          else caption.textContent="Не удалось подтвердить сохранение. Данные пока остаются в этом браузере.";
        }catch(_){caption.textContent="Нет подтверждения облачного сохранения. Локальные данные не удалены."}
        finally{btn.disabled=false}
      };
      wrap.appendChild(btn);
    }
    parent.appendChild(wrap);
  }


  function addState(name,iconId=null){
    name=String(name||"").trim();if(!name)return false;
    if(activeStates().some(x=>x.name.toLowerCase()===name.toLowerCase()))return false;
    const state={id:C.id("sym"),name,...(iconId?{iconIdV1:iconId}:{}),active:true,lastIntensity:0,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()};data().symptoms.push(state);
    C.save();
    C.recordEvent?.("symptom_added",{symptomId:state.id,name},false);
    requestStateSync();
    return true;
  }

  // Notes refer to canonical state check-ins by ID, never copied values.
  function linkedStateRows(d,n){
    const ids=new Set(Array.isArray(n?.stateCheckinIds)?n.stateCheckinIds.map(String):[]);
    return (d.checkins||[]).filter(x=>ids.has(String(x.id))).map(check=>({check,state:(d.symptoms||[]).find(s=>s.id===check.symptomId)})).filter(x=>x.state);
  }
  function linkedNotesFor(d,stateId){
    const rows=C.stateObservations(d,{includeDayEvents:false}).filter(x=>x.symptomId===stateId),checks=new Map(rows.map(x=>[String(x.id),x])),unrated=new Map();for(const x of rows)if(x.source==="note"&&x.noteId){const list=unrated.get(x.noteId)||[];list.push(x);unrated.set(x.noteId,list)}
    return (d.notes||[]).flatMap(note=>[...(Array.isArray(note.stateCheckinIds)?[...new Set(note.stateCheckinIds.map(String))]:[]).filter(id=>checks.has(id)).map(id=>({note,check:checks.get(id)})),...(unrated.get(note.id)||[]).map(check=>({note,check}))]).sort((a,b)=>Date.parse(b.check.observedAt)-Date.parse(a.check.observedAt));
  }
  function attachStateToNote(d,n,choice,clock,id,offset){
    const name=String(choice.name||"").trim(),v=choice.intensity===null?null:Number(choice.intensity);
    if(!name||v!==null&&(!Number.isInteger(v)||v<0||v>10))return null;
    let state=(d.symptoms||[]).find(x=>x.id===choice.stateId||x.name?.toLowerCase()===name.toLowerCase());
    if(!state){state={id:id("sym"),name,active:true,lastIntensity:0,createdAt:clock,updatedAt:clock};d.symptoms.push(state)}
    const old=linkedStateRows(d,n).find(x=>x.state.id===state.id);if(old)return old.check;
    const context=n.contextRef?.type==="physio_connection"?n.contextRef:null;const at=Number.isFinite(Date.parse(context?.observedAt))?context.observedAt:Number.isFinite(Date.parse(n.observedAt))?n.observedAt:clock;
    const latest=(d.checkins||[]).filter(x=>x.symptomId===state.id).reduce((max,x)=>Math.max(max,Date.parse(x.observedAt)||0),0);
    const check={id:id("check"),symptomId:state.id,sessionId:C.getActiveSession()?.id||null,phase:"standalone",intensity:v,observedAt:at,localOffsetMinutes:n.localOffsetMinutes??offset,...(n.cycleContextV1?{cycleContextV1:n.cycleContextV1}:{}),...(context?{contextRef:{...context}}:{})};
    d.checkins.push(check);n.stateCheckinIds=[...(Array.isArray(n.stateCheckinIds)?n.stateCheckinIds:[]),check.id];
    n.updatedAt=clock;
    if(v!==null&&Date.parse(at)>=latest){state.lastIntensity=v;state.updatedAt=clock}
    return check;
  }
  C.linkedNoteStates=n=>linkedStateRows(data(),n);
  C.attachStateToNote=(n,choice)=>attachStateToNote(data(),n,choice,new Date(Math.max(Date.now(),(Date.parse(n.updatedAt)||0)+1)).toISOString(),C.id,C.localOffset());
  C.noteStatePicker=(parent,onChoose,excluded=()=>[],{allowUnrated=false,getSelected=null}={})=>{
    const root=document.createElement("div");root.className="st34-note-state-picker";
    const toggle=document.createElement("button");toggle.type="button";toggle.className="st34-note-state-add";toggle.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+C.contextIconPath("state")+'"/></svg>';toggle.setAttribute("aria-label","Добавить состояние");toggle.setAttribute("aria-expanded","false");
    const panel=document.createElement("div");panel.className="st34-note-state-panel";panel.hidden=true;
    const choices=document.createElement("div");choices.className="st-context-state-grid";panel.append(choices);
    const intensity=document.createElement("div");intensity.className="st-day-inline st-day-intensity-editor st-context-state-intensity";intensity.hidden=true;panel.append(intensity);
    const svg=path=>'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg>';
    let busy=false,editing=null,direct=false;
    function setOpen(open){if(open)C.closeContextPanels?.(parent,panel);root.classList.toggle("open",open);panel.hidden=!open;toggle.setAttribute("aria-expanded",String(open));direct=false;editing=null;choices.hidden=false;intensity.hidden=true;panel.append(intensity);if(open)render();toggle.classList.toggle("has-linked-state",excluded().length>0)}
    async function apply(option,value,remove=false){if(busy)return;busy=true;try{if(await onChoose({...option,intensity:value,remove})!==false)setOpen(false)}finally{busy=false}}
    function edit(option,prior,tile=null){
      if(editing===option.name&&!intensity.hidden&&!direct){intensity.hidden=true;editing=null;return}
      editing=option.name;
      if(tile){const tiles=[...choices.querySelectorAll(":scope > .st-day-split")],index=tiles.indexOf(tile),last=tiles[Math.min(tiles.length-1,index-index%2+1)];last.after(intensity)}
      else panel.append(intensity);
      intensity.hidden=false;intensity.innerHTML='<div class="st-day-intensity-head">'+svg(stateArt(option.name)[1])+'<b>'+esc(option.name)+'</b><output></output><button type="button" class="st-day-intensity-close" aria-label="Закрыть">×</button></div><div class="st-day-intensity-rail"><div class="st-day-intensity-track"></div><div class="st-day-intensity-dots"></div><div class="st-day-intensity-thumb-lane"><div class="st-day-intensity-thumb"></div></div><input type="range" min="0" max="10" step="1" aria-label="Интенсивность"></div><div class="st-day-intensity-labels"><span>Слабо</span><span>Очень сильно</span></div>';
      const rail=intensity.querySelector(".st-day-intensity-rail"),slider=rail.querySelector("input"),dots=rail.querySelector(".st-day-intensity-dots"),out=intensity.querySelector("output");let rated=prior?.intensity!=null;slider.value=String(prior?.intensity??5);for(let i=0;i<=10;i++)dots.append(document.createElement("i"));
      function paint(){rail.style.setProperty("--intensity-progress",Number(slider.value)*10+"%");rail.classList.toggle("unrated",!rated);out.textContent=rated?slider.value+"/10":"—";[...dots.children].forEach((dot,i)=>dot.classList.toggle("lit",rated&&i<=Number(slider.value)))}
      slider.oninput=()=>{rated=true;paint()};slider.onchange=()=>apply(option,Number(slider.value));slider.onpointerdown=()=>rail.classList.add("dragging");slider.onpointerup=()=>{rail.classList.remove("dragging");if(!rated){rated=true;paint();apply(option,Number(slider.value))}};slider.onpointercancel=()=>rail.classList.remove("dragging");intensity.querySelector(".st-day-intensity-close").onclick=()=>{if(direct)setOpen(false);else{intensity.hidden=true;editing=null}};paint()
    }
    function render(){
      choices.replaceChildren();intensity.hidden=true;const current=activeStates(),skip=new Set(excluded().map(x=>x.toLocaleLowerCase("ru-RU"))),selected=new Map((getSelected?.()||[]).map(x=>[x.name.toLocaleLowerCase("ru-RU"),x]));
      for(const s of current){const key=s.name.toLocaleLowerCase("ru-RU"),prior=selected.get(key),option={name:s.name,stateId:s.id};if(skip.has(key)&&!getSelected)continue;
        const tile=document.createElement("div");tile.className="st-day-split"+(prior?" chosen":"");const main=document.createElement("button");main.type="button";main.className="st-day-split-main";main.innerHTML=svg(stateArt(s.name)[1])+"<span>"+esc(s.name)+"</span>";main.onclick=()=>apply(option,null,!!prior);const settings=document.createElement("button");settings.type="button";settings.className="st-day-split-edit";settings.setAttribute("aria-label","Интенсивность: "+s.name);settings.innerHTML=prior?.intensity!=null?esc(String(prior.intensity)):svg("M3 12h8 M17 12h4 M14 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z");settings.onclick=()=>edit(option,prior,tile);tile.append(main,settings);choices.append(tile)
      }if(!choices.children.length){const p=document.createElement("small");p.textContent="Добавь состояния в личной библиотеке.";choices.append(p)}
    }
    root.refreshSelection=()=>{toggle.classList.toggle("has-linked-state",excluded().length>0)};
    root.openState=name=>{if(direct&&!panel.hidden&&editing===name){setOpen(false);return}setOpen(true);const s=activeStates().find(x=>x.name.toLocaleLowerCase("ru-RU")===String(name).toLocaleLowerCase("ru-RU"));if(s){direct=true;choices.hidden=true;edit({name:s.name,stateId:s.id},getSelected?.().find(x=>x.name.toLocaleLowerCase("ru-RU")===s.name.toLocaleLowerCase("ru-RU")))}};
    toggle.onclick=()=>setOpen(panel.hidden);root.append(toggle,panel);parent.append(root);root.refreshSelection();return root
  };
  C.noteStateChip=(name,v)=>{const chip=document.createElement("span");chip.className="st34-note-state-chip";const icon=document.createElement("span");const path=stateArt(name)[1];icon.innerHTML='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>';chip.append(icon);chip.title=name+(v==null?"":" · "+v+"/10");chip.setAttribute("aria-label",chip.title);return chip};
  function linkedNoteBlock(parent,rows,limit=Infinity){
    if(!rows.length)return;
    const box=document.createElement("div");box.className="st34-linked-notes";
    const h=document.createElement("div");h.className="st34-linked-notes-title";h.textContent=limit===1?"Связанная заметка":"Заметки к отметкам";box.appendChild(h);
    for(const {note,check} of rows.slice(0,limit)){
      const item=document.createElement("div");item.className="st34-linked-note";
      const meta=document.createElement("div");meta.className="st34-linked-note-meta";meta.textContent=dt(check.observedAt)+" · "+(Number.isInteger(check.intensity)?check.intensity+"/10":"без оценки");
      const text=document.createElement("div");text.className="st34-linked-note-text";text.textContent=note.text||"";
      item.append(meta,text);box.appendChild(item);
    }
    parent.appendChild(box);
  }

  function trendObservation(pts){
    if(pts.length<3)return{title:"Пока мало отметок",body:"Добавь ещё несколько значений — тогда появится понятный тренд за выбранный период."};
    const vals=pts.map(x=>Number(x.intensity)).filter(Number.isFinite);if(vals.length<3)return{title:"Пока мало отметок",body:"Нужно ещё немного данных, чтобы сравнить изменение."};
    const cut=Math.max(1,Math.floor(vals.length/3)),first=avg(vals.slice(0,cut)),last=avg(vals.slice(-cut)),diff=last-first;
    if(diff<=-1.25)return{title:"Интенсивность заметно снизилась",body:`В начале периода она была примерно ${first.toFixed(1)}/10, в последних отметках — ${last.toFixed(1)}/10.`};
    if(diff>=1.25)return{title:"Интенсивность заметно выросла",body:`В начале периода она была примерно ${first.toFixed(1)}/10, в последних отметках — ${last.toFixed(1)}/10.`};
    return{title:"Без заметного устойчивого изменения",body:"Последние отметки держатся примерно на том же уровне, что и в начале периода."};
  }

  function sessionPairs(s,range){
    const min=cutoff(range),pts=(data().checkins||[]).filter(x=>x.symptomId===s.id&&Date.parse(x.observedAt)>=min),out=[];
    for(const sess of (data().sessions||[]).filter(x=>x.completed)){
      const pre=pts.find(x=>x.sessionId===sess.id&&x.phase==="pre"),post=pts.find(x=>x.sessionId===sess.id&&x.phase==="post");
      if(pre&&post)out.push({session:sess,pre:Number(pre.intensity),post:Number(post.intensity),delta:Number(post.intensity)-Number(pre.intensity)});
    }
    return out;
  }

  function setkaObservation(s,range){
    const pairs=sessionPairs(s,range);
    if(!pairs.length)return{title:"Пока нет сравнения до и после",body:"Если отметить это состояние перед сессией и после неё, здесь появятся наблюдения."};
    if(pairs.length===1){const p=pairs[0];return{title:`В этой сессии: ${p.pre}/10 → ${p.post}/10`,body:p.delta<0?"После сессии интенсивность была ниже.":p.delta>0?"После сессии интенсивность была выше.":"До и после сессии значение не изменилось."};}
    const lower=pairs.filter(x=>x.delta<0).length,higher=pairs.filter(x=>x.delta>0).length,mean=avg(pairs.map(x=>x.delta));
    let title=`В ${lower} из ${pairs.length} сессий значение было ниже после SETKA`;
    if(lower===0&&higher>0)title=`В ${higher} из ${pairs.length} сессий значение было выше после SETKA`;
    if(lower===0&&higher===0)title=`Во всех ${pairs.length} сессиях значение не менялось`;
    const direction=mean<-.2?`Среднее изменение: ${mean.toFixed(1)} пункта.`:mean>.2?`Среднее изменение: +${mean.toFixed(1)} пункта.`:"В среднем значение почти не менялось.";
    return{title,body:`${direction} Это наблюдение по твоим отметкам, а не вывод о причине изменения.`};
  }

  function drawGraph(points){
    const c=document.createElement("canvas");c.className="st34-state-graph";c.width=680;c.height=190;
    const x=c.getContext("2d"),w=c.width,h=c.height,p=20;x.fillStyle="#040404";x.fillRect(0,0,w,h);
    x.strokeStyle="rgba(255,255,255,.07)";x.lineWidth=1;for(let i=0;i<5;i++){const y=p+i*(h-p*2)/4;x.beginPath();x.moveTo(p,y);x.lineTo(w-p,y);x.stroke()}
    if(!points.length)return c;
    const t0=Date.parse(points[0].observedAt),t1=Date.parse(points.at(-1).observedAt),span=Math.max(1,t1-t0);
    const coords=points.map(q=>({q,x:points.length===1?w/2:p+(Date.parse(q.observedAt)-t0)/span*(w-p*2),y:p+(10-Number(q.intensity))/10*(h-p*2)}));
    if(coords.length>1){x.strokeStyle="#fff";x.lineWidth=2.5;x.beginPath();coords.forEach((o,i)=>i?x.lineTo(o.x,o.y):x.moveTo(o.x,o.y));x.stroke()}
    coords.forEach(o=>{x.beginPath();x.arc(o.x,o.y,5,0,Math.PI*2);x.fillStyle=o.q.phase==="pre"?"#fff":o.q.phase==="post"?"#777":"#050505";x.fill();x.strokeStyle="#fff";x.lineWidth=1.8;x.stroke()});return c;
  }

  function periods(parent,s){
    const row=document.createElement("div");row.className="st34-states-periods";
    [[7,"7 дней"],[30,"30 дней"],[0,"Всё"]].forEach(([v,t])=>{const b=document.createElement("button");b.textContent=t;b.classList.toggle("active",v===currentRange);b.onclick=()=>{currentRange=v;expandedStateId=s.id;showStates(v,s.id)};row.appendChild(b)});parent.appendChild(row);
  }

  function defaultStateArt(name){
    const n=String(name).toLowerCase();
    if(/сон|заснут/.test(n))return ["#a6b5eb","M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11z"];
    if(/энерги|бодр|устал/.test(n))return ["#e7cc91","M13 2 4 14h7l-1 8 10-13h-8z"];
    if(/радост|раздраж|тревог/.test(n))return ["#e3a9ba","M12 21 4 13C-2 6 7 0 12 7c5-7 14-1 8 6z"];
    if(/спокой|расслаб|напряж|стресс/.test(n))return ["#a8d0bd","M2 7c4-5 7 5 11 0s7 0 9 0 M2 12c4-5 7 5 11 0s7 0 9 0 M2 17c4-5 7 5 11 0s7 0 9 0"];
    return ["#c6a9e8","M12 2v4 M12 18v4 M2 12h4 M18 12h4 M5 5l3 3 M16 16l3 3 M5 19l3-3 M16 8l3-3 M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z"]
  }
  function stateArt(name){const base=defaultStateArt(name),state=data().symptoms.find(x=>String(x.name).toLocaleLowerCase("ru-RU")===String(name).toLocaleLowerCase("ru-RU"));return [base[0],C.entityIconPath?.(state?.iconIdV1)||base[1]]}
  function saveStateCategory(stateId,{label,iconId}){
    const name=String(label||"").trim();
    if(!name||name.length>80)throw Error("Укажи название состояния (до 80 символов).");
    if(iconId!==null&&!C.entityIconPath?.(iconId))throw Error("Выбери значок из библиотеки.");
    const current=stateId?activeStates().find(x=>x.id===stateId):null;
    if(stateId&&!current)throw Error("Состояние больше недоступно.");
    if(activeStates().some(x=>x.id!==stateId&&x.name.trim().toLocaleLowerCase("ru-RU")===name.toLocaleLowerCase("ru-RU")))throw Error("Такое состояние уже есть.");
    if(!current){if(!addState(name,iconId))throw Error("Не удалось создать состояние.");return null}
    if(current.name===name&&(current.iconIdV1||null)===iconId)return current;
    current.name=name;if(iconId)current.iconIdV1=iconId;else delete current.iconIdV1;
    current.updatedAt=new Date(Math.max(Date.now(),(Date.parse(current.updatedAt)||0)+1)).toISOString();
    C.save();requestStateSync();return current;
  }
  function openStateCategoryEditor(parent,state,onSaved,initialName=""){
    const label=state?.name||initialName;
    C.openCategoryEditor(parent,{title:state?"Изменить состояние":"Новое состояние",label,iconId:state?.iconIdV1||null,defaultPath:defaultStateArt(label)[1],placeholder:"Название состояния",onSave:draft=>saveStateCategory(state?.id||null,draft),onSaved});
  }
  C.openStateCategoryEditor=openStateCategoryEditor;
  function stateMini(pts){const p=pts.slice(-7).filter(x=>x.intensity!=null&&Number.isFinite(Number(x.intensity)));if(p.length<2)return "";return '<svg class="st34-state-mini" viewBox="0 0 44 24" aria-hidden="true"><polyline points="'+p.map((x,i)=>[2+i*40/(p.length-1),22-Math.min(10,Math.max(0,Number(x.intensity)))*2].join(",")).join(" ")+'" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>'}
  function renderStateCard(parent,s,range){
    const pts=pointsFor(s,range),latestPoint=latestFor(s),latest=Number.isInteger(latestPoint?.intensity)?latestPoint.intensity:null,trend=trendObservation(pts),setka=setkaObservation(s,range);
    const card=document.createElement("section");card.className="st34-state-card st-note-context";card.dataset.aiStateId=String(s.id);C.applyObservationCardTheme(card,C.stateHistoryMood(latestPoint));const [accent,path]=stateArt(s.name);card.style.setProperty("--state-accent",latestPoint?accent:"#919191");
    const head=document.createElement("div");head.className="st34-state-head";head.innerHTML=`<span class="st34-state-ico st-note-mark"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg></span><div><div class="st34-state-name">${esc(s.name)}</div><div class="st34-state-last">${latestPoint?esc(latestPoint.event?.payload?.aiTimePrecisionV1==="date"?latestPoint.observationDayV1:dt(latestPoint.observedAt)):"Пока нет отметок"}</div></div>${stateMini(pointsFor(s,0))}<div class="st34-state-now">${latest===null?"—":latest+"/10"}</div>`;card.appendChild(head);if(latestPoint)C.renderCycleBadge?.(head.querySelector(".st34-state-last"),latestPoint,card);

    const actions=document.createElement("div");actions.className="st34-state-actions";actions.innerHTML='<button type="button" class="st34-details-btn">История и статистика ›</button>';card.appendChild(actions);
    // All new marks are made in the shared quick-entry grid above.
    const linked=linkedNotesFor(data(),s.id);

    const details=document.createElement("div");details.className="st34-state-details";if(expandedStateId===s.id)details.classList.add("open");
    periods(details,s);
    const summary=document.createElement("div");summary.className="st34-state-summary";summary.innerHTML=`<strong>${esc(trend.title)}</strong><span>${esc(trend.body)}</span>`;details.appendChild(summary);
    const history=C.stateObservations(data()).filter(x=>x.symptomId===s.id&&Date.parse(x.observedAt)>=cutoff(range)).slice().reverse();
    const metrics=document.createElement("div");metrics.className="st-state-history-metrics";const rated=history.filter(x=>Number.isInteger(x.intensity));
    for(const [label,value] of [["Отметок",history.length],["С оценкой",rated.length],["Средняя интенсивность",rated.length?(rated.reduce((a,x)=>a+x.intensity,0)/rated.length).toFixed(1):"—"]]){const item=document.createElement("div"),v=document.createElement("b"),l=document.createElement("small");v.textContent=String(value);l.textContent=label;item.append(v,l);metrics.append(item)}details.append(metrics);
    if(pts.length)details.appendChild(drawGraph(pts));
    const timeline=document.createElement("div");timeline.className="st-state-history-timeline";const title=document.createElement("b");title.textContent="История отметок";timeline.append(title);
    let shown=0;function appendHistory(){for(const x of history.slice(shown,shown+40))C.renderStateHistoryCard?.(timeline,x,s,()=>{expandedStateId=s.id;const body=card.closest("#stBody");if(body?.refreshStateHistory)body.refreshStateHistory();else showStates(currentRange,s.id)});shown=Math.min(history.length,shown+40);if(shown<history.length){const more=document.createElement("button");more.type="button";more.className="st-secondary";more.textContent="Показать ещё";more.onclick=()=>{more.remove();appendHistory()};timeline.append(more)}}appendHistory();
    if(!history.length){const p=document.createElement("small");p.textContent="В этом периоде отметок пока нет.";timeline.append(p)}
    details.append(timeline);
    if(linked.length)linkedNoteBlock(details,linked);
    const obs=document.createElement("div");obs.className="st34-setka-observation";obs.innerHTML=`<div class="eyebrow">SETKA И ЭТО СОСТОЯНИЕ</div><strong>${esc(setka.title)}</strong><p>${esc(setka.body)}</p>`;details.appendChild(obs);card.appendChild(details);

    const detailsBtn=actions.querySelector(".st34-details-btn");
    detailsBtn.textContent=details.classList.contains("open")?"Свернуть":"История и статистика ›";
    detailsBtn.onclick=()=>{const open=details.classList.toggle("open");expandedStateId=open?s.id:null;detailsBtn.textContent=open?"Свернуть":"История и статистика ›"};
    parent.appendChild(card);
  }

  function showPicker(parent,range){
    const wrap=document.createElement("div");wrap.className="st34-add-wrap";parent.appendChild(wrap);
    const hint=document.createElement("div");hint.className="st34-add-hint";hint.textContent="Есть что-то ещё, что хочется замечать?";wrap.appendChild(hint);
    const toggle=document.createElement("button");toggle.className="st34-add-state";toggle.textContent="+ Добавить состояние";wrap.appendChild(toggle);
    const picker=document.createElement("div");picker.className="st34-state-picker";wrap.appendChild(picker);
    const row=document.createElement("div");row.className="st34-state-preset-row";picker.appendChild(row);
    const missing=PRESETS.filter(name=>!activeStates().some(s=>s.name===name));
    for(const name of missing){const b=document.createElement("button");b.className="st34-state-preset";b.textContent=name;b.onclick=()=>{addState(name);showStates(range)};row.appendChild(b)}
    const custom=document.createElement("div");custom.className="st34-state-custom";custom.innerHTML='<input maxlength="100" placeholder="Назови по-своему" aria-label="Своё состояние"><button type="button">Добавить</button>';picker.appendChild(custom);custom.querySelector("button").onclick=()=>{const value=custom.querySelector("input").value;if(addState(value))showStates(range)};
    if(!missing.length)row.style.display="none";
    toggle.onclick=()=>{picker.classList.toggle("open");toggle.textContent=picker.classList.contains("open")?"Свернуть":"+ Добавить состояние"};
  }

  function showStates(range=currentRange,keepExpanded=expandedStateId){
    currentRange=range;expandedStateId=keepExpanded;C.setNav("symptoms");
    const b=C.screen("Состояния","","МОЁ ПРОСТРАНСТВО",C.showPatterns);
    const quick=document.createElement("div");quick.className="st-day-page st-states-quick";b.append(quick);
    const card=document.createElement("section");card.className="st-day-card st-day-state-card st-observation-dashboard";quick.append(card);
    const heading=document.createElement("h3");heading.textContent="Мои состояния";const plus=document.createElement("button");plus.type="button";plus.className="st-day-plus st-dashboard-toggle";plus.innerHTML=C.dashboardActionIcon("plus");plus.setAttribute("aria-label","Управление состояниями");plus.setAttribute("aria-expanded","false");heading.append(plus);card.append(heading);
    const grid=document.createElement("div");grid.className="st-day-split-grid";card.append(grid);
    const manager=document.createElement("div");manager.hidden=true;card.append(manager);
    const context=document.createElement("div");context.className="st-state-quick-context";context.hidden=true;card.append(context);
    const status=document.createElement("p");status.className="st-day-small";status.setAttribute("role","status");context.append(status);
    const tools=document.createElement("div");tools.className="st-note-context-tools";context.append(tools);
    let openId=null,managing=false,busy=false,receipt=null,contextMood=null,contextEvents=[];const picked=new Map();
    const history=document.createElement("section");history.className="st-state-history-section";const archive=C.mountArchiveControls(history,"states","История и статистика",redrawHistory);const historyCards=document.createElement("div");history.append(historyCards);
    function redrawHistory(){historyCards.replaceChildren();const all=C.stateObservations(data()).slice().reverse(),rows=archive.render(all,C.archiveStateColor);if(C.archiveView("states").calendar){for(const x of rows){const s=data().symptoms.find(s=>s.id===x.symptomId)||{id:x.symptomId,name:x.label||"Состояние"};C.renderStateHistoryCard?.(historyCards,x,s,redrawHistory)}}else for(const s of activeStates())renderStateCard(historyCards,s,currentRange);if(!historyCards.children.length){const p=document.createElement("p");p.className="st34-state-empty";p.textContent=C.archiveView("states").calendar?"За этот день нет отметок состояний.":"Здесь появятся твои состояния и их история.";historyCards.append(p)}}
    const moodControl=C.mountLinkedMoodPicker?.(tools,()=>contextMood,m=>{if(busy||receipt)return false;contextMood=m;drawGrid();return true});
    const eventsControl=C.mountLinkedEventPicker?.(tools,()=>contextEvents,items=>{if(busy||receipt)return false;contextEvents=items;return true});
    const noteToggle=document.createElement("button");noteToggle.type="button";noteToggle.className="st34-note-state-add";noteToggle.setAttribute("aria-label","Добавить заметку");noteToggle.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 3h10l4 4v14H5z M14 3v5h5 M8 12h8 M8 16h8"/></svg>';tools.append(noteToggle);
    const noteField=document.createElement("textarea");noteField.className="st-textarea st-context-note-panel";noteField.placeholder="Что хочется записать?";noteField.maxLength=5000;noteField.hidden=true;tools.append(noteField);
    noteToggle.onclick=()=>{if(busy||receipt)return;const show=noteField.hidden;if(show)C.closeContextPanels?.(tools,noteField);noteField.hidden=!show;if(show)noteField.focus({preventScroll:true})};
    noteField.oninput=()=>noteToggle.classList.toggle("has-linked-state",!!noteField.value.trim());
    const submit=document.createElement("button");submit.type="button";submit.className="st-primary";submit.textContent="Добавить состояние";submit.hidden=true;submit.disabled=true;card.append(submit);
    function reset(){picked.clear();openId=null;contextMood=null;contextEvents=[];receipt=null;noteField.value="";noteToggle.classList.remove("has-linked-state");C.closeContextPanels?.(tools);moodControl?.update();eventsControl?.update()}
    function mark(s,intensity,rated=false){if(busy||receipt)return;if(picked.has(s.id)&&!rated)picked.delete(s.id);else picked.set(s.id,{stateId:s.id,name:s.name,intensity});openId=null;if(!picked.size)reset();status.textContent="";drawGrid()}
    submit.onclick=async()=>{if(busy||!picked.size)return;busy=true;submit.disabled=true;try{if(!receipt)receipt=C.commitObservationDraft({trigger:"state",states:[...picked.values()],events:contextEvents,mood:contextMood,text:noteField.value});else C.save();if(!receipt)throw Error("Проверь выбранные состояния.");if(C.whenSaved&&!await C.whenSaved()){status.textContent="Запись в памяти. Повтори сохранение.";return}reset();redrawHistory()}catch(e){status.textContent=e.message||"Не удалось сохранить."}finally{busy=false;drawGrid()}};
    function visibility(s,hidden){s.dashboardHiddenV1=hidden;s.updatedAt=new Date(Math.max(Date.now(),(Date.parse(s.updatedAt)||0)+1)).toISOString();C.save();requestStateSync();drawGrid();drawManager()}
    function drawGrid(){
      C.applyQuickStateTheme?.(quick,contextMood);
      const visible=activeStates().filter(x=>!x.dashboardHiddenV1);
      const selection=new Map([...picked].map(([id,x])=>[id,{selected:true,count:0,intensity:x.intensity}]));
      C.mountQuickStateGrid?.(grid,{states:visible,stateMap:selection,periodStates:[],openId,managing,canWrite:!busy&&!receipt,draftMode:true,onOpen:id=>{openId=id;drawGrid()},onMark:mark,onHide:s=>visibility(s,true),onEdit:s=>openStateCategoryEditor(card,s,categorySaved)});
      context.hidden=managing||!picked.size;submit.hidden=managing||!picked.size;submit.disabled=busy||!picked.size;submit.textContent=receipt?"Повторить сохранение":picked.size>1?"Добавить состояния":"Добавить состояние";noteField.disabled=busy||!!receipt;
      if(!visible.length){const p=document.createElement("p");p.className="st-day-small";p.textContent="Добавь состояния для быстрых отметок через «+».";grid.append(p)}
    }
    function categorySaved(s){if(s&&picked.has(s.id))picked.get(s.id).name=s.name;drawGrid();drawManager();redrawHistory()}
    function drawManager(){manager.replaceChildren();if(!managing)return;
      C.renderStateDashboardManager(manager,{states:activeStates(),presets:PRESETS,onRestore:s=>visibility(s,false),onEdit:s=>openStateCategoryEditor(card,s,categorySaved),onCreate:name=>openStateCategoryEditor(card,null,categorySaved,name),onDone:()=>setManaging(false)});
    }
    function setManaging(next){if(busy||receipt)return;managing=next;openId=null;plus.innerHTML=C.dashboardActionIcon(managing?"minus":"plus");plus.setAttribute("aria-expanded",String(managing));manager.hidden=!managing;card.classList.toggle("st-day-dashboard-editing",managing);context.hidden=managing||!picked.size;drawGrid();drawManager()}
    plus.onclick=()=>setManaging(!managing);
    drawGrid();window.SetkaAIBridgeV1?.mountPending(b,"mood",{key:"page-mood",seen:true,position:"append"});window.SetkaAIBridgeV1?.mountPending(b,"state",{refresh:()=>{drawGrid();redrawHistory()},seen:true,position:"append"});b.append(history);redrawHistory();renderCloudStatus(b);
    b.refreshStateHistory=()=>{drawGrid();redrawHistory()};b.refreshQuickStateGrid=()=>drawGrid();b.refreshStateScreen=()=>{if(!picked.size&&!managing&&!openId){drawGrid();redrawHistory()}};
  }

  C.addPersonalState=addState;C.personalStatePresets=PRESETS.slice();C.personalStateArt=stateArt;
  C.showSymptoms=showStates;C.showStates=showStates;

  const navButton=document.querySelector('#st34Nav button[data-p="symptoms"]');
  if(navButton){const icon=navButton.querySelector("span")?.outerHTML||"<span>◇</span>";navButton.innerHTML=`${icon}Состояния`}

  document.addEventListener("click",e=>{
    const b=e.target?.closest?.('#st34Nav button[data-p="symptoms"]');if(!b)return;
    e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();showStates(currentRange);
  },true);


  // Archive restoration is asynchronous. If this screen was already open,
  // repaint it with restored states rather than leaving the initial empty UI.
  for(const event of ["setka:v40-private-corpus-restored","setka:v40-private-corpus-load","setka:states-restored"])window.addEventListener(event,()=>{
    const layer=document.getElementById("st34Layer");
    if(layer&&!layer.classList.contains("hidden")&&layer.querySelector(".st-title")?.textContent?.trim()==="Состояния"){const body=layer.querySelector("#stBody");if(body?.refreshStateScreen)body.refreshStateScreen();else showStates(currentRange)}
  });
  for(const event of ["setka:v40-private-corpus","setka:local-storage"])window.addEventListener(event,()=>{
    const label=document.querySelector("#st34Layer .st34-states-sync-label");
    if(label)label.textContent=cloudStatusText();
  });

  window.__SETKA_STATES_UI_V34__=true;
})();
