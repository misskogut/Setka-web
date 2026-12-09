"use strict";
function acceptReply(state,raw){
 const x=JSON.parse(raw.trim().replace(/^```(?:json)?\s*/i,"").replace(/\s*```$/,""));
 if(x.protocol!=="setka-bridge-v1"||typeof x.request_id!=="string")throw Error("Неизвестный формат ответа.");
 const job=state.jobs.find(j=>j.id===x.request_id);
 if(!job)throw Error("Ответ относится к другому заданию.");
 if(job.done)throw Error("Этот ответ уже импортирован.");
 const a=x.article;
 if(!a||typeof a.title!=="string"||typeof a.body!=="string"||!a.title.trim()||a.title.length>300||!a.body.trim()||a.body.length>20000)throw Error("Некорректная статья.");
 const proposals=x.proposals??[];
 if(!Array.isArray(proposals)||proposals.length>30)throw Error("Некорректные предложения.");
 const p=proposals.map((v,i)=>{
 if(!v||!["note","event","state","mood"].includes(v.kind)||typeof v.text!=="string"||!v.text.trim()||v.text.length>(v.kind==="note"?2000:100))throw Error("Некорректное предложение "+(i+1));
 return {id:job.id+":"+i,kind:v.kind,text:v.text.trim(),decision:null,source:"ai"};
 });
 return {...state,jobs:state.jobs.map(j=>j.id===job.id?{...j,done:true}:j),articles:[{id:job.id,title:a.title.trim(),body:a.body.trim(),source:"ai"},...state.articles],proposals:[...p,...state.proposals]};
}
const $=id=>document.getElementById(id),key="setka-ai-bridge-local-v1",names={note:"Заметки",event:"События",state:"Состояния",mood:"Настроение"};let state={jobs:[],articles:[],proposals:[]},tab="all";
function say(x){$("status").textContent=x}
function el(tag,t,cls){const n=document.createElement(tag);if(t!=null)n.textContent=t;if(cls)n.className=cls;return n}
function save(next){try{localStorage.setItem(key,JSON.stringify(next))}catch{say("Не удалось сохранить в браузере. Результат остался в текущей вкладке.");}state=next;render()}
try{const v=JSON.parse(localStorage.getItem(key)||"null");if(v&&Array.isArray(v.jobs)&&Array.isArray(v.articles)&&Array.isArray(v.proposals))state=v}catch{}
function packet(j){return "SETKA Bridge: обработай тестовое задание. Напиши живую научно-популярную статью, не отчёт; не выдумывай индивидуальные причины, диагнозы или источники. Если уместно, предложи дополнительные записи, только из явно предоставленных фактов. Верни только один JSON с protocol: setka-bridge-v1, request_id: точный ID задания, article: {title,body}, proposals: [{kind,text}] (kind: note,event,state,mood; можно пустой массив). Не используй приватный архив. Задание: "+JSON.stringify({protocol:"setka-bridge-v1",request_id:j.id,entries:j.entries})}
function showPacket(j){$("out").value=packet(j);$("outBox").hidden=false}
function render(){
 $("jobs").replaceChildren();for(const j of state.jobs){const a=el("div",null,"item");a.append(el("div",j.done?"Обработано":"Ожидает ответа ИИ","meta"));for(const e of j.entries)a.append(el("div",names[e.kind]+": "+e.text,"entry"));if(!j.done){const b=el("button","Открыть пакет","secondary");b.type="button";b.onclick=()=>showPacket(j);a.append(b)}$("jobs").append(a)}if(!state.jobs.length)$("jobs").append(el("p","Пока нет заданий.","small"));
 $("articles").replaceChildren();for(const a of state.articles){const n=el("article",null,"item");n.append(el("div","Личный ИИ","provenance"),el("h3",a.title),el("div",a.body,"article-body"));$("articles").append(n)}if(!state.articles.length)$("articles").append(el("p","Здесь появится статья.","small"));
 $("proposalTabs").replaceChildren();for(const [k,l] of [["all","Все"],...Object.entries(names)]){const b=el("button",l,"category"+(tab===k?" active":""));b.type="button";const n=state.proposals.filter(p=>!p.decision&&(k==="all"||p.kind===k)).length;if(n)b.append(el("span",null,"dot"),el("span",String(n)));b.onclick=()=>{tab=k;render()};$("proposalTabs").append(b)}
 $("proposals").replaceChildren();for(const p of state.proposals.filter(x=>tab==="all"||x.kind===tab)){const n=el("div",null,"item");n.append(el("div",names[p.kind],"meta"),el("div",p.text,"entry"),el("div","Записано личным ИИ · "+(p.decision==="approved"?"Одобрено":p.decision==="rejected"?"Отклонено":"Ожидает решения"),"provenance"));if(!p.decision){const c=el("div",null,"review-actions");for(const [d,t] of [["approved","Одобрить"],["rejected","Отклонить"]]){const b=el("button",t,d==="rejected"?"secondary":"");b.type="button";b.onclick=()=>save({...state,proposals:state.proposals.map(x=>x.id===p.id?{...x,decision:d}:x)});c.append(b)}n.append(c)}$("proposals").append(n)}if(!$("proposals").children.length)$("proposals").append(el("p","Нет предложений.","small"));
}
$("localForm").onsubmit=e=>{e.preventDefault();const entries=Object.keys(names).map(kind=>({kind,text:$(kind).value.trim()})).filter(x=>x.text);if(!entries.length){say("Добавь хотя бы одну запись.");return}const j={id:crypto.randomUUID(),entries,done:false};save({...state,jobs:[j,...state.jobs]});showPacket(j);$("localForm").reset();say("Пакет готов. Скопируй его в чат.")};
$("copy").onclick=async()=>{try{await navigator.clipboard.writeText($("out").value);say("Скопировано. Вставь в чат; публичный GitHub Issue — только для вымышленных данных.")}catch{$("out").focus();$("out").select();say("Выдели и скопируй текст вручную.")}};
$("import").onclick=()=>{try{const next=acceptReply(state,$("in").value);save(next);$("in").value="";say("Ответ добавлен в локальный журнал.")}catch(e){say(e.message)}};
render();