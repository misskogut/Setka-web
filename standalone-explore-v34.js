(() => {
  "use strict";
  const C=window.SetkaStandaloneV34,Setka=window.SetkaApp;
  if(!C||!Setka)return;

  const clone=v=>v==null?v:JSON.parse(JSON.stringify(v));
  const esc=C.esc;
  const EXPLORE_KEY="explore";
  const ONE_YEAR_SECONDS=365*24*60*60;
  const originalStart=C.startSession.bind(C);
  const originalFinish=C.finishSession.bind(C);

  const style=document.createElement("style");
  style.textContent=`
    .st34-pre-compact{display:flex;flex-direction:column;gap:6px;min-height:0}.st34-pre-compact .st-label{font-size:12px;margin:7px 0 4px}.st34-pre-compact .st-options{display:flex;flex-wrap:wrap;gap:5px;margin:0}.st34-pre-compact .st-opt{width:auto;min-height:32px;height:auto;padding:6px 10px;font-size:11px;border-radius:12px}.st34-pre-compact .st-faces{gap:5px;margin:0}.st34-pre-compact .st-face{min-height:34px;height:38px;font-size:23px;padding:0}.st34-pre-compact .st34-pre-start{position:sticky;bottom:0;z-index:2;min-height:44px;height:44px;margin:6px 0 0;background:#fff;color:#111;box-shadow:0 -5px 14px #090909}.st34-pre-states{border:1px solid #39393c;border-radius:12px;margin-top:9px;padding:10px;font-size:12px}.st34-pre-states summary{cursor:pointer}.st34-pre-states>div{max-height:26vh;overflow:auto}.st34-pre-chips{display:flex;flex-wrap:wrap;gap:5px;margin-top:8px}.st34-pre-chips button,.st34-pre-value>button{min-height:33px;background:#232327;border:1px solid #444;color:#eee;border-radius:10px;padding:5px 8px;font-size:11px}.st34-pre-chips button.sel{background:#514364;color:#f5eaff}.st34-pre-value{padding:8px 0}.st34-pre-value>button{margin-top:6px}

    .st34-survey-polished .st-label{font-size:12px;font-weight:550;color:#b7b4bc;margin:19px 0 9px;line-height:1.35}
    .st34-survey-polished .st-options{gap:7px}.st34-survey-polished .st-opt{min-height:35px;height:auto;padding:8px 12px;border-radius:13px;background:#151515;border:1px solid #303030;color:#dedede;font-size:12px;line-height:1.2}
    .st34-survey-polished .st-opt.sel{background:#ddd0ef;border-color:#ddd0ef;color:#21192b}
    .st34-survey-polished .st-faces{gap:7px}.st34-survey-polished .st-face{height:45px;min-height:42px;border-radius:15px;background:#171719;border-color:#28282b;font-size:25px}
    .st34-survey-polished .st-face:not(.sel){filter:grayscale(1);opacity:.78;background:#171717;border-color:#303030}.st34-survey-polished .st-face.sel{filter:none;opacity:1;background:#40334d;border-color:#b9a1d2}
    .st34-pre-compact.st34-survey-polished{gap:14px}.st34-pre-compact .st34-pre-fields>.st-label:first-child{margin-top:3px}
    .st34-pre-compact .st-options{display:flex;flex-wrap:wrap}.st34-pre-compact .st-opt{flex:0 1 auto}
    .st34-survey-polished .st34-survey-submit{position:sticky;bottom:0;z-index:2;min-height:48px;height:48px;border-radius:17px;margin:16px 0 4px;background:#f7f5f8;color:#111;box-shadow:0 -8px 15px #0a0a0a;font-size:14px}
    .st34-pre-compact .st34-pre-start{margin-top:3px}
    .st34-pre-states{margin-top:20px;border-radius:16px;padding:13px;background:#141416;border-color:#303036;font-size:13px}
    .st34-pre-states summary{color:#dedce2;line-height:1.4}.st34-pre-states>div{max-height:32vh;overflow:auto;overscroll-behavior:contain}
    .st34-rating-card{margin:10px 0;padding:13px;background:#111113;border:1px solid #303033;border-radius:16px;display:grid;gap:8px}
    .st34-rating-card.marked{border-color:#8b75a9;background:#1d1923}.st34-rating-head{display:flex;align-items:center;justify-content:space-between;gap:10px}.st34-rating-head b{font-size:14px;font-weight:650;overflow-wrap:anywhere;min-width:0}.st34-rating-value{font-size:15px;color:#dedede;flex:none;font-variant-numeric:tabular-nums}
    .st34-rating-card .st-range{margin:0;accent-color:#aaa;min-height:22px}.st34-rating-ends{display:flex;justify-content:space-between;color:#88858e;font-size:10px;margin-top:-5px}
    .st34-rating-confirm{justify-self:start;border:1px solid #49434f;background:#222;color:#dedede;border-radius:12px;padding:8px 12px;min-height:35px;font-size:12px}.st34-rating-confirm.sel{background:#dac9ee;border-color:#dac9ee;color:#21172d}
    .st34-post-polished .st-options{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}.st34-post-polished .st-opt{padding-inline:5px}
    .st34-custom-time{display:grid;grid-template-columns:32px minmax(55px,1fr) 32px auto;gap:6px;align-items:center;background:#151518;border:1px solid #303036;border-radius:13px;padding:8px;margin-top:8px}
    .st34-custom-time[hidden]{display:none}.st34-custom-time button{min-height:34px;border:1px solid #3b3742;background:#232027;border-radius:9px;color:#e4dbee;font-size:13px;padding:4px 7px}.st34-custom-time .apply{background:#ddd0ef;color:#21192b}.st34-custom-time input{width:100%;min-width:0;box-sizing:border-box;border:1px solid #3b3742;border-radius:9px;background:#0e0e10;color:#fff;text-align:center;padding:7px;font-size:16px}.st34-time-hint{font-size:11px;color:#aaa5af;margin:8px 0 0}
    @media(max-height:680px){.st34-survey-polished .st-label{margin-top:13px}.st34-pre-states{margin-top:14px}.st34-pre-compact.st34-survey-polished{gap:8px}}
    .st34-pre-regular.hidden{display:none!important}
    .st34-explore-note{display:none;border:1px solid rgba(255,255,255,.14);border-radius:20px;background:#080808;padding:15px;margin:15px 0;color:rgba(255,255,255,.58);font-size:11px;line-height:1.5}
    .st34-explore-note.show{display:block}
    .st34-session-state-help{font-size:11px;line-height:1.45;color:rgba(255,255,255,.43);margin:-2px 0 10px}
    .st34-session-state{border:1px solid rgba(255,255,255,.14);border-radius:19px;background:#080808;padding:13px 13px 12px;margin:9px 0;transition:border-color .16s,background .16s}
    .st34-session-state.selected{border-color:rgba(255,255,255,.5);background:#0d0d0d}
    .st34-session-state-top{display:flex;align-items:center;gap:12px}
    .st34-session-state-name{font-size:15px;font-weight:650;line-height:1.2;flex:1;min-width:0}
    .st34-session-state-last{display:block;font-size:9px;font-weight:400;color:rgba(255,255,255,.34);margin-top:4px}
    .st34-session-yn{display:grid;grid-template-columns:44px 44px;border:1px solid rgba(255,255,255,.18);border-radius:17px;padding:2px;gap:2px;flex:none}
    .st34-session-yn button{height:29px;border:0;border-radius:14px;background:transparent;color:rgba(255,255,255,.42);font-size:10px}
    .st34-session-yn button.active{background:#fff;color:#000}
    .st34-session-state-range{display:none;margin-top:13px;padding-top:12px;border-top:1px solid rgba(255,255,255,.08)}
    .st34-session-state.selected .st34-session-state-range{display:block}
    .st34-session-state-value{display:flex;align-items:center;justify-content:space-between;font-size:11px;color:rgba(255,255,255,.46);margin-bottom:7px}
    .st34-session-state-value strong{font-size:20px;color:#fff}
    .st34-session-state-range input{width:100%}
    .st34-session-selection-count{font-size:10px;color:rgba(255,255,255,.42);margin:8px 0 2px;text-align:center}
  `;
  document.head.appendChild(style);

  function label(parent,text){const d=document.createElement("div");d.className="st-label";d.textContent=text;parent.appendChild(d)}
  function options(parent,list,onChange){
    let value=null;const w=document.createElement("div");w.className="st-options";
    for(const [v,t] of list){const b=document.createElement("button");b.className="st-opt";b.type="button";b.textContent=t;b.onclick=()=>{value=v;[...w.children].forEach(x=>x.classList.remove("sel"));b.classList.add("sel");onChange?.(v)};w.appendChild(b)}
    parent.appendChild(w);return()=>value;
  }
  function faces(parent){
    let value=null;const w=document.createElement("div");w.className="st-faces";
    for(const [v,t] of C.FACES){const b=document.createElement("button");b.className="st-face";b.type="button";b.textContent=t;b.onclick=()=>{value=v;[...w.children].forEach(x=>x.classList.remove("sel"));b.classList.add("sel")};w.appendChild(b)}
    parent.appendChild(w);return()=>value;
  }
  function durationSeconds(minutes){const n=Number(minutes);return Number.isInteger(n)&&n>=1&&n<=180?n*60:null}
  function durationPicker(parent){
    let value=null;const row=document.createElement("div");row.className="st-options";parent.append(row);
    const hint=document.createElement("p");hint.className="st34-time-hint";hint.textContent="Без таймера";parent.append(hint);
    const custom=document.createElement("div");custom.className="st34-custom-time";custom.hidden=true;
    const minus=document.createElement("button"),plus=document.createElement("button"),apply=document.createElement("button"),input=document.createElement("input");
    minus.type=plus.type=apply.type="button";minus.textContent="−";plus.textContent="+";minus.setAttribute("aria-label","Уменьшить время");plus.setAttribute("aria-label","Увеличить время");apply.textContent="Применить";apply.className="apply";
    input.type="number";input.min="1";input.max="180";input.step="1";input.inputMode="numeric";input.value="25";input.setAttribute("aria-label","Длительность в минутах");
    custom.append(minus,input,plus,apply);parent.append(custom);
    function paint(btn){for(const el of row.children){el.classList.toggle("sel",el===btn);el.setAttribute("aria-pressed",String(el===btn))}hint.textContent=value===null?"Без таймера":value/60+" мин · выбранное время"}
    for(const [v,t] of C.DURATIONS){const btn=document.createElement("button");btn.type="button";btn.className="st-opt";btn.textContent=t;btn.setAttribute("aria-pressed","false");btn.onclick=()=>{value=value===v?null:v;custom.hidden=true;customBtn.textContent="Своё";paint(value===null?null:btn)};row.append(btn)}
    const customBtn=document.createElement("button");customBtn.type="button";customBtn.className="st-opt";customBtn.textContent="Своё";customBtn.setAttribute("aria-pressed","false");row.append(customBtn);
    customBtn.onclick=()=>{custom.hidden=!custom.hidden};
    const free=document.createElement("button");free.type="button";free.className="st-opt";free.textContent="Без таймера";free.setAttribute("aria-pressed","false");free.onclick=()=>{value=null;custom.hidden=true;customBtn.textContent="Своё";paint(free)};row.append(free);
    const validate=()=>{apply.disabled=durationSeconds(input.value)===null;return !apply.disabled};
    const step=delta=>{const n=Number(input.value);input.value=String(Math.max(1,Math.min(180,(Number.isFinite(n)&&n>0?Math.round(n):25)+delta)));validate()};
    minus.onclick=()=>step(-1);plus.onclick=()=>step(1);input.oninput=validate;
    apply.onclick=()=>{if(!validate())return;value=durationSeconds(input.value);customBtn.textContent="Своё · "+value/60+" мин";custom.hidden=true;paint(customBtn)};
    return()=>value;
  }
  function activeStates(){return (C.getData().symptoms||[]).filter(x=>x.active!==false)}
  function latestFor(s){return (C.getData().checkins||[]).filter(x=>x.symptomId===s.id).sort((a,b)=>Date.parse(a.observedAt)-Date.parse(b.observedAt)).at(-1)||null}
  function stateSelector(parent,s,onChange){
    const last=latestFor(s),initial=last?Number(last.intensity):Number(s.lastIntensity||0);let selected=false;
    const card=document.createElement("div");card.className="st34-session-state";
    const top=document.createElement("div");top.className="st34-session-state-top";
    const name=document.createElement("div");name.className="st34-session-state-name";name.innerHTML=`${esc(s.name)}<span class="st34-session-state-last">${last?`Последняя отметка ${esc(C.dt(last.observedAt))} · ${initial}/10`:"Пока без отметок"}</span>`;top.appendChild(name);
    const yn=document.createElement("div");yn.className="st34-session-yn";const no=document.createElement("button"),yes=document.createElement("button");no.type=yes.type="button";no.textContent="Нет";yes.textContent="Да";no.className="active";yn.append(no,yes);top.appendChild(yn);card.appendChild(top);
    const range=document.createElement("div");range.className="st34-session-state-range";const value=document.createElement("div");value.className="st34-session-state-value";value.innerHTML=`<span>Интенсивность сейчас</span><strong>${initial}/10</strong>`;range.appendChild(value);const slider=document.createElement("input");slider.type="range";slider.min=0;slider.max=10;slider.step=1;slider.value=initial;slider.oninput=()=>value.querySelector("strong").textContent=`${slider.value}/10`;range.appendChild(slider);card.appendChild(range);parent.appendChild(card);
    function set(v){selected=!!v;card.classList.toggle("selected",selected);yes.classList.toggle("active",selected);no.classList.toggle("active",!selected);onChange?.()}
    no.onclick=()=>set(false);yes.onclick=()=>set(true);
    return{symptom:s,isSelected:()=>selected,getValue:()=>Number(slider.value)};
  }

  function markExplorationSession(pendingConfig=null){
    // Reuse the mature session lifecycle only as a container. Immediately convert it
    // into a non-outcome exploration session before any pattern is opened.
    originalStart({requestKey:EXPLORE_KEY,preState:null,plannedSeconds:ONE_YEAR_SECONDS,symptomGetters:[],pendingConfig:null});
    const s=C.getActiveSession(),d=C.getData();if(!s)return;
    const row=d.sessions.find(x=>x.id===s.id);
    Object.assign(s,{
      sessionType:"exploration",isExploration:true,phase:"after_feedback",
      preState:null,postState:null,helped:null,plannedSeconds:null,deadlineAt:null,
      feedbackPromptedAt:null,feedbackSubmittedAt:null,feedbackDelayMs:null,
      measuredActiveMs:0,afterFeedbackActiveMs:0,continuedAfterFeedback:false,
      continuationStartedAt:s.startedAt,continuationEndedAt:null,completionReason:null,completed:false
    });
    if(row)Object.assign(row,clone(s));
    C.persistActiveSession?.();
    const startEvent=[...(d.events||[])].reverse().find(e=>e.sessionId===s.id&&e.type==="session_start");
    if(startEvent)startEvent.payload={requestKey:EXPLORE_KEY,sessionType:"exploration",state:C.stateSnapshot?.()||null};
    C.save();
    C.recordEvent?.("exploration_start",{sessionType:"exploration",state:C.stateSnapshot?.()},true);
    C.updateGameControls?.();
    if(pendingConfig)Setka.openConfig?.(clone(pendingConfig.config),pendingConfig.source||{});
  }

  function finishExploration(origin="manual"){
    const s=C.getActiveSession();if(!s?.isExploration)return originalFinish();
    s.completed=true;s.explorationActiveMs=Number(s.afterFeedbackActiveMs)||0;s.completionReason=origin;s.continuationEndedAt=new Date().toISOString();
    const row=C.getData().sessions.find(x=>x.id===s.id);if(row)Object.assign(row,clone(s));C.save();
    C.recordEvent?.("exploration_complete",{durationMs:s.explorationActiveMs,origin,state:C.stateSnapshot?.()},true);
    return originalFinish();
  }
  C.finishSession=finishExploration;

  function preSurvey(pendingConfig=null){
    const active=C.getActiveSession();
    if(active&&["measured","after_feedback"].includes(active.phase)){C.hideLayer();if(pendingConfig)Setka.openConfig?.(clone(pendingConfig.config),pendingConfig.source);return}
    if(active?.phase==="feedback"||active?.phase==="done_feedback"){C.showToday();return}
    const b=C.screen("Начать сессию","Все отметки по желанию. Можно начать сразу.","ПЕРЕД СЕССИЕЙ",C.showToday);b.classList.add("st34-pre-compact","st34-survey-polished");
    const body=document.createElement("div");body.className="st34-pre-fields";b.append(body);
    label(body,"Что хочется сейчас?");const regular=document.createElement("div");regular.className="st34-pre-regular";
    let go;const getIntent=options(body,C.INTENTS,v=>{const explore=v===EXPLORE_KEY;regular.classList.toggle("hidden",explore);if(go)go.textContent=explore?"Начать исследование":"Начать сессию"});
    label(regular,"Как ты себя чувствуешь?");const getFace=faces(regular);
    label(regular,"Сколько времени?");const getDuration=durationPicker(regular);
    const states=activeStates(),chosen=new Map();
    if(states.length){const details=document.createElement("details");details.className="st34-pre-states";const summary=document.createElement("summary");summary.textContent="Какие состояния отслеживать?";details.append(summary);const panel=document.createElement("div");details.append(panel);regular.append(details);
      for(const s of states){const last=latestFor(s);C.sessionStateMarkCard(panel,s,last&&last.intensity!=null?Number(last.intensity):null,value=>{if(value===null)chosen.delete(s.id);else chosen.set(s.id,value);summary.textContent="Какие состояния отслеживать?"+(chosen.size?" · "+chosen.size:"")})}
    }
    body.append(regular);
    go=document.createElement("button");go.className="st-primary st34-pre-start st34-survey-submit";go.type="button";go.textContent="Начать сессию";b.append(go);
    go.onclick=()=>{if(go.disabled)return;go.disabled=true;const key=getIntent()||null;if(key===EXPLORE_KEY){markExplorationSession(pendingConfig);return}
      const preState=getFace()??null,plannedSeconds=getDuration()??null,selected=states.filter(s=>chosen.has(s.id)),symptomGetters=selected.map(s=>[s,()=>chosen.get(s.id)]);
      originalStart({requestKey:key,preState,plannedSeconds,symptomGetters,pendingConfig});
      const s=C.getActiveSession(),row=s?C.getData().sessions.find(x=>x.id===s.id):null;
      if(s){s.sessionType="outcome";s.isExploration=false;s.trackedSymptomIds=selected.map(x=>x.id);s.trackedSymptomNames=selected.map(x=>x.name)}
      if(row){row.sessionType="outcome";row.isExploration=false;row.trackedSymptomIds=[...(s?.trackedSymptomIds||[])];row.trackedSymptomNames=[...(s?.trackedSymptomNames||[])];C.persistActiveSession?.();C.save()}
      C.recordEvent?.("session_states_selected",{symptoms:selected.map(x=>({id:x.id,name:x.name,intensity:chosen.get(x.id)})),count:selected.length},true);
    };
  }
  C.preSurvey=preSurvey;

  // Exploration notes remain attached to the exploration session, but are not tagged as
  // a post-feedback outcome phase just because the core lifecycle container is reused.
  window.addEventListener("setka:standalone-event",e=>{
    if(e.detail?.type!=="note_create")return;const s=C.getActiveSession();if(!s?.isExploration)return;
    const n=C.getData().notes.find(x=>x.id===e.detail?.payload?.noteId);if(n){n.phase="exploration";n.sessionType="exploration";C.save()}
  });

  // The core timer is used as an elapsed exploration clock, not a deadline.
  function refreshExploreUI(){
    const s=C.getActiveSession(),timer=document.getElementById("st34Timer");if(!s?.isExploration)return;
    if(timer){const elapsed=Math.max(0,Date.now()-Date.parse(s.startedAt));timer.textContent=`ИССЛЕДОВАНИЕ · +${C.fmt(elapsed)}`}
    const finish=document.querySelector(".st34-finish-today span");if(finish)finish.textContent="Закончить свободное исследование";
  }
  setInterval(refreshExploreUI,240);

  document.addEventListener("click",e=>{
    const s=C.getActiveSession();if(!s?.isExploration)return;
    const target=e.target?.closest?.("#st34EndSession,#st34Timer,.st34-finish-today");if(!target)return;
    e.preventDefault();e.stopPropagation();e.stopImmediatePropagation?.();finishExploration(target.id||"today");
  },true);

  // Participant session screens: exploration has no ordinary outcome card.
  const nativeScreen=C.screen.bind(C);
  C.screen=function(title,copy="",kicker="SETKA",back){
    const body=nativeScreen(title,copy,kicker,back);
    setTimeout(()=>{
      if(kicker==="СЕССИЯ"){
        const session=(C.getData().sessions||[]).filter(s=>C.dt(s.startedAt)===copy).sort((a,b)=>Date.parse(b.startedAt)-Date.parse(a.startedAt))[0];
        if(session?.isExploration||session?.sessionType==="exploration"){
          const card=body.querySelector(":scope > .st-card");
          if(card)card.innerHTML=`<div class="st-row"><div class="st-grow"><b>Свободное исследование</b><div class="st-muted">Без оценки до → после</div></div></div><div class="st-user-metric">Время в SETKA: ${C.fmt((Number(session.measuredActiveMs)||0)+(Number(session.afterFeedbackActiveMs)||0))}</div>`;
        }
      }
      if(title==="История сессий"){
        for(const a of body.querySelectorAll(":scope > .st-action"))if((a.querySelector("b")?.textContent||"").trim()==="Просто исследую"){
          const span=a.querySelector("span");if(span)span.textContent=span.textContent.replace("без оценки","свободное исследование");
        }
      }
    },0);
    return body;
  };

  window.__SETKA_EXPLORE_V34__=true;
})();