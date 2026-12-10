(()=>{"use strict";
const scope=window.SetkaDataScopeV1,bridge=window.SetkaAIBridgeV1,store=window.SetkaAIStorageV1;
if(!scope?.key||!bridge||!store||window.SetkaAIPairV1)return;
const KEY="setka:ai-pair:v1",PROTOCOL="setka-pair-v1",API="https://gateway.setka-backend.ru/gateway.php",TRANSPORT="setka-gateway-pilot-v1";
const HEX=/^[0-9a-f]+$/;const enc=new TextEncoder(),dec=new TextDecoder("utf-8",{fatal:true});
const hex=a=>Array.from(a,b=>b.toString(16).padStart(2,"0")).join("");
function unhex(s){if(typeof s!=="string"||s.length%2||!HEX.test(s))throw Error("Invalid hex");return Uint8Array.from(s.match(/../g),x=>parseInt(x,16))}
const random=n=>hex(crypto.getRandomValues(new Uint8Array(n)));
function validatePair(p){return p&&typeof p.room==="string"&&p.room.length===32&&HEX.test(p.room)&&typeof p.key==="string"&&p.key.length===64&&HEX.test(p.key)&&typeof p.author==="string"&&p.author.length<=80}
function permissions(p){const old=p?.permissions||{};const shareContext=old.shareContext===true&&(old.exchangeScopeVersion===2||old.cycleContext===true);return {shareContext,receiveContent:old.receiveContent!==false&&!!p,retrospective:!!p&&old.receiveContent!==false&&old.retrospective===true,exchangeScopeVersion:2}}
function read(){const raw=store.read(KEY);if(!raw)return null;const p=JSON.parse(raw);if(!validatePair(p))throw Error("Не удалось прочитать подключение.");p.permissions=permissions(p);return p}
let locked=false,busy=false,changing=false,lastStatus="";
const isGateway=p=>p?.transport===TRANSPORT&&HEX.test(p.ownerToken||"")&&p.ownerToken.length===64&&HEX.test(p.aiToken||"")&&p.aiToken.length===64&&Number.isFinite(p.expiresAt);
const expired=p=>isGateway(p)&&Date.now()>=p.expiresAt*1000;
async function api(action,fields={}){
 const r=await fetch(API,{method:"POST",credentials:"omit",cache:"no-store",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,...fields}),signal:AbortSignal.timeout(15000)});
 let v;try{v=await r.json()}catch{throw Error("Шлюз вернул некорректный ответ.")}
 if(!r.ok||v.ok!==true){const e=Error(r.status===401?"Канал недоступен или истёк.":r.status===429?"Достигнут лимит тестового шлюза.":"Ошибка шлюза: "+r.status+" "+String(v.error||""));e.status=r.status;throw e}return v;
}
const auth=p=>({room:p.room,token:p.ownerToken});
const active=p=>isGateway(p)&&!expired(p);
async function save(p){if(locked)throw Error("Кабинет меняется.");await store.write(KEY,JSON.stringify(p))}
function node(tag,t,cls){const e=document.createElement(tag);if(t!=null)e.textContent=t;if(cls)e.className=cls;return e}
function btn(p,t,fn,primary=false){const e=node("button",t,primary?"st-primary":"st-action st-ai-button");e.type="button";e.onclick=fn;p.append(e);return e}
const statusText=()=>lastStatus;
function instruction(p){
 return "SETKA: подключи меня к тестовому каналу личного автора. Этот файл — секрет доступа, не публикуй его и не передавай третьим лицам. Только вымышленные данные.\n"+
 "Тестовый шлюз SETKA на Beget. Регистрация, GitHub и API-ключ нейросети не нужны. Нужен инструмент, способный выполнять HTTPS POST; если его нет, сообщи об этом, не симулируй отправку.\n"+
 "Параметры (не публиковать): "+JSON.stringify({transport:TRANSPORT,endpoint:API,protocol:PROTOCOL,room:p.room,key:p.key,token:p.aiToken,author:p.author,permissions:permissions(p),expires_at:p.expiresAt,synthetic_only:true})+"\n"+
 "Вызовы HTTPS POST с Content-Type: application/json на endpoint. Для подтверждения отправь {action:'send',room,token,type:'hello',envelope}, где расшифрованное тело {kind:'hello'}. Для тестовой статьи по запросу пользователя и при receiveContent=true: type:'material', тело {kind:'article',article:{title,body},proposals:[{kind,text,date,time,intensity,mood_value,context}]}. Только вымышленный пример: человек весь день рисовал, устал, но настроение хорошее.\n"+
 "Конверт: {protocol:'setka-pair-v1',room,id,iv,ciphertext}. id случайные 16 байт hex, iv случайные 12 байт hex. AES-256-GCM, ключ 32 байта hex, plaintext UTF-8 JSON, AAD UTF8 'setka-pair-v1|'+room+'|'+id, ciphertext hex с 16-байтовым тегом. Не отправляй ключ серверу. Подтверждай отправку только по ответу ok:true.\n"+
 "Для чтения контекста POST {action:'pull',room,token}. Проверь актуальные permissions из ответа; messages содержат type:'context' и envelope. Расшифруй только свой канал. После успешной обработки отправь {action:'ack',room,token,id:envelope.id}. Канал живёт 24 часа. Никаких реальных данных в пилоте. Реальный контекст можно передавать отдельно вручную в приватный чат, не через этот тестовый шлюз.\n"+
 "Разделяй сущности SETKA: note — мысли, идеи, воспоминания и личные размышления; event — действительно произошедшие действия и события (работа, учёба, прогулка, спорт, хобби, общение, отдых, поездка, сон или собственное название); state — явно описанные ощущения и состояния (усталость, головная боль и т. п.), intensity 0–10 только если человек назвал число, иначе null; mood — явно выраженное настроение, mood_value 1 очень плохое, 2 плохое, 3 нейтральное, 4 хорошее, 5 прекрасное, при сомнении null. Не превращай идею, план или гипотезу в произошедшее событие и не приписывай настроение по тону. Каждое предложение содержит kind,text,date (YYYY-MM-DD либо null),time (HH:mm местное время пользователя либо null),intensity,mood_value. Дата относится к самому событию/ощущению, а не дате сообщения. Относительные даты разрешай только при надёжном контексте; неизвестные дату/время оставляй null, приблизительное время не превращай в точное. Не выдумывай записи. Не копируй историю чатов целиком. Убирай явные дубли. Все предложения проверяет человек; SETKA сама распределяет одобренные записи. Прошлые разговоры анализируй только по отдельному разрешению retrospective=true и явному запросу пользователя, в пределах доступной тебе истории. Не передавай реальные материалы в тестовый шлюз."+"\n"+
 "Если заметка описывает один эпизод с явно связанными настроением, состояниями и событиями, передавай одну note с context:{mood_value:1..5 или null,states:[{name,intensity}],events:[{label}]}. Дата и время контекста наследуются от заметки; включай только действительно относящиеся к тому же эпизоду и времени факты. Если даты или время различаются, передавай отдельные предложения с собственной датой. Не дублируй вложенные отметки отдельными предложениями. Если мысли/заметки нет, используй самостоятельные event/state/mood. Не придумывай связи и причины. Названия новых состояний и событий допустимы, если их явно описал пользователь. Все вложенные отметки видны перед одобрением."+"\n"+
 "Язык обмена SETKA: у каждой записи есть id, kind, date, time (HH:mm или null), time_scope, observed_at (null при неизвестном времени), recorded_at (если известен), text, context и ссылки на исходные сущности. context может содержать настроение, состояния, события и подтверждённый контекст цикла. Записи с одинаковым исходным ID или ссылкой на заметку не считай повторным наблюдением. Сводки сессий, данные цикла и каталоги — контекст для анализа, не предложения для перезаписи. Цикл входит в общий разрешённый контекст SETKA при включённой связи с модулем цикла; различай зафиксированное начало менструации, указанную длительность, отметки и визуальный контекст лотоса. Не выводи диагноз, овуляцию, беременность или фазу из недостаточных данных. Не создавай или исправляй записи цикла, пульса или сессий по предположению. Импорт пока поддерживает только note,event,state,mood и их связи. Отсутствие поля означает неизвестность или отсутствие разрешения, а не отрицательный факт."+"\n"+
 "Стиль автора: живые научно-популярные истории без диагнозов, оценок, непрошеных советов и выдуманной причинности. Предложения записей требуют одобрения.";
}
async function decrypt(p,e){
 if(!e||e.protocol!==PROTOCOL||e.room!==p.room||typeof e.id!=="string"||e.id.length!==32||!HEX.test(e.id)||typeof e.iv!=="string"||e.iv.length!==24||!HEX.test(e.iv)||typeof e.ciphertext!=="string"||e.ciphertext.length<32||e.ciphertext.length>100000)throw Error("Invalid envelope");
 const key=await crypto.subtle.importKey("raw",unhex(p.key),"AES-GCM",false,["decrypt"]);
 const raw=await crypto.subtle.decrypt({name:"AES-GCM",iv:unhex(e.iv),additionalData:enc.encode(PROTOCOL+"|"+p.room+"|"+e.id),tagLength:128},key,unhex(e.ciphertext));
 return JSON.parse(dec.decode(raw));
}
function currentPanel(){return document.querySelector("[data-setka-ai-pair-panel]")}
function updatePanel(){const panel=currentPanel();if(panel){const p=read();panel.querySelector("[data-pair-status]").textContent=(p?.confirmed?"Ответ ИИ получен. ":"Ожидаем зашифрованное подтверждение. ")+statusText();}}
async function encrypt(p,body){
 const id=random(16),iv=random(12),key=await crypto.subtle.importKey("raw",unhex(p.key),"AES-GCM",false,["encrypt"]);
 const bytes=await crypto.subtle.encrypt({name:"AES-GCM",iv:unhex(iv),additionalData:enc.encode(PROTOCOL+"|"+p.room+"|"+id),tagLength:128},key,enc.encode(JSON.stringify(body)));
 return {protocol:PROTOCOL,room:p.room,id,iv,ciphertext:hex(new Uint8Array(bytes))};
}
async function poll(manual=false){
 if(locked||busy||changing||document.hidden)return;
 let p;try{await store.ready();if(locked||busy||changing)return;p=read()}catch{return}if(!p||!isGateway(p))return;
 if(expired(p)){lastStatus="Срок тестового канала истёк. Подключи ИИ заново.";updatePanel();return}
 if(!manual&&Date.now()-(p.lastCheck||0)<90000)return;
 busy=true;let fresh=0,confirmed=p.confirmed;
 try{
  const v=await api("pull",auth(p));if(!Array.isArray(v.messages))throw Error("Некорректный ответ шлюза.");
  for(const row of v.messages){
   const live=read();if(locked||live?.room!==p.room)return;
   const e=row.envelope;
   if(row.type!=="hello"&&row.type!=="material")continue;
   if(row.type==="material"&&(!live.permissions.receiveContent||v.permissions?.receiveContent!==true))continue;
   const body=await decrypt(live,e);
   if(row.type==="hello"?body.kind!=="hello":body.kind!=="article")throw Error("Тип сообщения не совпадает.");
   if(locked||read()?.room!==p.room)return;
   if(await bridge.acceptPairedMessage(live,e,body))fresh++;
   confirmed=true;
   if(locked||read()?.room!==p.room)return;
   const current=read();if(!current.confirmed)await save({...current,confirmed:true});
   if(locked||read()?.room!==p.room)return;
   try{await api("ack",{...auth(p),id:e.id})}catch(e){if(e.status!==404)throw e}
  }
  const live=read();if(locked||live?.room!==p.room)return;
  await save({...live,confirmed:confirmed||live.confirmed,lastCheck:Date.now()});
  lastStatus=fresh?"Получено новых сообщений: "+fresh+".":"Новых сообщений пока нет.";
  if(fresh&&currentPanel())bridge.open();else updatePanel();
 }catch(e){lastStatus="Не удалось обновить: "+e.message;updatePanel()}
 finally{busy=false}
}
async function sendSynthetic(p,status){
 if(locked||busy||changing)return;changing=true;
 try{const live=read();if(!active(live)||live.room!==p.room||!live.permissions.shareContext)throw Error("Передача контекста выключена или канал истёк.");
 const envelope=await encrypt(live,{kind:"context",synthetic_only:true,entries:[{kind:"note",text:"Весь день рисовал, устал, но настроение хорошее.",date:null,time:null,context:{mood_value:4,states:[{name:"Усталость",intensity:null}],events:[{label:"Хобби"}]}}]});
 if(locked||read()?.room!==live.room)throw Error("Кабинет изменился.");
 await api("send",{...auth(live),type:"context",envelope});status.textContent="Вымышленный контекст передан в канал. Попроси ИИ его получить.";
 }catch(e){status.textContent=e.message}finally{changing=false}
}
async function copy(p,status){try{await navigator.clipboard.writeText(instruction(p));status.textContent="Скопировано. Вставь только в личный чат ИИ."}catch{const field=node("textarea");field.value=instruction(p);field.readOnly=true;field.className="st-textarea";status.after(field);field.select();status.textContent="Скопируй выделенный текст вручную."}}
function captionReconfirm(parent){parent.append(node("p","Разрешение на передачу контекста включает все доступные данные, в том числе подключённый цикл. Включи его, если хочешь поделиться этим контекстом.","st-ai-caption"))}
function permissionFields(parent,initial){
 const box=node("div",null,"st-ai-permissions");box.append(node("strong","Разрешения на обмен","st-ai-permissions-heading"));const fields={};
 for(const [key,title,desc] of [["shareContext","ИИ получает контекст SETKA","Все доступные данные твоего личного пространства: заметки, события, состояния, настроение, сессии и данные цикла, если он подключён."],["receiveContent","SETKA получает контекст общения с ИИ","Твой ИИ может передавать в SETKA сведения из ваших разговоров — мысли, события, состояния и настроение. Ты проверяешь предложенные записи."],["retrospective","Восстановить мою историю","ИИ может предложить записи из ваших прошлых разговоров. Ты проверишь их даты и содержание."]]){
  const row=node("label",null,"st-ai-permission");const input=node("input");input.type="checkbox";input.checked=initial[key]===true;const words=node("span");words.append(node("strong",title),node("small",desc));row.append(input,words);box.append(row);fields[key]=input;
 }const sync=()=>{fields.retrospective.disabled=!fields.receiveContent.checked;if(fields.retrospective.disabled)fields.retrospective.checked=false};fields.receiveContent.onchange=sync;sync();parent.append(box);return ()=>({shareContext:fields.shareContext.checked,receiveContent:fields.receiveContent.checked,retrospective:fields.receiveContent.checked&&fields.retrospective.checked,exchangeScopeVersion:2});
}
function mount(parent){
 const panel=node("div",null,"st-ai-pair-panel");panel.dataset.setkaAiPairPanel="1";parent.append(panel);
 const status=node("p","","st-ai-caption st-ai-pair-status");status.dataset.pairStatus="1";status.setAttribute("role","status");
 let p;try{p=read()}catch(e){panel.append(node("p",e.message));return}
 if(p&&!isGateway(p)){panel.append(node("p","Старое тестовое подключение GitHub. Для нового приватного шлюза создай новое подключение. Полученные статьи и журнал сохранятся.","st-ai-caption"));btn(panel,"Переподключить моего ИИ",async()=>{if(locked||changing)return;changing=true;try{await store.write(KEY,null);try{localStorage.removeItem(scope.key(KEY))}catch{}bridge.open()}catch(e){status.textContent=e.message}finally{changing=false}},true);panel.append(status);return}
 if(!p){
  panel.append(node("p","Познавай себя вместе со своим личным ИИ.","st-ai-caption"));
  const name=node("input");name.type="text";name.className="st-ai-name";name.maxLength=80;name.placeholder="Как зовут твоего ИИ?";name.setAttribute("aria-label","Имя личного ИИ");name.autocomplete="off";panel.append(name);
  const selected=permissionFields(panel,{shareContext:false,receiveContent:false});
  btn(panel,"Подключить моего ИИ",async()=>{if(changing||busy||locked)return;changing=true;try{if(read())throw Error("Подключение уже создано.");if(!crypto?.subtle)throw Error("Нужен защищённый браузер HTTPS.");const author=name.value.trim()||"Мой ИИ",allowed=selected();if(!allowed.shareContext&&!allowed.receiveContent)throw Error("Выбери хотя бы одно направление обмена.");const v=await api("create",{synthetic_only:true,permissions:allowed});const candidate={transport:TRANSPORT,room:v.room,ownerToken:v.owner_token,aiToken:v.ai_token,expiresAt:v.expires_at,key:random(32),author,permissions:allowed,createdAt:new Date().toISOString(),confirmed:false,lastCheck:0};if(!validatePair(candidate)||!isGateway(candidate))throw Error("Не удалось создать канал.");try{await save(candidate)}catch(e){try{await api("revoke",auth(candidate))}catch{}throw e}bridge.open()}catch(e){status.textContent=e.message}finally{changing=false}},true);
 }else{
  const top=node("div",null,"st-ai-pair-heading");top.append(node("strong",p.author),node("span",p.confirmed?"● Связь подтверждена":"○ Ожидаем подключения",p.confirmed?"st-ai-pair-confirmed":"st-ai-caption"));panel.append(top);
  if(expired(p)){panel.append(node("p","Срок тестового канала истёк. Отключи его и создай новый.","st-ai-caption"));}
  if(!p.confirmed&&!expired(p)){
   panel.append(node("p","Скопируй подключение и отправь его в личный чат со своим ИИ. Вернись сюда, чтобы проверить связь.","st-ai-caption"));
   btn(panel,"Скопировать подключение",()=>copy(p,status),true);
   btn(panel,"Скачать файл",()=>{const url=URL.createObjectURL(new Blob([instruction(p)],{type:"text/plain;charset=utf-8"}));const a=node("a");a.href=url;a.download="SETKA-AI-connection.txt";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});
   const a=node("a","Перейти к своему ИИ (ChatGPT)");a.href="https://chatgpt.com/";a.target="_blank";a.rel="noopener noreferrer";a.className="st-ai-link";panel.append(a);
  }
  btn(panel,"Проверить связь",()=>poll(true));if(active(p)&&p.permissions.shareContext)btn(panel,"Отправить пробный контекст",()=>sendSynthetic(p,status));panel.append(node("p","Тестовый канал действует 24 часа.","st-ai-caption"));
  const settings=node("details",null,"st-ai-details");settings.append(node("summary","Настройки подключения"));
  if(p.confirmed){btn(settings,"Скопировать подключение",()=>copy(p,status));btn(settings,"Скачать файл",()=>{const url=URL.createObjectURL(new Blob([instruction(p)],{type:"text/plain;charset=utf-8"}));const a=node("a");a.href=url;a.download="SETKA-AI-connection.txt";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)})}
  settings.append(node("p","Кабинет: "+p.room.slice(0,8).toUpperCase(),"st-ai-caption"));
  const selected=permissionFields(settings,p.permissions);if(!p.permissions.shareContext)captionReconfirm(settings);
  btn(settings,"Сохранить разрешения",async()=>{if(changing||busy||locked)return;changing=true;try{const latest=read();if(!latest||latest.room!==p.room)throw Error("Подключение изменилось.");const selectedPerms=selected();await api("permissions",{...auth(latest),permissions:selectedPerms});latest.permissions=selectedPerms;await save(latest);bridge.open()}catch(e){status.textContent=e.message}finally{changing=false}});
  btn(settings,"Отключить ИИ",async()=>{if(!confirm("Отключить ИИ и удалить ожидающие сообщения на шлюзе? Полученные статьи останутся."))return;if(changing||busy||locked)return;changing=true;try{const live=read();if(live?.room!==p.room)throw Error("Подключение изменилось.");try{await api("revoke",auth(live))}catch(e){if(e.status!==401)throw e}await store.write(KEY,null);try{localStorage.removeItem(scope.key(KEY))}catch{}bridge.open()}catch(e){status.textContent=e.message}finally{changing=false}});panel.append(settings);
 }
 panel.append(status);
 const privacy=node("div",null,"st-ai-privacy");privacy.append(node("strong","Твой аккаунт остаётся твоим"),node("p","SETKA не получает доступ к аккаунту твоего ИИ, не запрашивает пароль и не читает историю твоих разговоров напрямую.","st-ai-caption"),node("p","Входящие сообщения зашифрованы. Ты управляешь разрешениями на обмен.","st-ai-caption"));panel.append(privacy);panel.append(node("p","Пробный режим: только вымышленные примеры.","st-ai-caption"));
 const details=node("details",null,"st-ai-details");details.append(node("summary","Как работает обмен"),node("p","В тестовом канале можно отправить вымышленный контекст и получить вымышленный ответ. Реальный контекст пока передаётся вручную только в личный чат. Предложения записей требуют твоего решения. Уже переданные материалы нельзя отозвать из чата.","st-ai-caption"),node("p","Зашифрованные пакеты передаются через отдельный шлюз SETKA на Beget. Для теста только вымышленные данные. ИИ нужен инструмент HTTPS POST; доступ к GitHub не требуется. Файл подключения содержит секреты канала, передавай его только своему ИИ.","st-ai-caption"));panel.append(details);
 if(p)updatePanel();
}
window.addEventListener("setka:account-switch-start",()=>{locked=true});
window.addEventListener("setka:local-reset-started",()=>{locked=true});
window.addEventListener("setka:local-reset-cancelled",()=>{locked=false});
document.addEventListener("visibilitychange",()=>{if(!document.hidden)poll()});
setInterval(()=>poll(),90000);
window.SetkaAIPairV1={mount,poll,permissions:()=>{try{const p=read();return permissions(active(p)?p:null)}catch{return {shareContext:false,receiveContent:false,retrospective:false,exchangeScopeVersion:2}}},author:()=>{try{const p=read();return active(p)?p.author:""}catch{return ""}}};
})();