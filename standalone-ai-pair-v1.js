(()=>{"use strict";
const scope=window.SetkaDataScopeV1,bridge=window.SetkaAIBridgeV1,store=window.SetkaAIStorageV1;
if(!scope?.key||!bridge||!store||window.SetkaAIPairV1)return;
const KEY="setka:ai-pair:v1",PROTOCOL="setka-pair-v1",ISSUE=145,REPO="misskogut/Setka-web";
const API="https://api.github.com/repos/"+REPO+"/issues/"+ISSUE+"/comments";
const HEX=/^[0-9a-f]+$/;const enc=new TextEncoder(),dec=new TextDecoder("utf-8",{fatal:true});
const hex=a=>Array.from(a,b=>b.toString(16).padStart(2,"0")).join("");
function unhex(s){if(typeof s!=="string"||s.length%2||!HEX.test(s))throw Error("Invalid hex");return Uint8Array.from(s.match(/../g),x=>parseInt(x,16))}
const random=n=>hex(crypto.getRandomValues(new Uint8Array(n)));
function validatePair(p){return p&&typeof p.room==="string"&&p.room.length===32&&HEX.test(p.room)&&typeof p.key==="string"&&p.key.length===64&&HEX.test(p.key)&&typeof p.author==="string"&&p.author.length<=80}
function permissions(p){const old=p?.permissions||{};const shareContext=old.shareContext===true&&(old.exchangeScopeVersion===2||old.cycleContext===true);return {shareContext,receiveContent:old.receiveContent!==false&&!!p,retrospective:!!p&&old.receiveContent!==false&&old.retrospective===true,exchangeScopeVersion:2}}
function read(){const raw=store.read(KEY);if(!raw)return null;const p=JSON.parse(raw);if(!validatePair(p))throw Error("Не удалось прочитать подключение.");p.permissions=permissions(p);return p}
let locked=false,busy=false,lastStatus="";
async function save(p){if(locked)throw Error("Кабинет меняется.");await store.write(KEY,JSON.stringify(p))}
function node(tag,t,cls){const e=document.createElement(tag);if(t!=null)e.textContent=t;if(cls)e.className=cls;return e}
function btn(p,t,fn,primary=false){const e=node("button",t,primary?"st-primary":"st-action st-ai-button");e.type="button";e.onclick=fn;p.append(e);return e}
const statusText=()=>lastStatus;
function instruction(p){
 return "SETKA: подключи меня к тестовому каналу личного автора. Этот файл — секрет доступа, не публикуй его и не передавай третьим лицам. Только вымышленные данные.\n"+
 "Репозиторий "+REPO+", публичный issue #"+ISSUE+". Пользователь не регистрируется в GitHub. Тебе нужен уже авторизованный инструмент записи комментариев GitHub; если его нет, сообщи об этом, не проси пользователя публиковать ключ.\n"+
 "Параметры подключения (не публиковать): "+JSON.stringify({protocol:PROTOCOL,room:p.room,key:p.key,author:p.author,permissions:permissions(p),repository:REPO,issue:ISSUE})+"\n"+
 "Сразу отправь зашифрованное подтверждение {kind:'hello'}. Только если receiveContent=true и пользователь попросил, отправь тестовую статью {kind:'article',article:{title,body},proposals:[{kind,text,date,time,intensity,mood_value,context}]} (kind записи: note,event,state,mood). Для первого теста используй только вымышленный пример: человек весь день рисовал, устал, но настроение хорошее. Не используй реальный личный контекст.\n"+
 "Формат публикации: единственный комментарий JSON {protocol:'setka-pair-v1',room,id,iv,ciphertext}. room из файла, id = новый случайный hex из 16 байт, iv = новый случайный hex из 12 байт. AES-256-GCM, key = 32 байта из hex, plaintext = UTF-8 JSON тела, AAD = UTF-8 строка 'setka-pair-v1|'+room+'|'+id, ciphertext = hex шифртекста с 16-байтовым тегом в конце. В Python cryptography.hazmat.primitives.ciphers.aead.AESGCM(bytes.fromhex(key)).encrypt(bytes.fromhex(iv), json.dumps(body,ensure_ascii=False).encode('utf-8'), aad.encode('utf-8')).hex(). Не публикуй plaintext или ключ. Проверь, что комментарий записан.\n"+
 "По запросу владельца можешь прочитать публичные конверты и расшифровать только свой room. При наличии поддерживаемого планировщика предложи пользователю создать задачу для периодической проверки; не утверждай, что задача создана до подтверждения. Если shareContext=true, пользователь может сам передать полный контекст SETKA в личный чат. Не запрашивай пароль или доступ к его аккаунту. Эта версия не отправляет записи из браузера в GitHub автоматически. Не публикуй реальные данные или созданные на их основе материалы в тестовом GitHub-канале. Если receiveContent=false, не отправляй материалы в SETKA. Не делай фиктивные статьи при отсутствии материала.\n"+
 "Разделяй сущности SETKA: note — мысли, идеи, воспоминания и личные размышления; event — действительно произошедшие действия и события (работа, учёба, прогулка, спорт, хобби, общение, отдых, поездка, сон или собственное название); state — явно описанные ощущения и состояния (усталость, головная боль и т. п.), intensity 0–10 только если человек назвал число, иначе null; mood — явно выраженное настроение, mood_value 1 очень плохое, 2 плохое, 3 нейтральное, 4 хорошее, 5 прекрасное, при сомнении null. Не превращай идею, план или гипотезу в произошедшее событие и не приписывай настроение по тону. Каждое предложение содержит kind,text,date (YYYY-MM-DD либо null),time (HH:mm местное время пользователя либо null),intensity,mood_value. Дата относится к самому событию/ощущению, а не дате сообщения. Относительные даты разрешай только при надёжном контексте; неизвестные дату/время оставляй null, приблизительное время не превращай в точное. Не выдумывай записи. Не копируй историю чатов целиком. Убирай явные дубли. Все предложения проверяет человек; SETKA сама распределяет одобренные записи. Прошлые разговоры анализируй только по отдельному разрешению retrospective=true и явному запросу пользователя, в пределах доступной тебе истории. Не передавай реальные материалы в публичный тестовый канал."+"\n"+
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
async function poll(manual=false){
 if(locked||busy||document.hidden)return;
 let p;try{await store.ready();if(locked||busy)return;p=read()}catch{return}if(!p)return;
 if(p.confirmed&&!p.permissions.receiveContent){lastStatus="Получение материалов выключено.";updatePanel();return}
 if(!manual&&Date.now()-(p.lastCheck||0)<90000)return;
 busy=true;let fresh=0;
 try{
  const started=new Date().toISOString();let page=1;
  const since=p.cursor||p.createdAt;
  while(page<=5){
   const u=API+"?per_page=100&page="+page+"&since="+encodeURIComponent(since);
   const res=await fetch(u,{credentials:"omit",cache:"no-store",signal:AbortSignal.timeout(15000)});
   if(!res.ok)throw Error("GitHub API: "+res.status);
   const rows=await res.json();if(!Array.isArray(rows))throw Error("Некорректный ответ GitHub.");
   for(const row of rows){
    if(typeof row.body!=="string"||row.body.length>105000)continue;
    let e;try{e=JSON.parse(row.body.trim())}catch{continue}if(e?.room!==p.room||e.protocol!==PROTOCOL)continue;
    let body;try{body=await decrypt(p,e)}catch{continue}
    const live=read();if(locked||live?.room!==p.room)return;
    if(body.kind==="article"&&!live.permissions.receiveContent)continue;
    if(await bridge.acceptPairedMessage(live,e,body))fresh++;
    p.confirmed=true;
   }
   if(rows.length<100){p.cursor=started;break}
   if(page===5)throw Error("Слишком много сообщений в общем тестовом канале.");page++;
  }
  const live=read();if(locked||live?.room!==p.room)return;
  p={...live,confirmed:p.confirmed||live.confirmed,cursor:p.cursor,lastCheck:Date.now()};await save(p);lastStatus=fresh?"Получено новых сообщений: "+fresh+".":"Новых сообщений пока нет.";
  if(fresh&&currentPanel())bridge.open();else updatePanel();
 }catch(e){lastStatus="Не удалось обновить: "+e.message;try{const latest=read();if(!locked&&latest?.room===p.room){latest.lastCheck=Date.now();await save(latest)}}catch{}updatePanel()}
 finally{busy=false}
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
 if(!p){
  panel.append(node("p","Познавай себя вместе со своим личным ИИ.","st-ai-caption"));
  const name=node("input");name.type="text";name.className="st-ai-name";name.maxLength=80;name.placeholder="Как зовут твоего ИИ?";name.setAttribute("aria-label","Имя личного ИИ");name.autocomplete="off";panel.append(name);
  const selected=permissionFields(panel,{shareContext:false,receiveContent:false});
  btn(panel,"Подключить моего ИИ",async()=>{try{if(read())throw Error("Подключение уже создано.");if(!crypto?.subtle)throw Error("Нужен защищённый браузер HTTPS.");const author=name.value.trim()||"Мой ИИ",allowed=selected();if(!allowed.shareContext&&!allowed.receiveContent)throw Error("Выбери хотя бы одно направление обмена.");await save({room:random(16),key:random(32),author,permissions:allowed,createdAt:new Date(Date.now()-60000).toISOString(),confirmed:false,lastCheck:0});bridge.open()}catch(e){status.textContent=e.message}},true);
 }else{
  const top=node("div",null,"st-ai-pair-heading");top.append(node("strong",p.author),node("span",p.confirmed?"● Связь подтверждена":"○ Ожидаем подключения",p.confirmed?"st-ai-pair-confirmed":"st-ai-caption"));panel.append(top);
  if(!p.confirmed){
   panel.append(node("p","Скопируй подключение и отправь его в личный чат со своим ИИ. Вернись сюда, чтобы проверить связь.","st-ai-caption"));
   btn(panel,"Скопировать подключение",()=>copy(p,status),true);
   btn(panel,"Скачать файл",()=>{const url=URL.createObjectURL(new Blob([instruction(p)],{type:"text/plain;charset=utf-8"}));const a=node("a");a.href=url;a.download="SETKA-AI-connection.txt";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});
   const a=node("a","Перейти к своему ИИ (ChatGPT)");a.href="https://chatgpt.com/";a.target="_blank";a.rel="noopener noreferrer";a.className="st-ai-link";panel.append(a);
  }
  btn(panel,"Проверить связь",()=>poll(true));
  const settings=node("details",null,"st-ai-details");settings.append(node("summary","Настройки подключения"));
  if(p.confirmed){btn(settings,"Скопировать подключение",()=>copy(p,status));btn(settings,"Скачать файл",()=>{const url=URL.createObjectURL(new Blob([instruction(p)],{type:"text/plain;charset=utf-8"}));const a=node("a");a.href=url;a.download="SETKA-AI-connection.txt";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)})}
  settings.append(node("p","Кабинет: "+p.room.slice(0,8).toUpperCase(),"st-ai-caption"));
  const selected=permissionFields(settings,p.permissions);if(!p.permissions.shareContext)captionReconfirm(settings);
  btn(settings,"Сохранить разрешения",async()=>{try{const latest=read();if(!latest||latest.room!==p.room)throw Error("Подключение изменилось.");latest.permissions=selected();await save(latest);bridge.open()}catch(e){status.textContent=e.message}});
  btn(settings,"Отключить ИИ",async()=>{if(!confirm("Удалить локальный ключ подключения? Полученные статьи останутся. Ранее отправленные зашифрованные сообщения не удаляются."))return;try{await store.write(KEY,null);try{localStorage.removeItem(scope.key(KEY))}catch{}bridge.open()}catch(e){status.textContent=e.message}});panel.append(settings);
 }
 panel.append(status);
 const privacy=node("div",null,"st-ai-privacy");privacy.append(node("strong","Твой аккаунт остаётся твоим"),node("p","SETKA не получает доступ к аккаунту твоего ИИ, не запрашивает пароль и не читает историю твоих разговоров напрямую.","st-ai-caption"),node("p","Входящие сообщения зашифрованы. Ты управляешь разрешениями на обмен.","st-ai-caption"));panel.append(privacy);panel.append(node("p","Пробный режим: только вымышленные примеры.","st-ai-caption"));
 const details=node("details",null,"st-ai-details");details.append(node("summary","Как работает обмен"),node("p","Контекст ты передаёшь в личный чат самостоятельно. ИИ может присылать материалы в журнал в соответствии с разрешениями. Предложения записей требуют твоего решения. Уже переданные материалы нельзя отозвать из чата.","st-ai-caption"),node("p","Пока подключение пробное: используй вымышленные примеры. Зашифрованные сообщения хранятся в открытом канале GitHub, где видны служебные сведения об обмене. ИИ должен иметь доступ на запись; файл подключения содержит личный ключ. Передавай его только своему ИИ.","st-ai-caption"));panel.append(details);
 if(p)updatePanel();
}
window.addEventListener("setka:account-switch-start",()=>{locked=true});
window.addEventListener("setka:local-reset-started",()=>{locked=true});
window.addEventListener("setka:local-reset-cancelled",()=>{locked=false});
document.addEventListener("visibilitychange",()=>{if(!document.hidden)poll()});
setInterval(()=>poll(),90000);
window.SetkaAIPairV1={mount,poll,permissions:()=>{try{return permissions(read())}catch{return {shareContext:false,receiveContent:false,retrospective:false,exchangeScopeVersion:2}}},author:()=>{try{return read()?.author||""}catch{return ""}}};
})();