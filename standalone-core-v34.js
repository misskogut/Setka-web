(() => {
  "use strict";

  const app=document.getElementById("app"),library=document.getElementById("libraryScreen"),game=document.getElementById("gameScreen"),Setka=window.SetkaApp;
  if(!app||!library||!game||!Setka)return;

  const scopeKey=k=>window.SetkaDataScopeV1?.key?.(k)||k;
  const KEY=scopeKey("setka-standalone:v34"),ACTIVE_KEY=scopeKey("setka-standalone:active:v34"),OLD_KEY=scopeKey("setka-standalone:v33"),OLD_ACTIVE=scopeKey("setka-standalone:active:v33");
  const INTENTS=[["sleep","Уснуть"],["relax","Расслабиться"],["tension","Снизить напряжение"],["focus","Сконцентрироваться"],["energy","Взбодриться"],["switch","Переключиться"],["explore","Просто исследую"]];
  const FACES=[[1,"😣"],[2,"😕"],[3,"😐"],[4,"🙂"],[5,"😄"]];
  const DURATIONS=[[300,"5 мин"],[600,"10 мин"],[900,"15 мин"],[1200,"20 мин"]];
  const PRESETS=["Внутреннее напряжение","Усталость","Трудно заснуть","Головная боль","Туман в голове","Усталость глаз","Раздражительность"];
  const id=(p="local")=>`${p}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,8)}`;
  const esc=v=>String(v??"").replace(/[&<>\"]/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[m]));
  const fmt=ms=>{const s=Math.max(0,Math.ceil((Number(ms)||0)/1000));return `${String(Math.floor(s/60)).padStart(2,"0")}:${String(s%60).padStart(2,"0")}`};
  const dt=v=>{try{return new Date(v).toLocaleString("ru-RU",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"})}catch(_){return""}};
  const localOffset=()=>-new Date().getTimezoneOffset();
  const clone=v=>JSON.parse(JSON.stringify(v));

  function blank(){return{version:34,createdAt:new Date().toISOString(),sessions:[],notes:[],symptoms:[],checkins:[],events:[],physio:{samples:[],sources:[]},invites:[],localCommunity:[],settings:{communityMode:"for_me"}}}
  function migrate33(v){
    const d=blank(); if(!v||v.version!==33)return d;
    d.createdAt=v.createdAt||d.createdAt;d.sessions=Array.isArray(v.sessions)?v.sessions:[];d.notes=Array.isArray(v.notes)?v.notes:[];d.symptoms=Array.isArray(v.symptoms)?v.symptoms:[];d.checkins=Array.isArray(v.checkins)?v.checkins:[];
    const oldSamples=v.sensor?.samples||[];d.physio.samples=oldSamples.map(x=>({id:id("phy"),observedAt:x.at||new Date().toISOString(),metric:"heart_rate",value:Number(x.bpm)||0,unit:"bpm",sourceType:x.source==="ble"?"ble_heart_rate":"demo_heart_rate",sourceId:x.source||"legacy",deviceName:x.source==="ble"?"BLE Heart Rate":"Тестовый поток",quality:x.source==="demo"?"simulated":"ok",sessionId:x.sessionId||null,phase:"free",payload:{migratedFrom:33}}));
    return d;
  }
  function load(){
    try{const v=JSON.parse((localStorage.getItem(KEY)||window.SetkaDataScopeV1?.storage?.getItem("setka-standalone:v34"))||"null");if(v&&Number(v.version)>=34&&Array.isArray(v.sessions)&&Array.isArray(v.notes)){v.patternExposures=Array.isArray(v.patternExposures)?v.patternExposures:[];for(const k of ["sessions","notes","symptoms","checkins","events","invites"])v[k]=Array.isArray(v[k])?v[k]:[];v.settings=v.settings&&typeof v.settings==="object"?v.settings:{};return v}}catch(_){}
    try{const old=JSON.parse(localStorage.getItem(OLD_KEY)||"null");if(old&&old.version===33){const d=migrate33(old);localStorage.setItem(KEY,JSON.stringify(d));return d}}catch(_){}
    return blank();
  }
  let data=load(),activeSession=null;
  const localRoot=data.createdAt,personalStore=window.SetkaPersonalStorageV1;
  let usingPersonalStore=false,persisting=Promise.resolve(true),saveGeneration=0,storageState={ok:true,pending:false,kind:"localStorage"};
  // Touch telemetry stays visible to observers immediately but its durable
  // archive is written at most once per short window. Re-serializing the
  // entire multi-megabyte archive for every touchstart/end overwhelms Safari.
  let gestureSaveTimer=0;
  function scheduleGestureSave(){
    if(gestureSaveTimer)return;
    gestureSaveTimer=setTimeout(()=>{gestureSaveTimer=0;save()},420);
  }
  const archiveFields=["sessions","notes","symptoms","checkins","events","patternExposures","activityIntervals","openedPatterns","invites"];
function mergeNoteDeletions(...settings){
  const ids=new Map();
  for(const s of settings)for(const [id,at] of Object.entries(s?.noteDeletionsV1||{})){
    if(!id||id.length>250||typeof at!=="string"||!Number.isFinite(Date.parse(at)))continue;
    if(!ids.has(id)||Date.parse(at)>Date.parse(ids.get(id)))ids.set(id,at);
  }
  return Object.fromEntries(ids);
}
function filterDeletedNotes(notes,deleted){
  return (Array.isArray(notes)?notes:[]).filter(n=>!n?.id||!Object.prototype.hasOwnProperty.call(deleted,String(n.id)));
}

  function mergePersonalRows(old,row){
    if(!old||!(old.baseRoot===row.baseRoot||old.payload?.createdAt===row.payload?.createdAt))return row;
    const a=old.payload||{},b=row.payload||{},merged={...a,...b};
    for(const k of archiveFields)merged[k]=mergeStateRecords(b[k],a[k]);
    merged.physio={...(a.physio||{}),...(b.physio||{}),samples:mergeStateRecords(b.physio?.samples,a.physio?.samples),sources:mergeStateRecords(b.physio?.sources,a.physio?.sources)};
    const deleted=mergeNoteDeletions(a.settings,b.settings);
    merged.settings={...(a.settings||{}),...(b.settings||{}),noteDeletionsV1:deleted};
    merged.notes=filterDeletedNotes(merged.notes,deleted);
    return {...row,payload:merged};
  }
  function notifyStorage(value){storageState=value;window.dispatchEvent(new CustomEvent("setka:local-storage",{detail:value}))}
  const localReady=personalStore?personalStore.read().then(row=>{
    if(!row?.payload)return;
    let primary=null;try{primary=JSON.parse(localStorage.getItem(KEY)||"null")}catch(_){}
    if(primary&&row.baseRoot!==localRoot&&row.payload.createdAt!==localRoot)return;
    usingPersonalStore=true;
    const merged=mergePersonalRows(row,{baseRoot:row.baseRoot,payload:data}).payload;
    for(const k of archiveFields)if(merged[k])data[k]=merged[k];
    data.physio=merged.physio;data.settings=merged.settings||data.settings;
    if(!primary)data.createdAt=row.payload.createdAt||data.createdAt;
    save();window.dispatchEvent(new CustomEvent("setka:states-restored"));window.dispatchEvent(new CustomEvent("setka:personal-archive-restored"));Setka.renderLibrary?.();
  }).catch(()=>{}):Promise.resolve();
  window.addEventListener("storage",e=>{if(e.key!==KEY||!e.newValue)return;try{if(mergeStoredStates(JSON.parse(e.newValue)))window.dispatchEvent(new CustomEvent("setka:states-restored"))}catch(_){}});
  try{activeSession=JSON.parse(localStorage.getItem(ACTIVE_KEY)||"null")||JSON.parse(localStorage.getItem(OLD_ACTIVE)||"null")}catch(_){}
  function mergeStateRecords(local=[],remote=[]){
    const rows=new Map(),stamp=x=>Date.parse(x?.updatedAt||x?.observedAt||x?.endedAt||x?.feedbackSubmittedAt||x?.wallAt||x?.createdAt||x?.startedAt||"")||0;
    for(const x of [...(Array.isArray(remote)?remote:[]),...(Array.isArray(local)?local:[])]){
      if(!x||typeof x!=="object")continue;const key=x.id?String(x.id):JSON.stringify(x),old=rows.get(key);
      if(!old||stamp(x)>=stamp(old))rows.set(key,x);
    }
    return [...rows.values()];
  }
  function mergeStoredStates(stored){
    if(!stored||stored.createdAt!==data.createdAt)return;
    const before=JSON.stringify([data.symptoms,data.checkins,data.notes,data.settings?.noteDeletionsV1,(data.events||[]).filter(e=>/^day_(mood|state|context)_/.test(e.type))]);data.symptoms=mergeStateRecords(data.symptoms,stored.symptoms);data.checkins=mergeStateRecords(data.checkins,stored.checkins);
    const deleted=mergeNoteDeletions(data.settings,stored.settings);
    data.settings={...(data.settings||{}),noteDeletionsV1:deleted};
    data.notes=filterDeletedNotes(mergeStateRecords(data.notes,stored.notes),deleted);
    const daily=e=>/^day_(mood|state|context)_/.test(e?.type||"");
    data.events=mergeStateRecords(data.events||[],(stored.events||[]).filter(daily)).sort((a,b)=>(Date.parse(a.wallAt)||0)-(Date.parse(b.wallAt)||0));
    return before!==JSON.stringify([data.symptoms,data.checkins,data.notes,data.settings?.noteDeletionsV1,data.events.filter(daily)]);
  }
  function save(){
    if(typeof gestureSaveTimer!=="undefined"&&gestureSaveTimer){clearTimeout(gestureSaveTimer);gestureSaveTimer=0}
    if(storageState?.resetting)return false;
    const generation=++saveGeneration;let stored=null;try{stored=JSON.parse(localStorage.getItem(KEY)||"null")}catch(_){}mergeStoredStates(stored);
    try{
      if(usingPersonalStore)throw new Error("personal_store_active");
      localStorage.setItem(KEY,JSON.stringify(data));storageState={ok:true,pending:false,kind:"localStorage"};persisting=Promise.resolve(true);return true;
    }catch(e){
      if(!personalStore){storageState={ok:false,pending:false,kind:"memory",error:String(e?.name||e)};persisting=Promise.resolve(false);return false}
      usingPersonalStore=true;notifyStorage({ok:false,pending:true,kind:"indexedDB"});
      let row;try{row={baseRoot:localRoot,payload:clone(data)}}catch(error){persisting=Promise.resolve(false);notifyStorage({ok:false,pending:false,kind:"memory",error:String(error?.name||error)});return false}
      persisting=personalStore.write(row,mergePersonalRows).then(saved=>{
        const d=mergePersonalRows(saved,{baseRoot:localRoot,payload:data}).payload;
        for(const k of archiveFields)data[k]=d[k];data.physio=d.physio;data.settings={...(data.settings||{}),noteDeletionsV1:mergeNoteDeletions(data.settings,d.settings)};data.notes=filterDeletedNotes(data.notes,data.settings.noteDeletionsV1);
        if(generation===saveGeneration)notifyStorage({ok:true,pending:false,kind:"indexedDB"});return true;
      }).catch(error=>{if(generation===saveGeneration)notifyStorage({ok:false,pending:false,kind:"memory",error:String(error?.name||error)});return false});
      return false;
    }
  }

  async function clearLocalHistory(){
    await localReady;const previous=storageState;++saveGeneration;storageState={...previous,resetting:true};window.dispatchEvent(new Event('setka:local-reset-started'));
    try{await persisting;await window.SetkaAIStorageV1?.clear();await personalStore?.clear();localStorage.removeItem(KEY);localStorage.removeItem(ACTIVE_KEY);data=blank();activeSession=null;return true}
    catch(_){storageState=previous;window.dispatchEvent(new Event('setka:local-reset-cancelled'));return false}
  }

  function saveActive(){try{activeSession?localStorage.setItem(ACTIVE_KEY,JSON.stringify(activeSession)):localStorage.removeItem(ACTIVE_KEY)}catch(_){}}
  function sessionRow(){return activeSession?data.sessions.find(x=>x.id===activeSession.id)||null:null}
  function currentPhase(){return activeSession?.phase||"free"}
  function elapsed(){return activeSession?Math.max(0,Date.now()-Date.parse(activeSession.startedAt)):0}
  function stateSnapshot(){try{const s=Setka.getState?.(),rect=app.getBoundingClientRect();return s?{view:s.view,libraryPage:s.libraryPage,patternId:s.patternId,patternVersion:s.patternVersion||1,sourceType:s.sourceType,sourceId:s.sourceId,communityId:s.communityId||null,config:s.config?clone(s.config):null,configKey:s.configKey||null,frame:s.frame!=null&&Number.isFinite(Number(s.frame))?Number(s.frame):null,favoriteId:s.favoriteId||null,viewport:{width:innerWidth,height:innerHeight,pixelRatio:devicePixelRatio||1},registryRevision:window.SetkaPatternRegistryV1?.revision?.()||null,configSchemaVersion:2,rendererVersion:"setka-pattern-contract-2",canvasRect:{left:rect.left,top:rect.top,width:rect.width,height:rect.height}}:null}catch(_){return null}}
  function recordEvent(type,payload={},sessionScoped=true,batched=false,deferred=false){
    if(window.__SETKA_SYNTHETIC_GAMEPLAY_V1__)return null;
    const now=Date.now(),sid=sessionScoped?activeSession?.id||null:null;
    const e={id:id("evt"),type,wallAt:new Date(now).toISOString(),sessionId:sid,phase:currentPhase(),tMs:sid?Math.max(0,now-Date.parse(activeSession.startedAt)):null,payload};
    data.events.push(e);
    if(data.events.length>5000){const daily=x=>/^day_(mood|state|context)_/.test(x.type||"");let excess=data.events.length-5000;data.events=data.events.filter(x=>{if(excess>0&&!daily(x)){excess--;return false}return true})}
    if(deferred)return e;
    if(batched)scheduleGestureSave();else save();
    window.dispatchEvent(new CustomEvent("setka:standalone-event",{detail:e}));return e;
  }
  function updateSession(){const r=sessionRow();if(r)Object.assign(r,clone(activeSession));save();saveActive()}

  app.style.visibility="visible";app.style.pointerEvents="auto";
  const style=document.createElement("style");style.textContent=`
  #st34Nav{position:fixed;z-index:110000;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 8px);transform:translateX(-50%);width:min(calc(100% - 22px),430px);height:58px;border:1px solid rgba(255,255,255,.17);border-radius:29px;background:rgba(5,5,5,.94);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);display:grid;grid-template-columns:repeat(4,1fr);padding:4px;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Display","Helvetica Neue",Arial,sans-serif}#st34Nav.hidden{display:none!important}#st34Nav button{border:0;background:transparent;color:rgba(255,255,255,.38);border-radius:24px;font-size:9px}#st34Nav button span{display:block;font-size:17px;line-height:20px}#st34Nav button.active{background:#fff;color:#000}
  #st34Layer{position:fixed;inset:0;z-index:109000;background:#000;color:#fff;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Display","Helvetica Neue",Arial,sans-serif;overflow:auto;padding:calc(env(safe-area-inset-top,0px) + 28px) 18px calc(env(safe-area-inset-bottom,0px) + 88px)}#st34Layer.hidden{display:none}.st-wrap{max-width:460px;margin:0 auto}.st-top{display:flex;align-items:center;gap:10px;margin-bottom:24px}.st-back{width:42px;height:42px;border-radius:50%;border:1px solid rgba(255,255,255,.25);background:transparent;color:#fff;font-size:20px}.st-kicker{font-size:9px;letter-spacing:.14em;color:rgba(255,255,255,.38)}.st-title{font-size:25px;font-weight:650;margin-top:4px}.st-copy{font-size:13px;line-height:1.5;color:rgba(255,255,255,.48);margin:8px 0 20px}.st-card{border:1px solid rgba(255,255,255,.14);border-radius:22px;padding:17px;margin:10px 0;background:#090909}.st-action{width:100%;min-height:58px;border:1px solid rgba(255,255,255,.22);border-radius:20px;background:#090909;color:#fff;text-align:left;padding:13px 16px;margin:8px 0}.st-action b{display:block;font-size:15px}.st-action span{display:block;color:rgba(255,255,255,.42);font-size:11px;margin-top:4px}.st-primary,.st-secondary{width:100%;height:50px;border-radius:25px;font-size:14px;margin-top:10px}.st-primary{border:0;background:#fff;color:#000;font-weight:650}.st-secondary{border:1px solid rgba(255,255,255,.3);background:transparent;color:#fff}.st-label{font-size:11px;color:rgba(255,255,255,.48);margin:20px 0 9px}.st-options{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.st-opt{min-height:45px;border:1px solid rgba(255,255,255,.2);border-radius:16px;background:#080808;color:#fff;font-size:12px}.st-opt.sel{background:#fff;color:#000}.st-faces{display:flex;justify-content:space-between;gap:5px}.st-face{flex:1;height:48px;border:1px solid rgba(255,255,255,.18);border-radius:16px;background:#080808;font-size:24px}.st-face.sel{border-color:#fff;background:#171717}.st-row{display:flex;align-items:center;gap:10px}.st-grow{flex:1}.st-muted{font-size:11px;color:rgba(255,255,255,.42);line-height:1.45}.st-input,.st-textarea{width:100%;box-sizing:border-box;border:1px solid rgba(255,255,255,.24);border-radius:17px;background:#070707;color:#fff;padding:13px;font:inherit;font-size:14px;outline:none}.st-textarea{min-height:130px;resize:vertical}.st-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:7px}.st-stat{font-size:22px;font-weight:650}.st-stat-label{font-size:8px;color:rgba(255,255,255,.4);margin-top:4px}.st-check{border:1px solid rgba(255,255,255,.13);border-radius:18px;padding:13px;margin:8px 0}.st-range{width:100%}.st-note{border-bottom:1px solid rgba(255,255,255,.1);padding:13px 0}.st-note:last-child{border-bottom:0}.st-note-time{font-size:10px;color:rgba(255,255,255,.38);margin-top:5px}.st-empty{padding:28px 0;text-align:center;color:rgba(255,255,255,.35);font-size:12px}.st-chiprow{display:flex;gap:7px;flex-wrap:wrap;margin:9px 0}.st-chip{height:34px;border:1px solid rgba(255,255,255,.18);border-radius:17px;background:#060606;color:#fff;padding:0 11px;font-size:10px}.st-chip.active{background:#fff;color:#000}.st-graph{width:100%;height:150px;display:block;border:1px solid rgba(255,255,255,.1);border-radius:16px;background:#050505;margin-top:10px}.st-small{font-size:9px;color:rgba(255,255,255,.38)}
  #st34Note{position:absolute;z-index:140;left:24px;top:calc(env(safe-area-inset-top,0px) + 62px);width:44px;height:44px;border:1px solid rgba(255,255,255,.55);border-radius:50%;background:rgba(0,0,0,.38);color:#fff;font-size:24px;display:none;place-items:center}#st34Note.show{display:grid}#st34Timer{position:absolute;z-index:139;left:50%;top:calc(env(safe-area-inset-top,0px) + 99px);transform:translateX(-50%);height:27px;padding:0 10px;border:1px solid rgba(255,255,255,.18);border-radius:14px;background:rgba(0,0,0,.34);color:rgba(255,255,255,.65);font-size:9px;display:none;align-items:center;white-space:nowrap}#st34Timer.show{display:flex}
  #libraryScreen{padding-bottom:calc(env(safe-area-inset-bottom,0px) + 88px)!important}@media(max-width:370px){.st-grid{grid-template-columns:repeat(2,1fr)}}`;
  document.head.appendChild(style);

  const layer=document.createElement("div");layer.id="st34Layer";layer.className="hidden";layer.innerHTML='<div class="st-wrap"></div>';document.body.appendChild(layer);const wrap=layer.querySelector(".st-wrap");
  const nav=document.createElement("div");nav.id="st34Nav";nav.innerHTML='<button data-p="today"><span>◉</span>Сегодня</button><button data-p="patterns" class="active"><span>⌁</span>Паттерны</button><button data-p="symptoms"><span>◇</span>Симптомы</button><button data-p="me"><span>○</span>Я</button>';document.body.appendChild(nav);
  const noteBtn=document.createElement("button");noteBtn.id="st34Note";noteBtn.type="button";noteBtn.textContent="+";game.querySelector(".game-ui")?.appendChild(noteBtn);
  const timer=document.createElement("div");timer.id="st34Timer";game.querySelector(".game-ui")?.appendChild(timer);
  const quick=document.createElement("div");quick.id="st34QuickMarks";quick.hidden=true;
  const moodQuick=document.createElement("button");moodQuick.type="button";moodQuick.textContent="☺";moodQuick.setAttribute("aria-label","Отметить настроение во время игры");moodQuick.setAttribute("aria-expanded","false");
  const stateQuick=document.createElement("button");stateQuick.type="button";stateQuick.textContent="◇";stateQuick.setAttribute("aria-label","Отметить состояние во время игры");
  const moodChoices=document.createElement("div");moodChoices.hidden=true;moodChoices.className="st-game-mood-choices";
  for(const [value,emoji] of FACES){const b=document.createElement("button");b.type="button";b.textContent=emoji;b.setAttribute("aria-label","Настроение "+emoji);b.onclick=()=>{const offset=localOffset(),at=new Date();const day=new Date(at.getTime()+offset*60000).toISOString().slice(0,10);const e=recordEvent("day_mood_v1",{value,confirmed:true,selected:true,day,localOffsetMinutes:offset,sessionId:activeSession?.id||null},true);if(e){moodQuick.textContent=emoji;moodChoices.hidden=true;moodQuick.setAttribute("aria-expanded","false");window.dispatchEvent(new Event("setka:v34-sync-request"))}};moodChoices.append(b)}
  moodQuick.onclick=()=>{moodChoices.hidden=!moodChoices.hidden;moodQuick.setAttribute("aria-expanded",String(!moodChoices.hidden))};
  stateQuick.onclick=()=>{moodChoices.hidden=true;window.SetkaStandaloneV34?.showSymptoms?.()};
  for(const name of ["pointerdown","pointerup","pointermove","click","touchstart","touchend"])quick.addEventListener(name,e=>e.stopPropagation());
  quick.append(moodQuick,stateQuick,moodChoices);game.querySelector(".game-ui")?.append(quick);
  const markStyle=document.createElement("style");markStyle.textContent="#st34QuickMarks{position:absolute;left:76px;top:calc(env(safe-area-inset-top,0px) + 62px);display:flex;align-items:center;gap:5px;z-index:141;pointer-events:auto}#st34QuickMarks[hidden],#st34QuickMarks .st-game-mood-choices[hidden]{display:none!important}#st34QuickMarks button{width:36px;height:36px;border-radius:50%;border:1px solid #999;background:#0009;color:#fff;font-size:20px;touch-action:manipulation}#st34QuickMarks .st-game-mood-choices{position:absolute;top:43px;left:0;display:flex;gap:4px;padding:5px;border:1px solid #555;border-radius:20px;background:#101010ed}";document.head.append(markStyle);

  function setNav(p){nav.querySelectorAll("button").forEach(b=>b.classList.toggle("active",b.dataset.p===p))}
  function screen(title,copy="",kicker="SETKA",back=showPatterns){const mainTab=["Сегодня","Заметки","Пульс","Состояния","События","Я"].includes(title);layer.classList.remove("hidden");window.dispatchEvent(new CustomEvent("setka:overlay-visibility",{detail:{visible:true,title}}));wrap.innerHTML=`<div class="st-top${mainTab?" st-top-main":""}"><button class="st-back">‹</button><div>${mainTab?"":`<div class="st-kicker">${esc(kicker)}</div>`}<div class="st-title">${esc(title)}</div></div></div>${copy?`<div class="st-copy">${esc(copy)}</div>`:""}<div id="stBody"></div>`;wrap.querySelector(".st-back").onclick=back;recordEvent("screen",{title,kicker},false);updateGameControls();return wrap.querySelector("#stBody")}
  function hideLayer(){layer.classList.add("hidden");app.style.visibility="visible";app.style.pointerEvents="auto";window.dispatchEvent(new CustomEvent("setka:overlay-visibility",{detail:{visible:false}}));updateGameControls()}
  function showPatterns(){hideLayer();if(game.classList.contains("active"))document.getElementById("libraryButton")?.click();Setka.setLibraryPage?.("all");Setka.renderLibrary?.();setNav("patterns")}
  function action(c,title,sub,fn){const b=document.createElement("button");b.className="st-action";b.innerHTML=`<b>${esc(title)}</b><span>${esc(sub)}</span>`;b.onclick=fn;c.appendChild(b);return b}
  function label(c,t){const d=document.createElement("div");d.className="st-label";d.textContent=t;c.appendChild(d)}
  function options(c,list){let val=null;const w=document.createElement("div");w.className="st-options";list.forEach(([v,t])=>{const b=document.createElement("button");b.className="st-opt";b.textContent=t;b.onclick=()=>{val=v;[...w.children].forEach(x=>x.classList.remove("sel"));b.classList.add("sel")};w.appendChild(b)});c.appendChild(w);return()=>val}
  function faces(c){let val=null;const w=document.createElement("div");w.className="st-faces";FACES.forEach(([v,t])=>{const b=document.createElement("button");b.className="st-face";b.textContent=t;b.onclick=()=>{val=v;[...w.children].forEach(x=>x.classList.remove("sel"));b.classList.add("sel")};w.appendChild(b)});c.appendChild(w);return()=>val}
  function intensity(c,s,initial=0){const card=document.createElement("div");card.className="st-check";card.innerHTML=`<div class="st-row"><div class="st-grow"><b>${esc(s.name)}</b></div><div><span>${initial}</span>/10</div></div>`;const r=document.createElement("input");r.className="st-range";r.type="range";r.min=0;r.max=10;r.step=1;r.value=initial;r.oninput=()=>card.querySelector("span").textContent=r.value;card.appendChild(r);c.appendChild(card);return()=>Number(r.value)}
  const activeSymptoms=()=>data.symptoms.filter(x=>x.active!==false);

  function mini(v,l){return`<div class="st-card" style="margin:0;padding:10px 8px"><div class="st-stat">${esc(v)}</div><div class="st-stat-label">${esc(l)}</div></div>`}
  function showToday(){
    setNav("today");const b=screen("Сегодня","Локальная исследовательская версия: всё работает без ID и админки.","SETKA · АВТОНОМНО",showPatterns);
    const completed=data.sessions.filter(x=>x.completed).length;const grid=document.createElement("div");grid.className="st-grid";grid.innerHTML=mini(data.sessions.length,"СЕССИЙ")+mini(completed,"ОЦЕНЕНО")+mini(data.notes.length,"ЗАМЕТОК")+mini(data.physio?.samples?.filter(x=>x.metric==="heart_rate").length||0,"HR ТОЧЕК");b.appendChild(grid);
    if(activeSession&&["measured","feedback","done_feedback","after_feedback"].includes(activeSession.phase))action(b,"Вернуться в текущую сессию",`${INTENTS.find(x=>x[0]===activeSession.requestKey)?.[1]||"Сессия"} · ${activeSession.phase}`,()=>{if(activeSession.phase==="feedback")postSurvey(activeSession.completionReason||"timer");else if(activeSession.phase==="done_feedback")showFeedbackResult();else hideLayer()});
    action(b,"Начать новую сессию","Запрос · состояние · симптомы · таймер",preSurvey);action(b,"Быстрая отметка","Интенсивность состояния без сессии",showSymptoms);action(b,"Физиология","Пульс и другие источники данных",()=>window.SetkaStandaloneV34?.showPhysio?.());
    const recent=data.sessions.slice(-3).reverse();if(recent.length){label(b,"Последние сессии");recent.forEach(s=>{const x=document.createElement("button"),free=!!(s.isExploration||s.sessionType==="exploration"||s.requestKey==="explore");x.className="st-action";x.innerHTML=free?`<b>Свободный просмотр</b><span>${dt(s.startedAt)} · без опросов · ${fmt(s.explorationActiveMs||s.afterFeedbackActiveMs||0)}</span>`:`<b>${esc(INTENTS.find(i=>i[0]===s.requestKey)?.[1]||"Сессия")}</b><span>${dt(s.startedAt)} · ${FACES.find(i=>i[0]===s.preState)?.[1]||"—"} → ${FACES.find(i=>i[0]===s.postState)?.[1]||"—"}${s.continuedAfterFeedback?` · +${fmt(s.afterFeedbackActiveMs||0)} свободно`:""}</span>`;x.onclick=()=>window.SetkaStandaloneV34?.showSessionDetail?.(s.id);b.appendChild(x)})}
  }

  function preSurvey(pendingConfig=null){
    const ui=window.SetkaStandaloneV34?.preSurvey;if(ui&&ui!==preSurvey)return ui(pendingConfig);
    if(activeSession&&["measured","after_feedback"].includes(activeSession.phase)){hideLayer();if(pendingConfig)Setka.openConfig?.(pendingConfig.config,pendingConfig.source);return}
    const b=screen("Начать сессию","Перед запуском фиксируем запрос, состояние и длительность.","ПЕРЕД СЕССИЕЙ",showToday);label(b,"Что тебе нужно сейчас?");const gi=options(b,INTENTS);label(b,"Как ты себя чувствуешь сейчас?");const gf=faces(b);label(b,"Длительность");const gd=options(b,DURATIONS),sg=[];
    if(activeSymptoms().length){label(b,"Интенсивность симптомов сейчас");activeSymptoms().forEach(s=>sg.push([s,intensity(b,s,s.lastIntensity||0)]))}
    const go=document.createElement("button");go.className="st-primary";go.textContent="Начать";go.onclick=()=>{const requestKey=gi(),preState=gf(),plannedSeconds=gd();if(!requestKey||!preState||!plannedSeconds)return;startSession({requestKey,preState,plannedSeconds,symptomGetters:sg,pendingConfig})};b.appendChild(go);
  }
  function startSession({requestKey,preState,plannedSeconds,symptomGetters=[],pendingConfig=null}){
    const now=Date.now(),sid=id("session");activeSession={id:sid,phase:"measured",localOffsetMinutes:localOffset(),requestKey,preState,postState:null,helped:null,plannedSeconds,startedAt:new Date(now).toISOString(),deadlineAt:plannedSeconds>0?new Date(now+plannedSeconds*1000).toISOString():null,feedbackPromptedAt:null,feedbackSubmittedAt:null,feedbackDelayMs:null,measuredActiveMs:0,afterFeedbackActiveMs:0,continuedAfterFeedback:false,continuationStartedAt:null,continuationEndedAt:null,completionReason:null,completed:false,endedAt:null,usage:[]};data.sessions.push(clone(activeSession));
    symptomGetters.forEach(([s,g])=>{const v=g();s.lastIntensity=v;data.checkins.push({id:id("check"),symptomId:s.id,sessionId:sid,phase:"pre",intensity:v,observedAt:new Date(now).toISOString(),localOffsetMinutes:localOffset()})});save();saveActive();lastTick=Date.now();lastInteraction=Date.now();recordEvent("session_start",{requestKey,preState,plannedSeconds,state:stateSnapshot()});startTicker();hideLayer();if(pendingConfig)Setka.openConfig?.(pendingConfig.config,pendingConfig.source);updateGameControls();
  }

  let ticker=0,lastTick=Date.now(),lastInteraction=Date.now();
  ["pointerdown","touchstart","keydown"].forEach(ev=>document.addEventListener(ev,()=>lastInteraction=Date.now(),{passive:true}));
  function startTicker(){clearInterval(ticker);ticker=setInterval(()=>{if(!activeSession)return;const now=Date.now(),dtm=Math.max(0,now-lastTick);lastTick=now;if(!document.hidden&&game.classList.contains("active")&&layer.classList.contains("hidden")){if(activeSession.phase==="measured")activeSession.measuredActiveMs+=dtm;if(activeSession.phase==="after_feedback")activeSession.afterFeedbackActiveMs+=dtm}if(activeSession.phase==="measured"){const timed=Number(activeSession.plannedSeconds)>0,left=timed?Math.max(0,activeSession.plannedSeconds*1000-(activeSession.measuredActiveMs||0)):null;timer.textContent=`${(INTENTS.find(x=>x[0]===activeSession.requestKey)?.[1]||"СЕССИЯ").toUpperCase()} · ${timed?fmt(left):"+"+fmt(activeSession.measuredActiveMs||0)}`;if(timed&&left<=0)postSurvey("timer")}else if(activeSession.phase==="after_feedback")timer.textContent=`СВОБОДНО · +${fmt(now-Date.parse(activeSession.continuationStartedAt||new Date().toISOString()))}`;updateSession();updateGameControls()},500)}
  function updateGameControls(){const inGame=game.classList.contains("active"),live=!!activeSession&&["measured","after_feedback"].includes(activeSession.phase);noteBtn.classList.toggle("show",inGame&&window.SetkaPatternRegistryV1?.get?.(Setka.getState?.()?.patternId)?.capabilities?.notes!==false);timer.classList.toggle("show",inGame&&live);quick.hidden=!inGame||!layer.classList.contains("hidden")||game.classList.contains("st34-hidden-ui");if(quick.hidden){moodChoices.hidden=true;moodQuick.setAttribute("aria-expanded","false")}nav.classList.toggle("hidden",inGame&&layer.classList.contains("hidden")&&(!window.__SETKA_SHEET_LAYOUT_V1__||game.classList.contains("st34-hidden-ui")))}
  timer.onclick=()=>{if(activeSession?.phase==="measured")postSurvey("early");else if(activeSession?.phase==="after_feedback")finishSession()};

  // Shared optional state rating card for the pre- and post-session forms.
  function sessionStateMarkCard(parent,s,initial=null,onChange=()=>{}){
    let marked=false,value=Number.isFinite(initial)?Math.min(10,Math.max(0,Math.round(initial))):null;
    const card=document.createElement("section");card.className="st34-rating-card";
    const head=document.createElement("div");head.className="st34-rating-head";
    const name=document.createElement("b");name.textContent=s.name;const val=document.createElement("span");val.className="st34-rating-value";head.append(name,val);card.append(head);
    const range=document.createElement("input");range.type="range";range.className="st-range";range.min="0";range.max="10";range.step="1";range.value=String(value??5);range.setAttribute("aria-label",s.name+" — от 0 до 10");card.append(range);
    const ends=document.createElement("div");ends.className="st34-rating-ends";ends.innerHTML="<span>0</span><span>10</span>";card.append(ends);
    const confirm=document.createElement("button");confirm.type="button";confirm.className="st34-rating-confirm";card.append(confirm);parent.append(card);
    function render(){val.textContent=value===null?"—":value+"/10";confirm.textContent=marked?"✓ Отмечено":"Отметить это состояние";confirm.classList.toggle("sel",marked);confirm.setAttribute("aria-pressed",String(marked));card.classList.toggle("marked",marked)}
    range.oninput=()=>{value=Number(range.value);render();if(marked)onChange(value)};
    confirm.onclick=()=>{if(!marked&&value===null)value=Number(range.value);marked=!marked;render();onChange(marked?value:null)};
    render();return()=>marked?value:null;
  }
  function postSurvey(reason="timer"){
    if(!activeSession||!["measured","feedback"].includes(activeSession.phase))return;activeSession.phase="feedback";activeSession.completionReason=reason;activeSession.feedbackPromptedAt=activeSession.feedbackPromptedAt||new Date().toISOString();updateSession();recordEvent("feedback_prompt",{reason,state:stateSnapshot()});
    const b=screen(reason==="timer"?"Время сессии прошло":"Сессия остановлена","Как изменилось твоё состояние? Все отметки по желанию.","ОЦЕНКА ПОСЛЕ",()=>{});b.classList.add("st34-survey-polished","st34-post-polished");label(b,"Как ты себя чувствуешь сейчас?");const gf=faces(b);let gh=()=>null;if(activeSession.requestKey){label(b,"Сессия помогла с запросом?");gh=options(b,[[0,"Нет"],[1,"Немного"],[2,"Да"]])}const sg=[];
    for(const s of data.symptoms||[]){const pre=data.checkins.slice().reverse().find(x=>x.sessionId===activeSession.id&&x.symptomId===s.id&&x.phase==="pre");if(pre){label(b,`${s.name} · было ${pre.intensity}/10`);sg.push([s,sessionStateMarkCard(b,s,pre.intensity)])}}
    const sb=document.createElement("button");sb.className="st-primary st34-survey-submit";sb.textContent="Завершить оценку";sb.onclick=()=>{const post=gf(),helped=gh();const now=Date.now();activeSession.postState=post;activeSession.helped=helped;activeSession.feedbackSubmittedAt=new Date(now).toISOString();activeSession.feedbackLocalOffsetMinutes=localOffset();activeSession.feedbackDelayMs=Math.max(0,now-Date.parse(activeSession.feedbackPromptedAt));activeSession.completed=true;activeSession.phase="done_feedback";sg.forEach(([s,g])=>{const v=g();if(v===null)return;s.lastIntensity=v;data.checkins.push({id:id("check"),symptomId:s.id,sessionId:activeSession.id,phase:"post",intensity:v,observedAt:new Date(now).toISOString(),localOffsetMinutes:localOffset()})});updateSession();recordEvent("feedback_submit",{postState:post,helped,state:stateSnapshot()});showFeedbackResult()};b.appendChild(sb);
  }
  function showFeedbackResult(){
    if(!activeSession)return showToday();const b=screen("Измерение сохранено","Основной участок завершён. Можно закончить или продолжить исследовать — продолжение останется в этой же сессии, но не войдёт в оценку до → после.","ГОТОВО",showToday);const pre=FACES.find(x=>x[0]===activeSession.preState)?.[1]||"—",post=FACES.find(x=>x[0]===activeSession.postState)?.[1]||"—";const card=document.createElement("div");card.className="st-card";card.innerHTML=`<div class="st-stat">${pre} → ${post}</div><div class="st-muted" style="margin-top:6px">Измеряемая активность ${fmt(activeSession.measuredActiveMs||0)}</div>`;b.appendChild(card);
    const cont=document.createElement("button");cont.className="st-primary";cont.textContent="Продолжить исследовать";cont.onclick=()=>{activeSession.phase="after_feedback";activeSession.continuedAfterFeedback=true;activeSession.continuationStartedAt=new Date().toISOString();updateSession();recordEvent("continuation_start",{state:stateSnapshot()});lastTick=Date.now();lastInteraction=Date.now();startTicker();hideLayer();updateGameControls()};b.appendChild(cont);
    const end=document.createElement("button");end.className="st-secondary";end.textContent="Закончить";end.onclick=finishSession;b.appendChild(end);
  }
  function finishSession(){if(!activeSession){(window.SetkaStandaloneV34?.showToday||showToday)();return}const now=new Date().toISOString();if(activeSession.phase==="after_feedback")activeSession.continuationEndedAt=now;activeSession.endedAt=now;recordEvent("session_end",{completed:activeSession.completed,measuredActiveMs:Math.round(activeSession.measuredActiveMs||0),afterFeedbackActiveMs:Math.round(activeSession.afterFeedbackActiveMs||0),state:stateSnapshot()});updateSession();activeSession=null;saveActive();clearInterval(ticker);ticker=0;updateGameControls();(window.SetkaStandaloneV34?.showToday||showToday)()}

  // Every entry point uses the same note record, ID and tombstone-aware store.
  function createNoteRecord(fields={}){
    const now=new Date().toISOString(),observedAt=fields.observedAt||now;
    const offset=fields.localOffsetMinutes??localOffset(),cycle=globalThis.SETKA_ALMA_CYCLE_LINK_V1?.noteLotus?.(observedAt,offset);
    return {id:id("note"),noteType:"text",text:"",observedAt,updatedAt:now,localOffsetMinutes:offset,...(cycle?{cycleContextV1:cycle}:{}),phase:"standalone",sessionId:null,sessionElapsedMs:null,requestKey:null,patternId:null,patternVersion:null,sourceType:"personal_note",sourceId:null,communityId:null,configHash:null,config:null,frame:null,state:null,...fields,observedAt}
  }
  function storeNoteRecord(n){
    if(!n?.id||Object.prototype.hasOwnProperty.call(data.settings?.noteDeletionsV1||{},String(n.id)))return false;
    const i=data.notes.findIndex(x=>String(x.id)===String(n.id));
    if(i<0)data.notes.push(n);else if(data.notes[i]!==n){if((Date.parse(data.notes[i].updatedAt)||0)>(Date.parse(n.updatedAt)||0))return false;const previous=data.notes[i];Object.assign(n,{...previous,...n});data.notes[i]=n}
    return true
  }
  // Drafts are transient UI state, not stored entities. Confirm uses existing observation types.
  function commitObservationDraft({trigger,events=[],states=[],mood=null,text=""}){
    if(window.__SETKA_SYNTHETIC_GAMEPLAY_V1__||storageState?.resetting)return null;
    const eventMap=new Map(),stateMap=new Map(),catalog=new Map((window.SetkaStandaloneV34.getLinkedEventCatalog?.()||[]).map(([key,label])=>[key,label]));
    for(const x of events){if(!catalog.has(x.key))return null;eventMap.set(x.key,{key:x.key,label:catalog.get(x.key)})}
    for(const x of states){const def=data.symptoms.find(v=>v.id===x.stateId||v.id===x.id);if(!def||def.active===false||!(x.intensity===null||Number.isInteger(x.intensity)&&x.intensity>=0&&x.intensity<=10))return null;stateMap.set(def.id,{def,intensity:x.intensity})}
    if(trigger==="event"&&!eventMap.size||trigger==="state"&&!stateMap.size||!["event","state"].includes(trigger)||!(mood===null||[1,2,3,4,5].includes(mood)))return null;
    text=String(text||"").trim().slice(0,5000);
    const now=new Date().toISOString(),offset=localOffset(),day=new Date(Date.parse(now)+offset*60000).toISOString().slice(0,10);
    const checks=[...stateMap.values()].map(({def,intensity})=>({id:id("check"),symptomId:def.id,phase:"standalone",sessionId:null,intensity,observedAt:now,localOffsetMinutes:offset,updatedAt:now}));
    const note=text?createNoteRecord({text,observedAt:now,localOffsetMinutes:offset,noteOriginV1:trigger,stateCheckinIds:checks.map(x=>x.id)}):null;
    const linked=[...eventMap.values()].map(x=>({...x,observedAt:now,localOffsetMinutes:offset})),records=[];
    if(trigger==="event"){for(const [i,x] of linked.entries())records.push({key:x.key,label:x.label,occurrenceId:id("occurrence"),selected:true,day,observedAt:now,localOffsetMinutes:offset,mood:i===0?mood:null,noteId:note?.id||null,stateCheckinIds:checks.map(x=>x.id)})}
    else{checks[0].linkedEventsV1=linked;if(mood!==null)checks[0].linkedMoodV1=mood}
    if(note&&!storeNoteRecord(note))return null;
    data.checkins.push(...checks);
    for(const {def,intensity} of stateMap.values())if(intensity!==null){def.lastIntensity=intensity;def.updatedAt=now}
    const created=records.map(p=>recordEvent("day_context_v1",p,false,false,true));save();
    for(const e of created)if(e)window.dispatchEvent(new CustomEvent("setka:standalone-event",{detail:e}));
    window.dispatchEvent(new Event("setka:v34-sync-request"));
    return {eventIds:records.map(x=>x.occurrenceId),checkIds:checks.map(x=>x.id),noteId:note?.id||null}
  }
  function noteComposer(){
    const st=stateSnapshot(),replaySnapshot=st?.view==="game"?window.SetkaPatternRegistryV1?.snapshot?.(st):null,
      phase=currentPhase(),req=activeSession?.requestKey||null,elapsedMs=elapsed(),session=activeSession?{id:activeSession.id,type:activeSession.isExploration||activeSession.sessionType==="exploration"?"exploration":"outcome"}:null,visitId=!activeSession&&st?.view==="game"?(window.SetkaStandaloneV34?.patternExposure?.visitId||null):null;
    const b=screen("Записать мысль","Снимок текущей конфигурации уже зафиксирован.","ЗАМЕТКА",()=>{hideLayer();updateGameControls()});
    const ta=document.createElement("textarea");ta.className="st-textarea";ta.placeholder="Что пришло сейчас?";b.appendChild(ta);
    const sb=document.createElement("button");sb.className="st-primary";sb.textContent="Сохранить";
    const status=document.createElement("p");status.className="st-muted";status.setAttribute("role","status");let note=null;
    const context=document.createElement("div");context.className="st-note-context-tools";b.append(context);let draftMood=null,draftEvents=[];const draftStates=new Map();
    const C=window.SetkaStandaloneV34;
    C.mountLinkedMoodPicker?.(context,()=>draftMood,v=>{if(note)return false;draftMood=v;return true});
    C.noteStatePicker?.(context,x=>{if(note)return false;draftStates.set(x.name.toLowerCase(),x);return true},()=>[...draftStates.values()].map(x=>x.name),{allowUnrated:true});
    C.mountLinkedEventPicker?.(context,()=>draftEvents,x=>{if(note)return false;draftEvents=x;return true});
    sb.onclick=async()=>{
      const text=ta.value.trim();if(!text)return;sb.disabled=true;
      if(!note){note=createNoteRecord({text,phase,sessionId:session?.id||null,sessionType:session?.type||null,visitId,noteOriginV1:"squish",
        sessionElapsedMs:elapsedMs,requestKey:req,patternId:st?.patternId||null,patternVersion:st?.patternVersion||1,
        sourceType:st?.sourceType||null,sourceId:st?.sourceId||null,communityId:st?.communityId||null,configHash:st?.configKey||null,
        config:st?.config?clone(st.config):null,frame:st?.frame??null,state:st,replaySnapshot})}
      else{note.text=text;note.updatedAt=new Date().toISOString()}
      if(!storeNoteRecord(note)){status.textContent="Эта запись была изменена или удалена в другом окне.";sb.disabled=false;return}
      if(draftMood!==null){note.noteMoodV1=draftMood;note.noteMoodAtV1=note.observedAt;note.noteMoodOffsetV1=note.localOffsetMinutes}
      for(const choice of draftStates.values())C.attachNoteMark?.(note,choice);
      if(draftEvents.length)C.applyLinkedEvents?.(note,draftEvents);
      const immediate=save(),durable=immediate||await persisting;
      if(!durable){status.textContent="Не удалось сохранить на устройстве. Текст остаётся здесь — попробуй ещё раз.";sb.disabled=false;return}
      recordEvent("note_create",{noteId:note.id,state:st});hideLayer();updateGameControls();
    };
    b.append(sb,status);
    window.SetkaNoteDictationV1?.attach(ta,sb);
  }
  noteBtn.onclick=noteComposer;

  function addSymptom(name){name=String(name||"").trim();if(!name)return;if(data.symptoms.some(x=>x.active!==false&&x.name.toLowerCase()===name.toLowerCase()))return;data.symptoms.push({id:id("sym"),name,active:true,lastIntensity:0,createdAt:new Date().toISOString()});save()}
  // Read-only projection of the latest explicit daily intensity. Null and removed
  // entries never enter averages or session measurements; raw edits stay in events.
  // Read-only canonical observations. Note metadata is projected by its original
  // ID, not copied into a second store; inherited note context is never a measurement.
  const {noteUnratedCheckins,stateObservations,moodObservations}=globalThis.SetkaObservationsV1;
  function measuredDayStateCheckins(d){return stateObservations(d,{includeUnrated:false})}
  function symptomStats(s,days=30){const cutoff=days?Date.now()-days*86400000:0,pts=measuredDayStateCheckins(data).filter(x=>x.symptomId===s.id&&Date.parse(x.observedAt)>=cutoff).sort((a,b)=>Date.parse(a.observedAt)-Date.parse(b.observedAt)),vals=pts.map(x=>Number(x.intensity));const avg=vals.length?vals.reduce((a,b)=>a+b,0)/vals.length:null,peak=vals.length?Math.max(...vals):null;const pairs=[];for(const sess of data.sessions.filter(x=>x.completed)){const pre=pts.find(x=>x.sessionId===sess.id&&x.phase==="pre"),post=pts.find(x=>x.sessionId===sess.id&&x.phase==="post");if(pre&&post)pairs.push(post.intensity-pre.intensity)}return{pts,avg,peak,meanDelta:pairs.length?pairs.reduce((a,b)=>a+b,0)/pairs.length:null,improved:pairs.filter(x=>x<0).length,same:pairs.filter(x=>x===0).length,worse:pairs.filter(x=>x>0).length}}
  function drawSymptomGraph(points){const c=document.createElement("canvas");c.className="st-graph";c.width=640;c.height=170;const x=c.getContext("2d"),w=c.width,h=c.height,p=16;x.fillStyle="#050505";x.fillRect(0,0,w,h);x.strokeStyle="rgba(255,255,255,.09)";x.lineWidth=1;for(let i=0;i<=5;i++){const yy=p+i*(h-p*2)/5;x.beginPath();x.moveTo(p,yy);x.lineTo(w-p,yy);x.stroke()}if(!points.length)return c;const min=Date.parse(points[0].observedAt),max=Date.parse(points.at(-1).observedAt),span=Math.max(1,max-min);const coords=points.map((q,i)=>({q,x:p+(Date.parse(q.observedAt)-min)/span*(w-p*2),y:p+(10-Number(q.intensity))/10*(h-p*2)}));x.strokeStyle="#fff";x.lineWidth=2.5;x.beginPath();coords.forEach((o,i)=>i?x.lineTo(o.x,o.y):x.moveTo(o.x,o.y));x.stroke();coords.forEach(o=>{x.beginPath();x.arc(o.x,o.y,o.q.phase==="standalone"?4:5,0,Math.PI*2);x.fillStyle=o.q.phase==="pre"?"#fff":o.q.phase==="post"?"#777":"#111";x.fill();x.strokeStyle="#fff";x.lineWidth=1.6;x.stroke()});return c}
  function showSymptoms(range=30){
    setNav("symptoms");const b=screen("Симптомы","Отмечай интенсивность в любое время. Белая точка — до сессии, серая — после, пустая — самостоятельная отметка.","ЛОКАЛЬНЫЙ ТРЕКЕР",showPatterns);
    const chips=document.createElement("div");chips.className="st-chiprow";[[7,"7 дней"],[30,"30 дней"],[0,"Всё"]].forEach(([v,t])=>{const bt=document.createElement("button");bt.className=`st-chip ${v===range?"active":""}`;bt.textContent=t;bt.onclick=()=>showSymptoms(v);chips.appendChild(bt)});b.appendChild(chips);
    const presets=document.createElement("div");presets.className="st-chiprow";PRESETS.forEach(n=>{if(data.symptoms.some(s=>s.active!==false&&s.name===n))return;const bt=document.createElement("button");bt.className="st-chip";bt.textContent=`+ ${n}`;bt.onclick=()=>{addSymptom(n);showSymptoms(range)};presets.appendChild(bt)});b.appendChild(presets);
    const form=document.createElement("div");form.className="st-row";form.innerHTML='<input class="st-input st-grow" placeholder="Свой симптом или состояние"><button class="st-opt" style="width:86px">Добавить</button>';b.appendChild(form);form.querySelector("button").onclick=()=>{addSymptom(form.querySelector("input").value);showSymptoms(range)};
    if(!data.symptoms.length){const e=document.createElement("div");e.className="st-empty";e.textContent="Добавь первое состояние, которое хочешь наблюдать.";b.appendChild(e);return}
    data.symptoms.filter(x=>x.active!==false).forEach(s=>{const stat=symptomStats(s,range),card=document.createElement("div");card.className="st-card";const latest=stat.pts.at(-1)?.intensity??s.lastIntensity??0;card.innerHTML=`<div class="st-row"><div class="st-grow"><b>${esc(s.name)}</b><div class="st-small">${stat.pts.length} отметок</div></div><div class="st-stat">${latest}/10</div></div><div class="st-grid" style="margin-top:10px">${mini(stat.avg==null?"—":stat.avg.toFixed(1),"СРЕДНЕЕ")}${mini(stat.peak==null?"—":stat.peak,"ПИК")}${mini(stat.meanDelta==null?"—":`${stat.meanDelta>0?"+":""}${stat.meanDelta.toFixed(1)}`,"Δ СЕССИЙ")}${mini(`${stat.improved}/${stat.same}/${stat.worse}`,"↓ / = / ↑")}</div>`;card.appendChild(drawSymptomGraph(stat.pts));const get=intensity(card,s,latest),saveBtn=document.createElement("button");saveBtn.className="st-secondary";saveBtn.style.height="40px";saveBtn.textContent="Отметить сейчас";saveBtn.onclick=()=>{const v=get();s.lastIntensity=v;data.checkins.push({id:id("check"),symptomId:s.id,sessionId:null,phase:"standalone",intensity:v,observedAt:new Date().toISOString(),localOffsetMinutes:localOffset()});save();recordEvent("symptom_checkin",{symptomId:s.id,intensity:v},false);showSymptoms(range)};card.appendChild(saveBtn);b.appendChild(card)})
  }

  function showNotes(){const b=screen("Заметки","Мысль хранится отдельно от ♥ и всегда знает точную конфигурацию, время и фазу.","МОЯ ПАМЯТЬ",showMe);if(!data.notes.length){b.innerHTML='<div class="st-empty">Пока заметок нет.</div>';return}data.notes.slice().reverse().forEach(n=>{const row=document.createElement("div");row.className="st-note";const linked=data.sessions.find(s=>s.id===n.sessionId),free=!!(linked?.isExploration||linked?.sessionType==="exploration"||n.sessionType==="exploration");row.innerHTML=`<div>${esc(n.text)}</div><div class="st-note-time">${dt(n.observedAt)} · ${linked?(free?"Сессия · Просто исследую":"Исследовательская сессия"):(n.visitId||n.patternId?"Просто посмотреть":"Без привязки к сессии")}${n.patternId?` · ${esc(Setka.getPatternTitle?.(n.patternId)||n.patternId)}`:""}</div>`;if(linked&&window.SetkaStandaloneV34?.showSessionDetail){const openSession=document.createElement("button");openSession.type="button";openSession.className="st-secondary";openSession.style.height="38px";openSession.textContent="Открыть сессию ↗";openSession.onclick=()=>window.SetkaStandaloneV34.showSessionDetail(linked.id);row.appendChild(openSession)}if(n.config){const open=document.createElement("button");open.className="st-secondary";open.style.height="38px";open.textContent="Открыть эту конфигурацию ↗";open.onclick=()=>{hideLayer();Setka.openConfig?.(n.config,{type:"memory",id:n.id,communityId:n.communityId||null})};row.appendChild(open)}b.appendChild(row)})}
  function showSessions(){const b=screen("Сессии","Измеряемая часть и добровольное продолжение хранятся отдельно внутри одной сессии.","ИСТОРИЯ",showMe);if(!data.sessions.length){b.innerHTML='<div class="st-empty">Сессий пока нет.</div>';return}data.sessions.slice().reverse().forEach(s=>{const row=document.createElement("button");row.className="st-action";const free=!!(s.isExploration||s.sessionType==="exploration"||s.requestKey==="explore"),il=INTENTS.find(x=>x[0]===s.requestKey)?.[1]||"Сессия";row.innerHTML=free?`<b>Свободный просмотр</b><span>${dt(s.startedAt)} · без опросов · ${fmt(s.explorationActiveMs||s.afterFeedbackActiveMs||0)}</span>`:`<b>${esc(il)} · ${Math.round((s.plannedSeconds||0)/60)} мин</b><span>${dt(s.startedAt)} · ${FACES.find(x=>x[0]===s.preState)?.[1]||"—"} → ${FACES.find(x=>x[0]===s.postState)?.[1]||"—"} · активность ${fmt(s.measuredActiveMs||0)}${s.continuedAfterFeedback?` · продолжение ${fmt(s.afterFeedbackActiveMs||0)}`:""}</span>`;row.onclick=()=>window.SetkaStandaloneV34?.showSessionDetail?.(s.id);b.appendChild(row)})}
  function showMe(){setNav("me");const b=screen("Я","Локальная память и исследовательские данные этого устройства.","БЕЗ ID",showPatterns);action(b,"Сессии",`${data.sessions.length} записано`,showSessions);action(b,"Путь / Replay",`${data.events.length} событий`,()=>window.SetkaStandaloneV34?.showJourney?.());action(b,"Инвайты","Локальный прототип веток приглашений",()=>window.SetkaStandaloneV34?.showInvites?.());action(b,"Зашифрованный резерв","Сохранить и восстановить личную историю без Supabase",()=>window.__SETKA_OFFLINE_BACKUP_V1__?.show?.());action(b,"Сбросить локальные данные","Удалит только данные автономной v34",resetLocal)}
  async function resetLocal(){const root=wrap.querySelector('#stBody');if(!await window.SetkaStandaloneV34?.inlineConfirm?.(root,{title:"Очистить историю на устройстве?",body:"Локальные сессии, состояния и заметки будут удалены.",accept:"Очистить историю"}))return;if(await clearLocalHistory())location.reload();else window.SetkaStandaloneV34?.inlineStatus?.(root,"Не удалось очистить историю.","error")}

  nav.addEventListener("click",e=>{const b=e.target.closest("button[data-p]");if(!b)return;recordEvent("nav",{page:b.dataset.p},false);if(b.dataset.p==="patterns")showPatterns();if(b.dataset.p==="today")showToday();if(b.dataset.p==="symptoms")showSymptoms();if(b.dataset.p==="me")showMe()});

  let lastGestureSample=0;
  window.addEventListener("setka:view",e=>{recordEvent("view",{view:e.detail?.view,state:stateSnapshot()},false);updateGameControls()});
  window.addEventListener("setka:library-page",e=>recordEvent("library_page",{page:e.detail?.page,state:stateSnapshot()},false));
  window.addEventListener("setka:pattern-open",e=>recordEvent("pattern_open",{sourceType:e.detail?.sourceType||null,sourceId:e.detail?.sourceId||null,communityId:e.detail?.communityId||null,state:stateSnapshot()}));
  window.addEventListener("setka:gesture-start",e=>recordEvent("gesture_start",{fingers:e.detail?.fingers,x:e.detail?.x,y:e.detail?.y,state:stateSnapshot()},true,true));
  window.addEventListener("setka:gesture-move",e=>{const now=Date.now();if(now-lastGestureSample<220)return;lastGestureSample=now;recordEvent("pattern_state",{reason:"gesture",fingers:e.detail?.fingers,state:stateSnapshot()},true,true)});
  window.addEventListener("setka:gesture-end",e=>recordEvent("gesture_end",{fingers:e.detail?.fingers,state:stateSnapshot()},true,true));
  window.addEventListener("setka:color",e=>recordEvent("color",{from:e.detail?.from,to:e.detail?.to,state:stateSnapshot()}));
  window.addEventListener("setka:favorite-saved",e=>recordEvent("favorite_save",{favoriteId:e.detail?.favorite?.id||null,state:stateSnapshot()}));
  window.addEventListener("setka:favorite-removed",e=>recordEvent("favorite_remove",{favoriteId:e.detail?.favorite?.id||null,state:stateSnapshot()}));
  window.addEventListener("setka:instructions-open",()=>recordEvent("instructions_open",{state:stateSnapshot()}));
  window.addEventListener("setka:instructions-close",()=>recordEvent("instructions_close",{state:stateSnapshot()}));
  document.addEventListener("visibilitychange",()=>recordEvent("visibility",{hidden:document.hidden},false));
  window.addEventListener("pagehide",()=>recordEvent("exit",{state:stateSnapshot()},false));

  function restore(){if(!activeSession)return;const r=data.sessions.find(x=>x.id===activeSession.id);if(!r){activeSession=null;saveActive();return}Object.assign(r,activeSession);if(activeSession.phase==="measured"&&activeSession.deadlineAt&&Date.now()>=Date.parse(activeSession.deadlineAt)){postSurvey("timer");return}if(activeSession.phase==="feedback"){postSurvey(activeSession.completionReason||"timer");return}if(activeSession.phase==="done_feedback"){showFeedbackResult();return}if(["measured","after_feedback"].includes(activeSession.phase)){lastTick=Date.now();lastInteraction=Date.now();startTicker();updateGameControls()}}

  window.SetkaStandaloneV34={
    getData:()=>data,createNoteRecord,storeNoteRecord,commitObservationDraft,stateObservations,noteUnratedCheckins,moodObservations,mergeStateRecords,mergeNoteDeletions,filterDeletedNotes,getActiveSession:()=>activeSession,persistActiveSession:saveActive,save,clearLocalHistory,ready:localReady,whenSaved:()=>persisting,storageStatus:()=>({...storageState}),recordEvent,stateSnapshot,showToday,showPatterns,showSymptoms,showMe,showNotes,showSessions,screen,hideLayer,setNav,preSurvey,startSession,sessionStateMarkCard,finishSession,showFeedbackResult,updateGameControls,INTENTS,FACES,DURATIONS,fmt,dt,esc,id,localOffset,
    addPhysioSample(sample){data.physio=data.physio||{samples:[],sources:[]};data.physio.samples.push(sample);if(data.physio.samples.length>10000)data.physio.samples.splice(0,data.physio.samples.length-10000);save()},
    setPublicCommunity(items){window.SetkaStandaloneV34.publicCommunity=Array.isArray(items)?items:[]},publicCommunity:[]
  };

  try{Setka.renderLibrary?.()}catch(_){}updateGameControls();restore();
})();
