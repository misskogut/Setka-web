(()=>{"use strict";
const C=window.SetkaStandaloneV34,scope=window.SetkaDataScopeV1;
if(!C||!scope?.key||window.SetkaAIBridgeV1)return;
const KEY=scope.key("setka:ai-bridge:v1"), PAIRKEY=scope.key("setka:ai-pair:v1"),names={note:"Заметки",event:"События",state:"Состояния",mood:"Настроение"};
const publicExample={"id":7554825192,"body":"## Наука о тебе · тестовый материал от Джарвиса\n\n**Задание:** [тестовая запись №7554802607](https://github.com/misskogut/Setka-web/issues/144#issuecomment-7554802607)\n\n# Усталость с хорошим послевкусием\n\nВесь день ты занималась творчеством, а к его концу обнаружила любопытное сочетание: сил стало меньше, но настроение осталось прекрасным. На первый взгляд кажется, что эти ощущения должны противоречить друг другу. Однако наша психика устроена интереснее.\n\nПредставь, как человек заканчивает рисовать картину, сочиняет мелодию или наконец находит форму для идеи, которую долго не мог выразить. Работа может потребовать немало внимания и усилий, а удовольствие от самого процесса или результата при этом никуда не исчезает.\n\nВ психологии мотивации существует понятие «парадокс усилия». Обычно мы стараемся избегать лишних усилий, но иногда именно деятельность, требующая от нас вложений, приобретает особую ценность. Исследователи показывают, что усилие может быть одновременно затратным и субъективно значимым. Это один из возможных ракурсов, через которые интересно рассмотреть твой творческий день.\n\nЕсть и другая сторона. Настроение не является простым индикатором оставшихся сил. В психологии эмоций различают приятность переживания и уровень активации. Усталость не сводится к низкой активации, но это различие помогает понять, почему ощущение усталости не обязано перечёркивать положительный эмоциональный фон.\n\nЛюбопытно, что один день можно переживать сразу в нескольких измерениях: насколько утомительной была деятельность, насколько она увлекала и насколько приятно вспоминать о ней. Эти измерения не обязательно совпадают. Из одной записи нельзя установить, какой именно механизм объясняет твоё состояние, но можно увидеть, что усталость и радость вполне способны сосуществовать.\n\n**Иногда усталость рассказывает о затраченных усилиях, а настроение — о том, как мы воспринимаем прожитый день. Это две разные части одной истории.**\n\n### Научная основа\n- Inzlicht, Shenhav & Olivola (2018). [The Effort Paradox: Effort Is Both Costly and Valued](https://pubmed.ncbi.nlm.nih.gov/29477776/).\n- Posner, Russell & Peterson (2005). [The circumplex model of affect](https://pmc.ncbi.nlm.nih.gov/articles/PMC2367156/).\n\n---\nСтатус: обработано. Источник: личный ИИ (ChatGPT). Синтетический тест, не медицинское заключение. Только предоставленная тестовая запись; другой личный контекст не использован.","url":"https://github.com/misskogut/Setka-web/issues/144#issuecomment-7554825192"};
function parseReply(raw,requests){
 if(typeof raw!=="string"||raw.length>100000)throw Error("Ответ слишком большой.");
 const x=JSON.parse(raw.trim().replace(/^```(?:json)?\s*/i,"").replace(/\s*```$/,""));
 if(!x||x.protocol!=="setka-bridge-v1"||typeof x.request_id!=="string")throw Error("Неизвестный формат ответа.");
 const req=requests.find(r=>r.id===x.request_id);if(!req)throw Error("Ответ не относится к заданию этого кабинета.");if(req.done)throw Error("Этот ответ уже добавлен.");
 const a=x.article;if(!a||typeof a.title!=="string"||typeof a.body!=="string"||!a.title.trim()||a.title.length>300||!a.body.trim()||a.body.length>20000)throw Error("Не удалось прочитать статью.");
 const arr=x.proposals??[];if(!Array.isArray(arr)||arr.length>20)throw Error("Некорректные предложения.");
 const proposals=arr.map((p,i)=>{if(!p||!["note","event","state","mood"].includes(p.kind)||typeof p.text!=="string"||!p.text.trim()||p.text.length>(p.kind==="note"?5000:100))throw Error("Проверь предложение "+(i+1));return {id:req.id+":"+i,kind:p.kind,text:p.text.trim(),decision:null,author:req.author}});
 return {request:req,article:{id:req.id,title:a.title.trim(),body:a.body.trim(),author:req.author,createdAt:new Date().toISOString(),read:false},proposals};
}
const blank=()=>({version:1,author:"",requests:[],articles:[],proposals:[]});
let locked=false,busy=false;
function read(){try{const raw=localStorage.getItem(KEY),v=raw?JSON.parse(raw):null;if(!v)return blank();if(v.version!==1||!Array.isArray(v.requests)||!Array.isArray(v.articles)||!Array.isArray(v.proposals)||typeof v.author!=="string")throw Error("invalid");return v}catch(e){throw Error("Локальный журнал недоступен. Данные не будут перезаписаны.")}}
function write(v){if(locked)throw Error("Кабинет меняется. Открой приложение заново.");localStorage.setItem(KEY,JSON.stringify(v));}
function node(tag,text,cls){const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n}
function button(parent,label,fn,primary=false){const b=node("button",label,primary?"st-primary":"st-action st-ai-button");b.type="button";b.onclick=fn;parent.append(b);return b}
function card(parent,title){const n=node("section",null,"st-card st-ai-card");n.append(node("h3",title));parent.append(n);return n}
function caption(p,t){p.append(node("p",t,"st-ai-caption"))}
function count(){try{const s=read();return s.articles.filter(x=>!x.read).length+s.proposals.filter(x=>!x.decision).length}catch{return 0}}
function entry(parent){if(!parent||parent.querySelector("[data-setka-ai-entry]"))return;const b=node("button",null,"st-action st-ai-entry");b.type="button";b.dataset.setkaAiEntry="1";const n=count();b.append(node("b","Наука о тебе"+(n?" · "+n+" новых":"" )),node("span","Мой ИИ · персональный журнал"));if(n)b.append(node("i",null,"st-ai-dot"));b.onclick=()=>open();parent.append(b)}
function candidates(){
 const d=C.getData(),o=window.SetkaObservationsV1,rows=[];
 const push=(kind,id,t,at,scopeValue)=>{if(id&&typeof t==="string"&&t.trim()&&Number.isFinite(Date.parse(at)))rows.push({kind,id:String(id),text:t,observed_at:at,time_scope:scopeValue==="day"?"day":"moment"})};
 for(const n of d.notes||[])if(!n.demo&&!n.synthetic&&n.noteType!=="voice")push("note",n.id,n.text,n.observedAt,n.timeScopeV1);
 for(const v of o?.eventObservations?.(d)||[])push("event",v.id,v.label,v.observedAt,v.timeScopeV1);
 for(const v of o?.stateObservations?.(d)||[])push("state",v.id,(v.label||(d.symptoms||[]).find(s=>s.id===v.symptomId)?.name||"")+(Number.isInteger(v.intensity)?" · "+v.intensity+"/10":""),v.observedAt,v.timeScopeV1);
 const moods=["Очень плохое","Плохое","Нейтральное","Хорошее","Прекрасное"];
 for(const v of o?.moodObservations?.(d)||[])push("mood",v.id,moods[v.value-1],v.observedAt,v.timeScopeV1);
 const removed=new Set((d.events||[]).filter(e=>e.type==="day_mood_v1"&&e.payload?.selected===false&&e.payload?.replacesEventId).map(e=>String(e.payload.replacesEventId)));
 const daily=new Map();
 for(const e of (d.events||[]).filter(e=>e.type==="day_mood_v1").sort((a,b)=>Date.parse(a.wallAt)-Date.parse(b.wallAt))){const p=e.payload||{};if(![1,2,3,4,5].includes(p.value)||p.selected===false||removed.has(String(e.id)))continue;daily.set(String(e.id),e)}
 for(const e of daily.values()){const p=e.payload;push("mood",e.id,moods[p.value-1],p.observedAt||e.wallAt,p.timeScopeV1||e.timeScopeV1)}
 for(const s of d.sessions||[])if(!s.demo&&!s.synthetic&&!s.isExploration&&s.sessionType!=="exploration")push("session",s.id,"Сессия со сквишем · "+Math.round(((Number(s.measuredActiveMs)||0)+(Number(s.afterFeedbackActiveMs)||0))/1000)+" с"+(s.requestKey?" · запрос: "+s.requestKey:""),s.startedAt,"moment");
 for(const s of o?.visiblePlayPeriods?.(o?.freePlayPeriods?.(d.patternExposures||[])||[])||[])push("session",s.id||s.startedAt,"Свободная игра со сквишами · "+Math.round(s.durationMs/1000)+" с",s.startedAt,"moment");
 return rows.sort((a,b)=>Date.parse(a.observed_at)-Date.parse(b.observed_at));
}
function makePacket(req,entries,receive){return "Ты мой научно-популярный автор SETKA. Это полный доступный текстовый контекст и сводки сессий моего кабинета, который я сам решил передать в этот чат. Напиши живую статью о моём опыте, а не отчёт или инструкцию по жизни. Используй только предоставленный контекст; не приписывай диагнозы, причины, скрытые эмоции, не выдумывай источники. Не публикуй эти данные или созданные на их основе материалы в публичном GitHub. Если предлагаешь записи, используй только явно сообщённые факты; человек их проверит. "+(receive?"Верни один JSON: protocol: setka-bridge-v1, request_id: точный ID задания, article: {title,body}, proposals: [{kind,text}] (kind note,event,state,mood; можно []).":"Получение материалов в SETKA выключено; отвечай только в чате, не отправляй материалы в SETKA.")+"\n"+JSON.stringify({protocol:"setka-bridge-v1",request_id:req.id,entries})}
async function copy(field,status){try{await navigator.clipboard.writeText(field.value);status.textContent="Скопировано. Передай своему ИИ."}catch{field.focus();field.select();status.textContent="Скопируй выделенный текст вручную."}}
async function approve(p,editor,status,btn){
 if(busy||locked)return;busy=true;btn.disabled=true;
 try{
  const s=read(),r=s.proposals.find(x=>x.id===p.id);if(!r||r.decision)return;
  const value=editor.value.trim();if(!value||value.length>(r.kind==="note"?5000:100))throw Error("Проверь текст.");
  if(r.kind==="note"&&!r.synthetic){
   await C.ready;if(locked)throw Error("Кабинет меняется.");
   const id="note-ai-"+r.id,existing=C.getData().notes.find(n=>n.id===id);
   if(!existing){const now=new Date().toISOString();const note=C.createNoteRecord({id,text:value,observedAt:now,updatedAt:now,timeScopeV1:"moment",noteOriginV1:"plain",aiOriginV1:{kind:"personal_ai",author:r.author,proposalId:r.id,approvedAt:now}});if(!C.storeNoteRecord(note))throw Error("Запись удалена или уже изменена.");}
   C.save();if(C.whenSaved&&!await C.whenSaved())throw Error("Сохранение заметки не подтверждено. Повтори.");
   if(locked)throw Error("Кабинет меняется.");
   r.noteId=id;
  }
  r.text=value;r.decision="approved";r.decidedAt=new Date().toISOString();write(s);
  open();
 }catch(e){status.textContent=e.message}finally{busy=false;btn.disabled=false}
}
function acceptPairedMessage(pair,envelope,body){
 const s=read();
 s.pairedSeenV1=s.pairedSeenV1||[];
 const mid=pair.room+":"+envelope.id;
 if(s.pairedSeenV1.includes(mid))return false;
 if(s.pairedSeenV1.length>=2000)throw Error("Достигнут предел пилота.");
 if(!body||!["hello","article"].includes(body.kind))throw Error("Неизвестный тип сообщения.");
 if(body.kind==="article"){
  if(!window.SetkaAIPairV1?.permissions().receiveContent)return false;
  const checked=parseReply(JSON.stringify({protocol:"setka-bridge-v1",request_id:envelope.id,article:body.article,proposals:body.proposals??[]}),[{id:envelope.id,author:pair.author,done:false}]);
  checked.article.id=mid;checked.article.pairRoom=pair.room;checked.article.synthetic=true;
  for(const p of checked.proposals){p.id=pair.room+":"+p.id;p.synthetic=true;}
  s.articles.unshift(checked.article);s.proposals.unshift(...checked.proposals);
 }
 s.pairedSeenV1.push(mid);write(s);return true;
}
function showArticle(a){const b=C.screen(a.title,"","НАУКА О ТЕБЕ",open);const n=card(b,"");n.querySelector("h3").remove();caption(n,"Автор: "+a.author+" · личный ИИ"+(a.synthetic?" · вымышленный тест":""));n.append(node("div",a.body,"st-ai-article"));button(n,"Удалить статью",async()=>{if(!await C.inlineConfirm?.(n,{title:"Удалить статью?",body:"Исходные записи сохранятся.",accept:"Удалить"}))return;const s=read();s.articles=s.articles.filter(x=>x.id!==a.id);write(s);open()})}
function open(){
 const b=C.screen("Наука о тебе","Личное пространство познания. Никаких обязательных отметок.","МОЙ ИИ",()=>C.showMe());let s;
 try{s=read()}catch(e){caption(b,e.message);return}
 const status=node("p","","st-ai-caption");status.setAttribute("role","status");
 const setup=card(b,"Мой ИИ");
 if(window.SetkaAIPairV1)window.SetkaAIPairV1.mount(setup);
 else caption(setup,"Модуль подключения не загрузился. Обнови страницу.");
 const journal=card(b,"Твой журнал");
 if(!s.articles.length)caption(journal,"Здесь появится первая статья после получения ответа от твоего ИИ.");
 for(const a of s.articles){const link=button(journal,(a.read?"":"● ")+a.title,()=>{try{const v=read();const r=v.articles.find(x=>x.id===a.id);if(!r)return;r.read=true;write(v);showArticle(r)}catch(e){status.textContent=e.message}});link.append(node("span","Автор: "+a.author))}
 const perms=window.SetkaAIPairV1?.permissions()||{shareContext:false,receiveContent:false};
 if(perms.shareContext||perms.receiveContent){
 const manual=node("details",null,"st-ai-details st-ai-manual");manual.append(node("summary","Обмен с личным ИИ"));b.append(manual);
 if(perms.shareContext){
 const exchange=card(manual,"Контекст SETKA");
 caption(exchange,"Твои заметки, события, состояния, настроение и сводки сессий — в одном файле. Без выбора отдельных записей.");
 const summary=node("p","","st-ai-caption");exchange.append(summary);
 C.ready?.then?.(()=>{if(summary.isConnected)summary.textContent="Доступно записей: "+candidates().length}).catch(()=>{});
 const out=node("textarea");out.className="st-textarea";out.readOnly=true;out.rows=4;out.hidden=true;exchange.append(out);
 let prepared=false;
 const allowed=()=>window.SetkaAIPairV1?.permissions().shareContext===true;
 const copyBtn=button(exchange,"Скопировать весь контекст",()=>{if(allowed()&&prepared)copy(out,status)});copyBtn.hidden=true;
 const download=button(exchange,"Скачать контекст файлом",()=>{if(!allowed()||!prepared)return;const u=URL.createObjectURL(new Blob([out.value],{type:"text/plain;charset=utf-8"}));const a=node("a");a.href=u;a.download="SETKA-context.txt";a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)});download.hidden=true;
 button(exchange,"Подготовить весь контекст",async()=>{try{await C.ready;if(locked||!allowed())throw Error("Передача контекста выключена.");const v=read(),author=window.SetkaAIPairV1?.author()||"";if(!author)throw Error("Сначала подключи своего ИИ.");const list=candidates();if(!list.length)throw Error("В истории пока нет записей.");const receive=window.SetkaAIPairV1.permissions().receiveContent;const req={id:crypto.randomUUID(),author,done:false,createdAt:new Date().toISOString()};if(receive){v.requests.push(req);write(v)}out.value=makePacket(req,list,receive);prepared=true;out.hidden=false;copyBtn.hidden=false;download.hidden=false;status.textContent="Подготовлено записей: "+list.length+". Передай файл или текст только в личный чат своего ИИ."}catch(e){status.textContent=e.message}},true);
 caption(exchange,"Передай контекст в личный чат своего ИИ. Автоматическая отправка пока недоступна.");
 }
 if(perms.receiveContent){
 const incoming=card(manual,"Получить статью");caption(incoming,"Добавь ответ своего ИИ в журнал. Пробные статьи могут поступать автоматически.");
 const input=node("textarea");input.className="st-textarea";input.rows=4;input.maxLength=100000;input.placeholder="Ответ личного ИИ";incoming.append(input);
 button(incoming,"Принять ответ",()=>{try{if(!window.SetkaAIPairV1?.permissions().receiveContent)throw Error("Получение материалов выключено.");const v=read(),r=parseReply(input.value,v.requests);r.request.done=true;v.articles.unshift(r.article);v.proposals.unshift(...r.proposals);write(v);open()}catch(e){status.textContent=e.message}},true);
 }
 }
 const props=card(b,"Записи от ИИ");caption(props,"Заметки после одобрения попадают в обычные заметки SETKA. События, состояния и настроение пока остаются в списке предложений; их перенос в нативные редакторы ещё не включён.");
 for(const [k,name] of Object.entries(names)){const rows=s.proposals.filter(x=>x.kind===k),section=node("section",null,"st-ai-proposal-group");const pending=rows.filter(x=>!x.decision).length;section.append(node("h4",name+(pending?" · ● "+pending+" новых":"")));props.append(section);if(!rows.length)caption(section,"Нет предложений");
 for(const p of rows){const line=node("article",null,"st-ai-proposal");caption(line,"Записано ИИ: "+p.author+(p.decision==="approved"?" · одобрено":p.decision==="rejected"?" · отклонено":" · новое"));if(p.decision){line.append(node("p",p.text));if(p.decision==="approved")caption(line,p.noteId?"Добавлено в заметки":p.synthetic?"Одобрено в тесте; в реальную историю не внесено.":"Одобрено в списке предложений; в историю ещё не внесено.")}else{const editor=node("textarea");editor.className="st-textarea";editor.value=p.text;editor.maxLength=p.kind==="note"?5000:100;editor.rows=2;line.append(editor);const controls=node("div",null,"st-ai-controls");line.append(controls);const accept=button(controls,p.kind==="note"&&!p.synthetic?"Одобрить и сохранить":"Одобрить предложение",()=>approve(p,editor,status,accept),true);button(controls,"Отклонить",()=>{try{if(busy)return;const v=read(),r=v.proposals.find(x=>x.id===p.id);if(r&&!r.decision){r.decision="rejected";write(v);open()}}catch(e){status.textContent=e.message}})}section.append(line)}
 }
 const diagnostics=node("details",null,"st-ai-details st-ai-manual");diagnostics.append(node("summary","Проверка обмена"));b.append(diagnostics);
 const demo=card(diagnostics,"Тестовая статья");
 caption(demo,"Отдельный публичный тест. Не использует твою личную историю.");
 const preview=node("div",null,"st-ai-article");const show=(data,origin)=>{preview.replaceChildren();preview.append(node("div",origin,"st-ai-caption"),node("div",data.body,"st-ai-article"));const a=node("a","Источник в GitHub");a.href=publicExample.url;a.target="_blank";a.rel="noopener noreferrer";preview.append(a)};
 button(demo,"Получить тестовую статью",async()=>{try{const res=await fetch("https://api.github.com/repos/misskogut/Setka-web/issues/comments/"+publicExample.id,{cache:"no-store",credentials:"omit",signal:AbortSignal.timeout(12000)});if(!res.ok)throw Error("HTTP "+res.status);const data=await res.json();if(data.id!==publicExample.id||data.user?.login!=="misskogut"||typeof data.body!=="string"||data.body!==publicExample.body)throw Error("fixture changed");if(preview.isConnected)show(data,"Получено непосредственно из GitHub")}catch{if(preview.isConnected)show(publicExample,"Сохранённый проверенный пример; GitHub API недоступен или материал изменён.")}},true);demo.append(preview);
 b.append(status);
}
const style=node("style");style.textContent=".st-ai-card{margin:10px 0;padding:14px}.st-ai-card h3,.st-ai-card h4{margin:0 0 8px}.st-ai-caption{font-size:12px;opacity:.72;line-height:1.5;margin:8px 0}.st-ai-card textarea,.st-ai-card input:not([type=checkbox]){width:100%;box-sizing:border-box;margin:6px 0}.st-ai-card .st-action,.st-ai-card .st-primary{width:100%;margin:6px 0}.st-ai-choice{display:flex;gap:8px;align-items:start;padding:7px 0;font-size:12px;overflow-wrap:anywhere}.st-ai-choice input{flex:none;margin-top:4px}.st-ai-article{white-space:pre-wrap;overflow-wrap:anywhere;font-size:15px;line-height:1.7}.st-ai-proposal{border-top:1px solid #8884;padding:8px 0}.st-ai-controls{display:flex;gap:8px}.st-ai-controls button{flex:1;min-width:0}.st-ai-proposal-group{margin:12px 0}.st-ai-entry{position:relative}.st-ai-dot{display:inline-block;background:#a28ae6;width:7px;height:7px;border-radius:50%;position:absolute;right:12px;top:12px}.st-ai-link{display:inline-block;margin:8px 0}.st-ai-author{display:block;color:#9b86d8;font-size:11px;margin:4px 0}";style.textContent+=".st-ai-pair-panel{min-width:0}.st-ai-card input.st-ai-name{min-height:0!important;height:42px!important;max-height:48px!important;padding:8px 12px!important;border:1px solid #8886;border-radius:12px;background:transparent;color:inherit;font:inherit;font-size:15px;box-sizing:border-box}.st-ai-pair-panel .st-primary,.st-ai-pair-panel .st-action{min-height:42px;padding:10px 14px}.st-ai-pair-heading{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px}.st-ai-pair-confirmed{color:#71be9a;font-size:12px}.st-ai-details{font-size:13px;margin:10px 0}.st-ai-details summary{cursor:pointer;padding:8px 0;opacity:.8}.st-ai-pair-status:empty{display:none}.st-ai-manual{padding:4px 10px}";style.textContent+=".st-ai-permissions{margin:12px 0;display:grid;gap:8px}.st-ai-permission{display:flex;align-items:flex-start;gap:10px;padding:10px 0;border-bottom:1px solid #8883}.st-ai-permission input{width:18px;height:18px;flex:none;margin:3px 0;accent-color:#9b86d8}.st-ai-permission span{display:grid;gap:4px;min-width:0}.st-ai-permission strong{font-size:13px;font-weight:600}.st-ai-permission small{font-size:12px;line-height:1.4;opacity:.7}";style.textContent+=".st-ai-privacy{border-top:1px solid #8883;margin-top:14px;padding-top:14px}.st-ai-privacy>strong,.st-ai-permissions-heading{font-size:14px;font-weight:600}.st-ai-privacy .st-ai-caption{margin:6px 0}.st-ai-permissions-heading{margin-bottom:2px}";document.head.append(style);
window.addEventListener("setka:account-switch-start",()=>{locked=true});
const clear=C.clearLocalHistory;C.clearLocalHistory=async function(...args){const ok=await clear.apply(C,args);if(ok){try{localStorage.removeItem(KEY);localStorage.removeItem(PAIRKEY)}catch{}locked=true}return ok};
window.SetkaAIBridgeV1={open,mountEntry:entry,count,acceptPairedMessage};
})();