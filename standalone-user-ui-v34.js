(() => {
  "use strict";
  const C=window.SetkaStandaloneV34,Setka=window.SetkaApp;
  if(!C||!Setka)return;

  // Participant-facing UI only. Research telemetry keeps recording in the background,
  // but raw events, phases, config hashes, replay internals and developer labels never
  // appear here.
  const original={
    showToday:C.showToday,
    showMe:C.showMe,
    showNotes:C.showNotes,
    showSessions:C.showSessions,
    showPhysio:C.showPhysio,
    showSessionDetail:C.showSessionDetail
  };
  const esc=C.esc,dt=C.dt,fmt=C.fmt;
  const clone=v=>v==null?v:JSON.parse(JSON.stringify(v));
  const intentLabel=k=>C.INTENTS.find(x=>x[0]===k)?.[1]||"Сессия";
  const face=v=>C.FACES.find(x=>x[0]===Number(v))?.[1]||"—";

  const style=document.createElement("style");
  style.textContent=`
    .st34-user-insight{border:1px solid rgba(255,255,255,.14);border-radius:22px;padding:17px;margin:10px 0;background:#090909}
    .st34-user-insight h3{font-size:15px;margin:0 0 8px}.st34-user-insight p{font-size:12px;line-height:1.5;color:rgba(255,255,255,.58);margin:0}
    .st34-user-pattern{display:flex;align-items:center;gap:12px}.st34-user-preview{width:72px;height:72px;border-radius:18px;border:1px solid rgba(255,255,255,.14);background:#000;flex:none}
    .st34-user-metric{font-size:11px;color:rgba(255,255,255,.52);line-height:1.5;margin-top:6px}
    .st34-note-card{position:relative;border:1px solid rgba(255,255,255,.16);border-radius:24px;background:#090909;padding:17px;margin:12px 0;overflow:hidden}
    .st34-note-text{font-size:20px;line-height:1.28;color:#fff;margin:0 0 8px;white-space:pre-wrap;overflow-wrap:anywhere}
    .st-note-editor-inline{display:grid;gap:10px;margin:0 0 24px}
    .st-note-editor-inline label{font-size:12px;color:rgba(255,255,255,.64)}
    .st-note-editor-inline textarea{min-height:106px;width:100%;box-sizing:border-box;resize:vertical}
    .st-note-editor-inline .st-row>.st-primary{width:100%;min-height:44px}
    .st-notes-feed-heading{font-size:15px;font-weight:550;margin:4px 0 8px;color:rgba(255,255,255,.78)}
    .st-notes-list{min-width:0}
    .st34-note-meta{font-size:11px;line-height:1.45;color:rgba(255,255,255,.42);margin-bottom:14px}
    .st34-note-header{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 0 12px}
    .st34-note-date{font-size:11px;line-height:1.45;color:rgba(255,255,255,.52);min-width:0;overflow-wrap:anywhere}
    .st34-note-actions{display:flex;flex:none;justify-content:flex-end;gap:6px;margin:0}
    .st34-note-actions[hidden]{display:none}
    .st34-note-actions button{width:36px;height:36px;display:grid;place-items:center;border:1px solid rgba(255,255,255,.14);background:#141414;color:#bdbdbd;border-radius:12px;padding:0;touch-action:manipulation}
    .st34-note-actions svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}
    .st34-note-actions button:active{color:#fff;background:#252525}
    .st34-note-edit-field{width:100%;box-sizing:border-box;min-height:100px}
    .st34-note-edit{display:grid;gap:8px;margin-bottom:12px}
    .st34-note-preview-button{display:block;width:100%;border:0;background:#000;padding:0;border-radius:18px;overflow:hidden;position:relative;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
    .st34-note-preview-button:active{transform:scale(.992)}
    .st34-note-preview{display:block;width:100%;aspect-ratio:1.42/1;background:#000}
    .st34-note-preview-label{padding:9px 4px 1px;text-align:center;font-size:9px;letter-spacing:.12em;color:rgba(255,255,255,.32)}
    .st34-note-open-mark{position:absolute;right:12px;bottom:12px;height:30px;padding:0 11px;border:1px solid rgba(255,255,255,.25);border-radius:15px;background:rgba(0,0,0,.62);display:flex;align-items:center;color:#fff;font-size:10px;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
    .st34-note-no-preview{border:1px dashed rgba(255,255,255,.13);border-radius:18px;padding:22px;text-align:center;color:rgba(255,255,255,.3);font-size:11px}
  `;
  document.head.appendChild(style);

  function action(c,title,sub,fn){
    const b=document.createElement("button");b.className="st-action";
    b.innerHTML=`<b>${esc(title)}</b><span>${esc(sub||"")}</span>`;
    b.onclick=fn;c.appendChild(b);return b;
  }
  function simpleCard(c,title,body){
    const d=document.createElement("div");d.className="st34-user-insight";
    d.innerHTML=`<h3>${esc(title)}</h3><p>${esc(body)}</p>`;c.appendChild(d);return d;
  }
  function sessionDuration(s){
    const measured=Number(s.measuredActiveMs)||0,after=Number(s.afterFeedbackActiveMs)||0;
    if(measured+after>0)return measured+after;
    const start=Date.parse(s.startedAt||0),end=Date.parse(s.endedAt||s.startedAt||0);
    return Number.isFinite(start)&&Number.isFinite(end)?Math.max(0,end-start):0;
  }
  function daypart(date){
    const h=new Date(date).getHours();
    if(h<6)return"ночью";if(h<12)return"утром";if(h<18)return"днём";return"вечером";
  }
  function usableSessions(){return C.getData().sessions.filter(s=>s.startedAt)}
  function current(){return C.getActiveSession()}


  function openNoteMoment(n){
    const replay=window.__SETKA_NOTE_REPLAY_V34__?.replayOf(n);
    if(!replay?.config||replay.unavailable)return;
    C.hideLayer();
    Setka.openConfig?.(clone(replay.config),{type:"memory",id:n.id,patternId:replay.pid,patternVersion:n.replaySnapshot?.patternVersion||n.patternVersion,schemaVersion:n.replaySnapshot?.schemaVersion,communityId:n.communityId||null,noteId:n.id,frame:replay.frame});
  }

  function noteActions(card,head,n){
    if(!n?.id)return;
    const controls=document.createElement("div");controls.className="st34-note-actions";
    const btn=(label,path)=>{const b=document.createElement("button");b.type="button";b.setAttribute("aria-label",label);b.title=label;b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+path+'</svg>';controls.appendChild(b);return b};
    const pencil=btn("Редактировать заметку",'<path d="m15 5 4 4M4 20l4-.8L20 7a2.8 2.8 0 0 0-4-4L4.8 15.8 4 20Z"/>');
    const trash=btn("Удалить заметку",'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 10v7m4-7v7"/>');
    card.querySelector(".st34-note-header").appendChild(controls);
    const current=()=>C.getData().notes.find(x=>String(x.id)===String(n.id));
    const isPublished=x=>x&&(x.publicPublished||["pending","published"].includes(x.publicModerationStatus));
    function allowed(){const x=current();if(!x)return false;if(isPublished(x)){C.inlineStatus(card,"Сначала сними заметку с публикации в сообществе.","error");return false}return true}
    const persist=async()=>{const immediate=C.save();return immediate||(C.whenSaved?await C.whenSaved():true)};
    function notify(type){C.recordEvent(type,{noteId:n.id},false);window.dispatchEvent(new CustomEvent("setka:v34-sync-request"));}
    function refresh(){
      if(card.closest("#stNotesFeed"))refreshNotesFeed();
      else if(card.isConnected){const row=current();if(row){const replacement=renderNoteCard(card.parentElement,row,{compact:true});card.replaceWith(replacement)}else card.remove()}
    }
    pencil.onclick=()=>{
      if(!allowed()||card.querySelector(".st34-note-edit"))return;
      const original=current(),form=document.createElement("form");form.className="st34-note-edit";
      const ta=document.createElement("textarea");ta.className="st-textarea st34-note-edit-field";ta.setAttribute("aria-label","Текст заметки");ta.maxLength=5000;ta.required=true;ta.value=original.text||"";
      const row=document.createElement("div");row.className="st-row";
      const cancel=document.createElement("button"),save=document.createElement("button");cancel.type="button";cancel.className="st-secondary";cancel.textContent="Отмена";save.type="submit";save.className="st-primary";save.textContent="Сохранить";
      row.append(cancel,save);form.append(ta,row);head.hidden=true;controls.hidden=true;head.after(form);ta.focus({preventScroll:true});
      cancel.onclick=()=>{form.remove();head.hidden=false;controls.hidden=false;refresh()};
      form.onsubmit=async e=>{e.preventDefault();if(save.disabled||!allowed())return;const text=ta.value.trim();if(!text){C.inlineStatus(form,"Напиши текст заметки.");return}
        save.disabled=cancel.disabled=true;const x=current();if(!x)return;
        // Preserve original date, session, pattern and exact replay snapshot.
        x.text=text;x.updatedAt=new Date(Math.max(Date.now(),(Date.parse(x.updatedAt)||0)+1)).toISOString();
        if(!await persist()){C.inlineStatus(form,"Не удалось сохранить изменения. Попробуй ещё раз.","error");save.disabled=cancel.disabled=false;return}
        notify("note_edit");form.remove();head.hidden=false;controls.hidden=false;refresh();
      };
    };
    trash.onclick=async()=>{
      if(!allowed()||trash.disabled)return;trash.disabled=pencil.disabled=true;
      const confirmed=await C.noteDeleteConfirm(card,{title:"Удалить заметку?",body:"Запись исчезнет из личной истории. Это действие нельзя отменить.",accept:"Удалить"});
      if(!confirmed||!card.isConnected||!allowed()){trash.disabled=pencil.disabled=false;if(trash.isConnected)trash.focus({preventScroll:true});return}
      const d=C.getData(),deleted=C.mergeNoteDeletions(d.settings,{noteDeletionsV1:{[String(n.id)]:new Date().toISOString()}});
      d.settings={...(d.settings||{}),noteDeletionsV1:deleted};d.notes=C.filterDeletedNotes(d.notes,deleted);
      if(!await persist()){C.inlineStatus(card,"Удаление ещё не удалось сохранить на устройстве. Повтори попытку после восстановления хранилища.","error");const retry=document.createElement("button");retry.type="button";retry.className="st-secondary";retry.textContent="Повторить удаление";retry.onclick=async()=>{if(await persist()){notify("note_delete");refresh()}};card.appendChild(retry);return}
      notify("note_delete");refresh();
    };
  }

  function renderNoteCard(parent,n,{compact=false}={}){
    const replay=window.__SETKA_NOTE_REPLAY_V34__?.replayOf(n);
    const card=document.createElement("article");card.className="st34-note-card";card.dataset.noteId=String(n.id);
    const context=[];
    if(n.requestKey)context.push(intentLabel(n.requestKey));
    if(n.sessionElapsedMs!=null&&n.sessionId)context.push(`${fmt(n.sessionElapsedMs)} от начала`);
    const header=document.createElement("div");header.className="st34-note-header";
    const date=document.createElement("time");date.className="st34-note-date";
    const observed=n.observedAt||n.createdAt;date.textContent=observed?dt(observed):"";
    if(observed&&Number.isFinite(Date.parse(observed)))date.dateTime=new Date(observed).toISOString();
    header.appendChild(date);card.appendChild(header);
    const head=document.createElement("div");
    head.innerHTML=`<div class="st34-note-text">${esc(n.text)}</div>${context.length?`<div class="st34-note-meta">${esc(context.join(" · "))}</div>`:""}`;
    noteActions(card,head,n);
    card.appendChild(head);if(n.contextRef?.type==="bio_demo"){const label=document.createElement("div");label.className="st34-note-meta";label.textContent="Демо · синтетическая биометрическая визуализация";card.appendChild(label);}if(["physio_connection","bio_demo"].includes(n.contextRef?.type)){const link=document.createElement("div");link.className="st34-note-meta";const sec=Math.floor(Math.max(0,Number(n.contextRef.offsetMs)||0)/1000);link.textContent=(n.contextRef.type==="bio_demo"?"Демо · ":"Пульс · ")+Math.floor(sec/60)+":"+String(sec%60).padStart(2,"0")+" · "+new Date(n.contextRef.observedAt).toLocaleString();card.appendChild(link);const jump=document.createElement('button');jump.type='button';jump.className='st-secondary';jump.textContent='Открыть момент сессии';jump.onclick=()=>{showPulse();if(!C.pulse?.openMoment?.(n.contextRef)){const root=document.getElementById('stPulseReal');if(root)C.inlineStatus(root,'Связанная запись пока недоступна на этом устройстве.','error')}};card.appendChild(jump);}
    if(C.noteStatePicker){
      const chips=document.createElement("div");chips.className="st34-note-state-chips";
      const row=()=>C.getData().notes.find(x=>String(x.id)===String(n.id))||n;
      const draw=()=>{chips.replaceChildren();for(const {state,check} of C.linkedNoteStates(row()))chips.appendChild(C.noteStateChip(state.name,check.intensity))};
      draw();card.appendChild(chips);
      if(n.id)C.noteStatePicker(card,async choice=>{
        const current=C.getData().notes.find(x=>String(x.id)===String(n.id));if(!current)return false;
        const check=C.attachStateToNote(current,choice);if(!check)return false;
        const immediate=C.save();if(!immediate&&C.whenSaved&&!await C.whenSaved()){C.inlineStatus(card,"Не удалось сохранить состояние. Попробуй ещё раз.","error");return false}
        draw();window.dispatchEvent(new CustomEvent("setka:v34-sync-request"));return true;
      },()=>C.linkedNoteStates(row()).map(x=>x.state.name));
    }
    if(replay?.config&&!replay.unavailable){
      const open=document.createElement("button");open.type="button";open.className="st34-note-preview-button";open.setAttribute("aria-label","Открыть паттерн в момент заметки");
      const canvas=document.createElement("canvas");canvas.className="st34-note-preview";canvas.width=720;canvas.height=500;open.appendChild(canvas);
      const mark=document.createElement("span");mark.className="st34-note-open-mark";mark.textContent="Открыть ↗";open.appendChild(mark);
      open.onclick=()=>openNoteMoment(n);card.appendChild(open);
      const label=document.createElement("div");label.className="st34-note-preview-label";label.textContent="ПАТТЕРН В МОМЕНТ ЗАМЕТКИ";card.appendChild(label);
      requestAnimationFrame(()=>{try{Setka.renderPreview?.(canvas,clone(replay.config),replay.frame,replay.pid)}catch(e){console.warn("SETKA note preview failed",e)}});
    }else if(!compact||replay?.unavailable){
      const empty=document.createElement("div");empty.className="st34-note-no-preview";empty.textContent=replay?.unavailable?"Эта версия паттерна недоступна. Заметка и настройки сохранены.":n.noteType==="text"?"Заметка без паттерна":"У этой старой заметки визуальный момент не сохранился";card.appendChild(empty);
    }
    parent.appendChild(card);return card;
  }

  function showToday(){
    C.setNav("today");
    const d=C.getData(),s=current();
    const b=C.screen("Сегодня","Что хочется изменить или исследовать сейчас?","SETKA",C.showPatterns);

    if(s){
      if(s.phase==="feedback"){
        action(b,"Продолжить оценку","Остался последний короткий шаг",()=>original.showToday());
      }else if(s.phase==="done_feedback"){
        action(b,"Посмотреть результат сессии","Состояние до и после уже сохранено",()=>C.showFeedbackResult());
      }else if(["measured","after_feedback"].includes(s.phase)){
        action(b,"Вернуться в текущую сессию",`${intentLabel(s.requestKey)} · ${fmt(sessionDuration(s))}`,()=>C.hideLayer());
      }
    }

    action(b,"Начать сессию","Выбрать запрос, состояние и время",()=>C.preSurvey());
    action(b,"Отметить состояние","Быстро записать, как ты себя чувствуешь сейчас",()=>C.showSymptoms());

    const sessions=usableSessions();
    if(sessions.length>=2)action(b,"Мои наблюдения","Что SETKA уже заметила в твоём использовании",showInsights);

    const recent=sessions.slice(-3).reverse();
    if(recent.length){
      const label=document.createElement("div");label.className="st-label";label.textContent="Недавние сессии";b.appendChild(label);
      for(const x of recent){
        const title=intentLabel(x.requestKey),mood=(x.preState||x.postState)?`${face(x.preState)} → ${face(x.postState)}`:"";
        action(b,title,[dt(x.startedAt),mood,fmt(sessionDuration(x))].filter(Boolean).join(" · "),()=>showSessionDetail(x.id));
      }
    }
  }

  function chronologicalNotes(rows){
    const time=n=>{const value=Date.parse(n.observedAt||n.createdAt||"");return Number.isFinite(value)?value:-Infinity};
    return (Array.isArray(rows)?rows:[]).filter(n=>n&&typeof n==="object").map((n,i)=>({n,i})).sort((a,b)=>time(b.n)-time(a.n)||b.i-a.i).map(x=>x.n);
  }

  // Refresh just the timeline, never the editor or its in-flight save.
  function refreshNotesFeed(){
    const list=document.querySelector("#st34Layer #stNotesFeed");if(!list||list.querySelector(".st34-note-edit,.st34-note-state-picker.open")||document.getElementById("st34NoteDeleteConfirm"))return;
    const phase=window.__SETKA_PRIVATE_CORPUS_V40__?.status?.()?.loadState;
    const pending=list.closest("#stBody")?.querySelector(".st-note-editor")?.dataset.pendingNoteId;
    const notes=chronologicalNotes(C.getData().notes).filter(n=>String(n.id)!==pending);
    list.replaceChildren();
    if(phase==="loading"||phase==="error"){
      const message=document.createElement("div");message.className="st-empty st-account-archive-message";
      message.textContent=phase==="loading"?"Загружаем твои заметки из аккаунта SETKA…":"Не удалось загрузить архив аккаунта. Сохранённые данные не удалены.";
      list.appendChild(message);
      if(phase==="error"){const retry=document.createElement("button");retry.type="button";retry.className="st-secondary";retry.textContent="Повторить загрузку";retry.onclick=()=>window.__SETKA_PRIVATE_CORPUS_V40__?.ensureHydrated?.();list.appendChild(retry)}
    }
    if(!notes.length){if(phase!=="loading"&&phase!=="error")list.innerHTML='<div class="st-empty">Здесь появятся твои сохранённые заметки.</div>';return}
    for(const n of notes)renderNoteCard(list,n);
  }

  function showNotes(){
    C.setNav("notes");
    const b=C.screen("Заметки","","МОЯ ПАМЯТЬ",showMe);
    const form=document.createElement("form");form.className="st-note-editor st-note-editor-inline";
    form.innerHTML='<label for="stPlainNoteText">Новая заметка</label><textarea id="stPlainNoteText" class="st-textarea" placeholder="Что хочется записать?" required maxlength="5000"></textarea><div class="st-row"><button type="submit" class="st-primary">Сохранить заметку</button></div>';
    b.appendChild(form);let note=null;
    const field=form.querySelector("textarea"),submit=form.querySelector('[type="submit"]');
    window.SetkaNoteDictationV1?.attach(field,submit);
    const draftStates=new Map(),draftChips=document.createElement("div");draftChips.className="st34-note-state-chips";
    const drawDraft=()=>{draftChips.replaceChildren();for(const [key,choice] of draftStates){const chip=C.noteStateChip(choice.name,choice.intensity),remove=document.createElement("button");remove.type="button";remove.setAttribute("aria-label","Убрать "+choice.name);remove.textContent="×";remove.onclick=()=>{if(note)return;draftStates.delete(key);drawDraft()};chip.appendChild(remove);draftChips.appendChild(chip)}};
    const actions=form.querySelector(".st-row");form.insertBefore(draftChips,actions);
    if(C.noteStatePicker){const picker=C.noteStatePicker(form,choice=>{draftStates.set(choice.name.toLowerCase(),choice);drawDraft();return true},()=>[...draftStates.values()].map(x=>x.name));form.insertBefore(picker,actions)}
    // No autofocus on opening: the full feed remains visible, keyboard only on tap.
    form.onsubmit=async e=>{
      e.preventDefault();const text=field.value.trim();if(!text){C.inlineStatus(form,"Напиши текст заметки.");return}
      submit.disabled=true;
      const d=C.getData();
      if(!note){const now=new Date().toISOString();note={id:C.id("note"),noteType:"text",text,observedAt:now,updatedAt:now,localOffsetMinutes:C.localOffset(),phase:"standalone",sessionId:null,sessionElapsedMs:null,requestKey:null,patternId:null,patternVersion:null,sourceType:"personal_note",sourceId:null,communityId:null,configHash:null,config:null,frame:null,state:null};d.notes.push(note)}
      else{note.text=text;note.updatedAt=new Date().toISOString();const row=d.notes.find(n=>n.id===note.id);if(row)Object.assign(row,note);else d.notes.push(note)}
      for(const choice of draftStates.values())C.attachStateToNote?.(note,choice);
      form.dataset.pendingNoteId=String(note.id);
      C.save();C.inlineStatus(form,"Сохраняем заметку…");
      const saved=C.whenSaved?await C.whenSaved():true;window.dispatchEvent(new CustomEvent("setka:v34-sync-request"));
      if(saved){
        const id=note.id;note=null;delete form.dataset.pendingNoteId;draftStates.clear();drawDraft();field.value="";field.blur();
        C.recordEvent("note_create",{noteId:id,noteType:"text",patternId:null,state:null},false);
        C.inlineStatus(form,"Заметка сохранена.");
        refreshNotesFeed();
      }else C.inlineStatus(form,"Пока не удалось сохранить заметку на устройстве. Текст остаётся здесь; попробуй сохранить ещё раз.","error");
      submit.disabled=false;
    };
    const heading=document.createElement("h3");heading.className="st-notes-feed-heading";heading.textContent="История заметок";b.appendChild(heading);
    const list=document.createElement("div");list.id="stNotesFeed";list.className="st-notes-list";list.setAttribute("role","feed");list.setAttribute("aria-label","История заметок от новых к старым");b.appendChild(list);
    refreshNotesFeed();
  }

  function showSessions(){
    C.setNav("me");const sessions=usableSessions().slice().reverse();
    const b=C.screen("История сессий","Твоя история использования SETKA — без технических данных.","МОЯ ИСТОРИЯ",showMe);
    if(!sessions.length){b.innerHTML='<div class="st-empty">Сессий пока нет.</div>';return}
    for(const s of sessions){
      const mood=(s.preState||s.postState)?`${face(s.preState)} → ${face(s.postState)}`:"без оценки";
      action(b,intentLabel(s.requestKey),`${dt(s.startedAt)} · ${mood} · ${fmt(sessionDuration(s))}`,()=>showSessionDetail(s.id));
    }
  }

  function sessionUsage(s){
    const map=new Map();
    for(const u of s.usage||[]){
      if(!u?.config)continue;
      const key=u.configKey||Setka.configKey?.(u.config)||JSON.stringify(u.config);
      let r=map.get(key);if(!r){r={key,config:clone(u.config),ms:0,saved:false};map.set(key,r)}
      r.ms+=Number(u.durationMs)||0;r.saved=r.saved||!!u.saved;
    }
    return [...map.values()].sort((a,b)=>b.ms-a.ms);
  }

  function pulseForSession(sid){
    const a=(C.pulse?.realHeartRates(C.getData().physio?.samples)||[]).filter(x=>x.sessionId===sid);
    if(!a.length)return null;const vals=a.map(x=>Number(x.value));
    return{avg:Math.round(vals.reduce((p,q)=>p+q,0)/vals.length),min:Math.min(...vals),max:Math.max(...vals)};
  }

  function showSessionDetail(sid){
    C.setNav("me");const d=C.getData(),s=d.sessions.find(x=>x.id===sid);if(!s)return showSessions();
    const b=C.screen(intentLabel(s.requestKey),dt(s.startedAt),"СЕССИЯ",showSessions);
    const mood=document.createElement("div");mood.className="st-card";
    mood.innerHTML=`<div class="st-row"><div class="st-grow"><b>Состояние</b><div class="st-muted">До → после</div></div><div class="st-stat">${face(s.preState)} → ${face(s.postState)}</div></div><div class="st-user-metric">Время в SETKA: ${fmt(sessionDuration(s))}</div>`;
    b.appendChild(mood);

    const usage=sessionUsage(s);
    if(usage.length){
      const l=document.createElement("div");l.className="st-label";l.textContent="Паттерны этой сессии";b.appendChild(l);
      usage.slice(0,5).forEach((u,i)=>action(b,i===0?"Самый используемый вариант":"Ещё один вариант",`${fmt(u.ms)}${u.saved?" · сохранён ♥":""}`,()=>{C.hideLayer();Setka.openConfig?.(clone(u.config),{type:"history",id:`${sid}-${i}`,sessionId:sid})}));
    }

    const notes=d.notes.filter(n=>n.sessionId===sid);
    if(notes.length){
      const l=document.createElement("div");l.className="st-label";l.textContent="Заметки";b.appendChild(l);
      for(const n of notes)renderNoteCard(b,n,{compact:true});
    }

    const p=pulseForSession(sid);
    if(p)simpleCard(b,"Пульс во время сессии",`В среднем ${p.avg} уд/мин, диапазон ${p.min}–${p.max}. Это просто наблюдение за этой сессией, без вывода о причине изменений.`);
  }

  function observationData(){
    const sessions=usableSessions(),req=new Map(),pre=new Map(),parts=new Map(),usage=new Map();
    let improved=0,comparable=0;
    for(const s of sessions){
      if(s.requestKey)req.set(s.requestKey,(req.get(s.requestKey)||0)+1);
      if(s.preState)pre.set(Number(s.preState),(pre.get(Number(s.preState))||0)+1);
      parts.set(daypart(s.startedAt),(parts.get(daypart(s.startedAt))||0)+1);
      if(s.preState!=null&&s.postState!=null&&Number.isFinite(Number(s.preState))&&Number.isFinite(Number(s.postState))){comparable++;if(Number(s.postState)>Number(s.preState))improved++}
      for(const u of s.usage||[]){
        if(!u?.config)continue;const key=u.configKey||Setka.configKey?.(u.config)||JSON.stringify(u.config);
        let r=usage.get(key);if(!r){r={key,config:clone(u.config),ms:0,sessions:new Set(),requests:new Map(),saved:false};usage.set(key,r)}
        r.ms+=Number(u.durationMs)||0;r.sessions.add(s.id);r.saved=r.saved||!!u.saved;
        if(s.requestKey)r.requests.set(s.requestKey,(r.requests.get(s.requestKey)||0)+1);
      }
    }
    const top=m=>[...m.entries()].sort((a,b)=>b[1]-a[1])[0]||null;
    const patterns=[...usage.values()].sort((a,b)=>b.ms-a.ms);
    return{sessions,topReq:top(req),topPre:top(pre),topPart:top(parts),patterns,improved,comparable};
  }

  function showInsights(){
    C.setNav("me");const x=observationData();
    const b=C.screen("Мои наблюдения","SETKA собирает твою историю в понятные закономерности. Здесь нет скрытых технических показателей — только то, что может быть полезно тебе.","ДЛЯ МЕНЯ",showMe);
    if(x.sessions.length<2){simpleCard(b,"Пока рано делать выводы","После нескольких сессий здесь появятся твои повторяющиеся запросы, состояния и любимые варианты паттернов.");return}

    if(x.topReq)simpleCard(b,"Чаще всего ты приходишь с запросом",`${intentLabel(x.topReq[0])}. Это встречалось в ${x.topReq[1]} из ${x.sessions.length} сессий.`);
    if(x.topPre)simpleCard(b,"Чаще всего в начале",`Ты отмечала состояние ${face(x.topPre[0])}. Со временем можно будет сравнить, какие паттерны ты выбираешь именно в таком состоянии.`);
    if(x.topPart)simpleCard(b,"Твой привычный момент",`Чаще всего SETKA открывается ${x.topPart[0]}.`);
    if(x.comparable>=2)simpleCard(b,"Что происходило после сессий",`В ${x.improved} из ${x.comparable} сессий итоговая самооценка была выше начальной. Это наблюдение по твоим отметкам, а не доказательство причины.`);

    if(x.patterns.length){
      const l=document.createElement("div");l.className="st-label";l.textContent="Твои наиболее используемые варианты";b.appendChild(l);
      x.patterns.slice(0,3).forEach((p,i)=>{
        const req=[...p.requests.entries()].sort((a,b)=>b[1]-a[1])[0];
        const sub=[fmt(p.ms),`${p.sessions.size} сесс.`,req?`чаще при «${intentLabel(req[0])}»`:"",p.saved?"сохранён ♥":""].filter(Boolean).join(" · ");
        action(b,i===0?"Чаще всего":"Следующий по времени",sub,()=>{C.hideLayer();Setka.openConfig?.(clone(p.config),{type:"personal",id:p.key})});
      });
    }
  }

  function showPulse(){
    C.setNav("pulse");
    const b=C.screen("Пульс","Измерения настоящего датчика и их связь с твоими сессиями.","МОИ ДАННЫЕ",showMe);
    const root=document.createElement("div");root.id="stPulseReal";b.appendChild(root);
    if(C.pulse)C.pulse.render();else root.innerHTML='<div class="st-empty">Подготавливаем подключение датчика…</div>';
  }
  window.addEventListener("setka:pulse-ready",()=>{if(document.querySelector("#st34Layer .st-title")?.textContent==="Пульс")C.pulse?.render()});

  async function resetLocal(){
    const root=document.querySelector("#st34Layer #stBody");
    if(!await C.inlineConfirm(root,{title:"Очистить историю на устройстве?",body:"Локальные сессии, состояния и заметки будут удалены. Сохранённый архив аккаунта останется на сервере.",accept:"Очистить историю"}))return;
    if(await C.clearLocalHistory())location.reload();else C.inlineStatus(root,"Не удалось очистить историю. Попробуй ещё раз.","error");
  }

  function showMe(){
    C.setNav("me");const d=C.getData(),sessions=usableSessions();
    const b=C.screen("Я","Твоя история, сохранённые мысли и персональные наблюдения SETKA.","МОЯ SETKA",C.showPatterns);
    const phase=window.__SETKA_PRIVATE_CORPUS_V40__?.status?.()?.loadState;
    if(phase==="loading"||phase==="error"){
      const notice=document.createElement("div");notice.className="st-card st-account-archive-message";
      notice.textContent=phase==="loading"?"Загружаем личную историю из аккаунта SETKA…": "Облачный архив пока недоступен. На этом устройстве показаны только уже сохранённые данные.";
      b.appendChild(notice);
    }
    if(sessions.length>=2)action(b,"Мои наблюдения","Какие запросы, состояния и паттерны повторяются",showInsights);
    else action(b,"Мои наблюдения","Появятся после нескольких сессий",showInsights);
    action(b,"История сессий",phase==="loading"&&!sessions.length?"Загружаем из аккаунта…":`${sessions.length} ${sessions.length===1?"сессия":"сессий"}`,showSessions);
    action(b,"Заметки",phase==="loading"&&!d.notes.length?"Загружаем из аккаунта…":`${d.notes.length} сохранено`,showNotes);
    action(b,"Пульс","Дополнительные наблюдения с совместимого датчика",showPulse);
    action(b,"Очистить мою историю","Удалить данные этой копии с устройства",resetLocal);
  }

  C.showToday=showToday;
  C.showMe=showMe;
  // An archive may finish loading after Notes is already open. Repaint that view without losing data.
  for(const event of ["setka:v40-private-corpus-load","setka:v40-private-corpus-restored","setka:guest-archive-restored","setka:personal-archive-restored","setka:states-restored"])window.addEventListener(event,()=>{
    const layer=document.getElementById("st34Layer"),title=layer?.querySelector(".st-title")?.textContent?.trim();
    if(!layer||layer.classList.contains("hidden"))return;
    // Do not discard drafts if an account refresh finishes while the user is typing.
    if(title==="Заметки")refreshNotesFeed();
    else if(title==="Я")showMe();
  });
  C.showNotes=showNotes;
  C.refreshNotesFeed=refreshNotesFeed;
  C.showSessions=showSessions;
  C.showSessionDetail=showSessionDetail;
  C.showPhysio=showPulse;
  C.showUserInsights=showInsights;
  C.renderParticipantNoteCard=renderNoteCard;

  // Core v34 registered its bottom-nav listener before this module. Intercept only
  // Today / Me in capture phase so those tabs always use the participant-facing views.
  document.addEventListener("click",e=>{
    const btn=e.target?.closest?.("#st34Nav button[data-p]");if(!btn)return;
    if(btn.dataset.p!=="today"&&btn.dataset.p!=="me")return;
    e.preventDefault();e.stopImmediatePropagation();
    if(btn.dataset.p==="today")showToday();else showMe();
  },true);

  window.__SETKA_PARTICIPANT_UI_V34__=true;
})();
