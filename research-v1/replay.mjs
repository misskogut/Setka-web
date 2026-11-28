import {decodePolarFrame,hrvWindows} from './polar-h10.mjs?v=3';
// Phone/timeline playback ported from admin-replay-first-v34.js.
// Uses the production multipattern renderer and recorded states; no default state.
import {rendererVersion} from './renderer.mjs?v=1.1.2';
import {num} from './model.mjs?v=1.1.2';
import {resolveRecipe} from './recipe.mjs?v=1.1.2';
import {screenAt} from './replay-model.mjs?v=1.1.2';
import {paintInterface} from './interface.mjs?v=1.2.0';
import {canvasGeometry,drawRecordedCanvas} from './replay-geometry.mjs?v=1.1.2';
import {realHeartRates} from './physiology.mjs?v=1.4.0';
export const COVERAGE={full:'Полная',partial:'Частичная',summary:'Только сводка',none:'Данных нет'};
export const EVENT_NAMES={polar_protocol_stage_start:'Начало этапа Polar',polar_protocol_stage_end:'Конец этапа Polar',polar_protocol_finish:'Протокол завершён',polar_protocol_cancel:'Протокол прерван',polar_bio_start:'Биоуправление включено',polar_bio_stop:'Биоуправление выключено',polar_bio_change:'Параметр изменён биосигналом',ui_snapshot:'Сохранён экран',replay_consent:'Изменено согласие на Replay',instructions_close:'Закрыта инструкция',game_back:'Возврат в библиотеку',pattern_open:'Открыт паттерн',pattern_state:'Изменены настройки',app_state:'Слепок экрана',screen:'Открыт экран',session_screen:'Экран сессии',session_view:'Смена экрана',view:'Смена экрана',nav:'Переход',color:'Изменён цвет',color_change:'Изменён цвет',favorite_save:'Сохранена конфигурация',favorite_remove:'Снято сохранение',note_create:'Создана заметка',session_start:'Начало сессии',session_end:'Конец сессии',feedback_submit:'Самооценка после',session_feedback:'Самооценка после',feedback_prompt:'Запрос самооценки',screen_pointer_down:'Касание',screen_pointer_move:'Движение пальца',screen_pointer_up:'Конец касания',screen_pointer_cancel:'Отмена касания',gesture_start:'Начало жеста',gesture_end:'Конец жеста',visibility:'Видимость приложения',library_page:'Раздел библиотеки',session_library_page:'Раздел библиотеки',ui_tap:'Нажата кнопка',screen_scroll:'Прокрутка',note_snapshot:'Слепок заметки',continuation_start:'Просмотр после оценки',instructions_open:'Инструкция',exit:'Выход'};
export const eventName=t=>EVENT_NAMES[t]||'Другое зарегистрированное действие';
export const clock=ms=>{const s=Math.max(0,(num(ms,0)||0)/1000);return `${String(Math.floor(s/60)).padStart(2,'0')}:${String(Math.floor(s%60)).padStart(2,'0')}.${Math.floor((s%1)*10)}`;};
export function stateAt(states,t){let best=null;for(const s of states){if(s.tMs>t)break;best=s;}return best;}
function esc(v){return String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));}
export function mountReplay(root,data,{title='Воспроизведение сессии',onNote=null,loadPolarWindow=null}={}) {
  const events=(data.events||[]).filter(e=>num(e.tMs)!==null).sort((a,b)=>a.tMs-b.tMs);
  const states=(data.states||[]).filter(x=>num(x.tMs)!==null&&x.state).sort((a,b)=>a.tMs-b.tMs);
  const duration=Math.max(num(data.durationMs,0),...events.map(e=>e.tMs),...states.map(s=>s.tMs),1);
  let t=0,speed=1,playing=false,base=0,started=null,raf=0,lastState=null,lastFrame=null;
  const meaningful=events.filter(e=>!['screen_pointer_move','pattern_state','app_state','ui_snapshot'].includes(e.type));
  const viewport=states.find(x=>x.state.viewport)?.state.viewport||data.session?.viewport||null;
  const vw=num(viewport?.width??viewport?.w,390),vh=num(viewport?.height??viewport?.h,844);
  root.innerHTML=`<div class="replay-layout"><div class="replay-phone-area"><div class="phone"><canvas width="${Math.max(96,Math.min(4096,vw))}" height="${Math.max(96,Math.min(4096,vh))}" aria-label="Восстановленный визуальный паттерн"></canvas><div class="phone-interface" aria-label="Зарегистрированный интерфейс приложения"></div><div class="phone-message" aria-live="polite"></div><span class="recorded-pointer" hidden></span><div class="phone-caption"></div></div><p class="muted small">Восстановление по зарегистрированным событиям. Видеозапись экрана не хранится.</p></div><div class="replay-information"><div class="eyebrow">ВИЗУАЛЬНЫЙ REPLAY</div><h2>${esc(title)}</h2><span class="badge">${COVERAGE[data.coverage]||COVERAGE.none}</span><p class="muted">${data.coverage==='summary'?'Сохранилась сводка. Действия и движение паттерна не воспроизводятся.':data.coverage==='none'?'Для этой записи нет событий или визуального состояния.':'Показываются только зарегистрированные состояния. Движение между слепками восстановлено математически; пропущенные действия неизвестны.'}</p><div class="timeline"><div class="time-row"><output class="replay-current">${clock(0)}</output><span>${clock(duration)}</span></div><input type="range" class="replay-range" aria-label="Временная точка воспроизведения" min="0" max="${Math.round(duration)}" step="1" value="0"><div class="event-rail" aria-label="Маркеры событий"></div><div class="play-controls"><button class="primary replay-play" ${states.length||events.length?'':'disabled'} aria-label="Воспроизвести">▶ Воспроизвести</button>${[.5,1,2,3,4,8].map(s=>`<button class="speed ${s===1?'selected':''}" data-speed="${s}" aria-label="Скорость ${String(s).replace('.',',')}">×${String(s).replace('.',',')}</button>`).join('')}</div></div><div class="mini-stats"><div><b>${events.length.toLocaleString('ru-RU')}</b><span>Событий</span></div><div><b>${states.length.toLocaleString('ru-RU')}</b><span>Слепков</span></div><div><b>${events.filter(e=>e.type==='gesture_start').length}</b><span>Жестов</span></div></div><p class="replay-status muted" role="status"></p><div class="replay-state"></div><details><summary>Технические сведения записи</summary><pre class="replay-technical"></pre></details><div class="event-list"><h3>Зарегистрированные действия</h3><div class="events-page"></div></div></div></div>`;
  const canvas=root.querySelector('canvas'),message=root.querySelector('.phone-message'),caption=root.querySelector('.phone-caption'),pointer=root.querySelector('.recorded-pointer'),range=root.querySelector('.replay-range'),play=root.querySelector('.replay-play'),status=root.querySelector('.replay-status'),stateRoot=root.querySelector('.replay-state'),interfaceRoot=root.querySelector('.phone-interface');
  // Timeline comes first on phones; controls remain reachable beside the canvas on desktop.
  const controls=document.createElement('div');controls.className='replay-controls-top';controls.append(root.querySelector('.timeline'));root.querySelector('.replay-layout').prepend(controls);
  root.querySelector('.phone').style.aspectRatio=`${canvas.width}/${canvas.height}`;
  root.querySelector('.replay-technical').textContent=JSON.stringify({coverage:data.coverage,provenance:data.provenance||null,rendererVersion,recordedViewport:viewport||null,truncated:!!data.truncated,digest:data.digest||null},null,2);
  let eventPage=0,lastUI=null;
  const patternSurface=document.createElement('canvas');
  const pulseAt=document.createElement('p');pulseAt.className='muted small';pulseAt.setAttribute('aria-live','polite');root.querySelector('.timeline').append(pulseAt);
  const sessionStart=Date.parse(data.session?.started_at||data.session?.startedAt),pulse=realHeartRates(data.physio).map(x=>({...x,offset:Date.parse(x.observedAt)-sessionStart})).filter(x=>Number.isFinite(x.offset)).sort((a,b)=>a.offset-b.offset);
  // Same time cursor as visual playback; no interpolated measurements across missing data.
  const rrWindows=hrvWindows(data.physio||[]).map(w=>({...w,offset:Date.parse(w.end)-sessionStart})).filter(w=>Number.isFinite(w.offset)&&w.offset>=0&&w.offset<=duration);
  const realPulse=pulse.filter(x=>x.offset>=0&&x.offset<=duration);
  const stageEvents=events.filter(e=>e.type==='polar_protocol_stage_start'||e.type==='polar_protocol_stage_end'||e.type==='polar_protocol_cancel'||e.type==='polar_protocol_finish');
  const track=document.createElement('div');track.className='polar-replay-track';
  const label=document.createElement('p');label.className='muted small';
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 640 124');svg.setAttribute('width','100%');svg.setAttribute('role','img');svg.setAttribute('aria-label','Биометрическая дорожка ЧСС и RMSSD');
  function elem(name,attrs){const el=document.createElementNS(ns,name);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));svg.append(el);return el}
  const tx=ms=>40+590*Math.max(0,Math.min(duration,ms))/duration;
  function series(rows,value,y0,y1,maxGap,color){if(!rows.length)return;const vals=rows.map(value),lo=Math.min(...vals),hi=Math.max(...vals);let prev=null,d='';for(const row of rows){const v=value(row),y=y1-(v-lo)/Math.max(1,hi-lo)*(y1-y0),x=tx(row.offset);d+=(prev===null||row.offset-prev>maxGap?'M':'L')+x.toFixed(1)+' '+y.toFixed(1)+' ';prev=row.offset;elem('circle',{cx:x,cy:y,r:1.3,fill:color})}elem('path',{d,stroke:color,'stroke-width':1.5,fill:'none'})}
  for(const [name,y] of [['ЧСС',24],['HRV',78],['Этап',112]]){const v=elem('text',{x:0,y,fill:'currentColor','font-size':10});v.textContent=name}
  series(realPulse,x=>Number(x.value),8,43,15000,'#bc7090');series(rrWindows,x=>x.rmssd,60,94,90000,'#479e91');
  for(const e of stageEvents.filter(e=>e.type==='polar_protocol_stage_start'))elem('line',{x1:tx(e.tMs),x2:tx(e.tMs),y1:99,y2:121,stroke:'#9276bf','stroke-width':3});
  const cursor=elem('line',{x1:40,x2:40,y1:0,y2:124,stroke:'currentColor','stroke-dasharray':'3 3'});
  if(realPulse.length||rrWindows.length||stageEvents.length){track.append(svg,label);root.querySelector('.timeline').append(track);svg.addEventListener('click',e=>{const box=svg.getBoundingClientRect();if(!box.width)return;pause();paint((640*(e.clientX-box.left)/box.width-40)/590*duration,true)})}
  let rawBucket=null,rawRows=[],rawStatus='',rawSerial=0,rawLast=null;
  const rawTrack=document.createElement('div');rawTrack.className='muted small';
  if(loadPolarWindow&&Number.isFinite(sessionStart))root.querySelector('.timeline').append(rawTrack);
  function rawPaint(t){
   if(!loadPolarWindow||!Number.isFinite(sessionStart))return;
   const bucket=Math.floor(t/10000),absolute=sessionStart+t;
   if(bucket!==rawBucket){rawBucket=bucket;rawRows=[];rawLast=null;rawStatus='Загрузка исходных сигналов…';const serial=++rawSerial,from=sessionStart+bucket*10000-2000,to=from+12000;
    Promise.resolve(loadPolarWindow(new Date(from).toISOString(),new Date(to).toISOString())).then(r=>{if(serial!==rawSerial||!root.isConnected)return;rawRows=(r.items||[]).map(row=>{try{const bytes=Uint8Array.from(atob(row.raw_b64),c=>c.charCodeAt(0));return {...row,at:Date.parse(row.received_at),decoded:decodePolarFrame(new DataView(bytes.buffer))}}catch(_){return null}}).filter(Boolean);rawStatus=r.unconfirmed?'Связь с аккаунтной сессией не подтверждена':r.truncated?'Окно усечено сервером':'';rawLast=null;rawPaint(Number(range.value))}).catch(()=>{if(serial===rawSerial){rawStatus='Исходные сигналы недоступны';rawLast=null;rawPaint(Number(range.value))}});
   }
   const ecg=rawRows.filter(r=>r.decoded?.metric==='ecg'&&r.at<=absolute&&absolute-r.at<=2000).at(-1),acc=rawRows.filter(r=>r.decoded?.metric==='accelerometer'&&r.at<=absolute&&absolute-r.at<=2000).at(-1);
   const key=[ecg?.id,acc?.id,rawStatus].join('|');if(key===rawLast)return;rawLast=key;
   const v=ecg?.decoded.samples||[],a=acc?.decoded.samples?.at(-1),peak=Math.max(1,...v.map(Math.abs));
   rawTrack.innerHTML='<b>Исходные сигналы Polar</b><p>'+esc(rawStatus||'Привязка по времени получения Bluetooth-пакета; часы датчика сохранены отдельно.')+'</p>'+(v.length>1?'<svg viewBox="0 0 640 80" width="100%" role="img" aria-label="ЭКГ блока"><polyline fill="none" stroke="currentColor" points="'+v.map((x,i)=>[i*640/(v.length-1),40-x/peak*37].join(',')).join(' ')+'"/></svg><p>ЭКГ: '+esc(clock(ecg.at-sessionStart))+'</p>':'<p>ЭКГ: нет блока для этой точки</p>')+'<p>XYZ: '+(a?esc(a.join(' / ')+' mg · '+clock(acc.at-sessionStart)):'нет блока для этой точки')+'</p>';
  }
  function updatePolarTrack(t){cursor.setAttribute('x1',tx(t));cursor.setAttribute('x2',tx(t));const w=rrWindows.filter(x=>x.offset<=t).at(-1),stage=stageEvents.filter(x=>x.tMs<=t).at(-1);label.textContent=(w&&t-w.offset<=90000?'RMSSD: '+w.rmssd.toFixed(1)+' мс · окно завершено '+clock(w.offset):'RMSSD: нет завершённого окна')+(stage?.type==='polar_protocol_stage_start'?' · этап: '+({baseline:'покой',visual:'визуальный',audiovisual:'аудиовизуальный',recovery:'восстановление'}[stage.payload?.stage]||'неизвестен'):'');}
  function showEvents(){const page=root.querySelector('.events-page'),rows=meaningful.slice(eventPage*30,eventPage*30+30);page.innerHTML=rows.map((e,i)=>`<button class="event-item" data-index="${eventPage*30+i}"><time>${clock(e.tMs)}</time><span>${esc(eventName(e.type))}</span></button>`).join('')||'<p class="muted">Действия не записаны.</p>';if(meaningful.length>30)page.insertAdjacentHTML('beforeend',`<div class="row"><button class="events-prev" ${eventPage===0?'disabled':''}>Назад</button><span>${eventPage+1} / ${Math.ceil(meaningful.length/30)}</span><button class="events-next" ${(eventPage+1)*30>=meaningful.length?'disabled':''}>Далее</button></div>`);page.querySelectorAll('[data-index]').forEach(b=>b.onclick=()=>{const e=meaningful[Number(b.dataset.index)];pause();paint(e.tMs,true);if(e.type==='note_create'&&onNote)onNote(e);});const prev=page.querySelector('.events-prev'),next=page.querySelector('.events-next');if(prev)prev.onclick=()=>{eventPage--;showEvents();};if(next)next.onclick=()=>{eventPage++;showEvents();};}
  showEvents();
  // Markers use real event offsets. Dense RAW events stay in the paged list.
  meaningful.slice(0,500).forEach(e=>{const b=document.createElement('button');b.className='event-marker';b.style.left=`${Math.min(100,e.tMs/duration*100)}%`;b.title=`${clock(e.tMs)} · ${eventName(e.type)}`;b.setAttribute('aria-label',b.title);b.onclick=()=>{pause();paint(e.tMs,true);};root.querySelector('.event-rail').append(b);});
  function paint(ms,seek=false){
    t=Math.max(0,Math.min(duration,ms));range.value=String(Math.round(t));root.querySelector('.replay-current').textContent=clock(t);
    updatePolarTrack(t);rawPaint(t);
    const entry=stateAt(states,t),state=entry?.state;
    const sample=pulse.filter(x=>x.offset<=t).at(-1);pulseAt.textContent=sample&&t-sample.offset<15000?`Пульс: ${sample.value} уд/мин · измерение ${clock(sample.offset)}${sample.patternId?` · ${patternName(sample.patternId)}`:''}`:'Пульс для этой точки не зарегистрирован';
    const screen=screenAt(events,entry,t),{visible,view,overlay,ui}=screen;
    const recipe=resolveRecipe(state||{}),pid=recipe.recordedId;
    const canRender=visible&&!overlay&&view==='game'&&recipe.ok&&num(state?.frame)!==null;
    if(ui!==lastUI||entry!==lastState){paintInterface(interfaceRoot,ui,canvas.width,canvas.height,state||{});lastUI=ui;}
    // The interface layer follows recorded geometry and is scaled with the phone.
    interfaceRoot.style.transform=`scale(${root.querySelector('.phone').clientWidth/(Number(ui?.viewport?.width)||canvas.width)},${root.querySelector('.phone').clientHeight/(Number(ui?.viewport?.height)||canvas.height)})`;
    interfaceRoot.hidden=!visible||!ui||ui.kind==='restricted';
    if(canRender){
      canvas.hidden=false;message.hidden=true;
      const frame=Number(state.frame)+Math.max(0,t-entry.tMs)/16.6667;
      if(seek||entry!==lastState||lastFrame!==null&&frame<lastFrame){canvas.getContext('2d').clearRect(0,0,canvas.width,canvas.height);}
      drawRecordedCanvas(canvas,patternSurface,recipe,state,frame,seek||entry!==lastState||lastFrame!==null&&frame<lastFrame);lastFrame=frame;
      caption.textContent=`${patternName(recipe.renderId)} · ${recipe.config.colorModeIndex===undefined?'':`цвет ${Number(recipe.config.colorModeIndex)+1}`}`;
      status.textContent=[recipe.compatibility==='historical-alias'?'Исторический рендер найден. Исходная версия и идентификатор сохранены.':'',recipe.configurationSource==='configuration-code'?'Настройки восстановлены из сохранённого кода конфигурации.':'',ui?.elements?.length?`Элементы интерфейса сохранены на ${clock(screen.uiAt)}. Состояние паттерна обновляется по событиям.`:'Элементы интерфейса этого экрана не записаны; показан подтверждённый паттерн.',entry.source==='note-snapshot'?'Подтверждён кадр создания заметки.':viewport?'Размер экрана сохранён.':'Размер исходного экрана неизвестен; масштаб приблизительный.',canvasGeometry(state)?'Границы полотна сохранены.':'Границы полотна не записаны; обрезка изображения приблизительная.',state.config?.backgroundAlpha<254||recipe.renderId==='stereo-dna'?'Шлейф между кадрами зависит от истории отрисовки; после перемотки он приблизительный.':''].filter(Boolean).join(' ');
    }else{
      canvas.hidden=true;lastFrame=null;caption.textContent='';
      const hasUI=visible&&ui?.elements?.length;
      message.hidden=!!hasUI;
      const reason=!entry?'Слепок отсутствует в этой временной точке.':!recipe.ok?({unknown_pattern:'Идентификатор паттерна не распознан.',unsupported_version:'Для записанной версии пока нет подтверждённого рендера.',incomplete_configuration:'Часть настроек отсутствует, и код конфигурации не сохранился.',configuration_conflict:'Слепок и код конфигурации расходятся.',invalid_configuration_code:'Код конфигурации повреждён.'}[recipe.reason]||'Настройки не подтверждены.'):num(state?.frame)===null?'Кадр паттерна не сохранён.':'Визуальное состояние не зарегистрировано.';
      if(!hasUI)message.innerHTML=!visible?'<span class="eyebrow">ПРИЛОЖЕНИЕ СКРЫТО</span><h3>Просмотр прерван</h3>':overlay||view&&view!=='game'?`<span class="eyebrow">ЗАРЕГИСТРИРОВАННЫЙ ЭКРАН</span><h3>${esc(overlay?.title||ui?.title||pageName(view))}</h3><p>${ui?.kind==='restricted'?'Экраны входа исключены из записи.':'Название экрана сохранено. Расположение и содержимое элементов не записаны.'}</p>`:`<span class="eyebrow">${data.coverage==='summary'?'СОХРАНИЛАСЬ СВОДКА':'НЕПОЛНАЯ ЗАПИСЬ'}</span><h3>Нет изображения для этой точки</h3><p>${esc(reason)}</p>`;
      status.textContent=hasUI?'Показаны зарегистрированные элементы экрана. Вводимый текст исключён.':'Можно перейти к ближайшему сохранённому паттерну. Пропущенные действия не дорисовываются.';
    }
    if(entry!==lastState||seek){const cfg=recipe.ok?recipe.config:state?.config||{};stateRoot.innerHTML=state?`<h3>${esc(pid?patternName(recipe.renderId||pid):'Состояние экрана')}</h3><p class="muted small">Слепок на ${clock(entry.tMs)}${state.frame==null?'':` · кадр ${Number(state.frame).toFixed(2)}`}</p><dl class="parameters">${Object.entries(cfg).filter(([k,v])=>k!=='patternId'&&typeof v!=='object').map(([k,v])=>`<div><dt>${esc(parameterName(k))}</dt><dd>${esc(typeof v==='boolean'?v?'Да':'Нет':v)}</dd></div>`).join('')}</dl><details><summary>Точные данные слепка и восстановление</summary><pre>${esc(JSON.stringify({recorded:state,resolution:recipe},null,2))}</pre></details>`:'<p class="muted">Настройки для этой точки неизвестны.</p>';}
    lastState=entry;
    let ptr=null;
    for(const e of events){if(e.tMs>t)break;if(['screen_pointer_down','screen_pointer_move'].includes(e.type))ptr=e;else if(['screen_pointer_up','screen_pointer_cancel'].includes(e.type))ptr=null;}
    const pos=ptr?.payload;pointer.hidden=!pos||!visible||t-ptr.tMs>2000;
    if(pos){const x=num(pos.nx)??(num(pos.x)!==null&&viewport?Number(pos.x)/canvas.width:null),y=num(pos.ny)??(num(pos.y)!==null&&viewport?Number(pos.y)/canvas.height:null);pointer.hidden=x===null||y===null||!visible||t-ptr.tMs>2000;if(!pointer.hidden){pointer.style.left=`${Math.max(0,Math.min(1,x))*100}%`;pointer.style.top=`${Math.max(0,Math.min(1,y))*100}%`;pointer.textContent=pos.fingers>1?'2':'';}}
  }
  function pause(){playing=false;cancelAnimationFrame(raf);play.textContent='▶ Воспроизвести';play.setAttribute('aria-label','Воспроизвести');}
  function tick(now){if(!playing||!root.isConnected){pause();return;}if(started===null)started=now;paint(base+(now-started)*speed);if(t>=duration){pause();return;}raf=requestAnimationFrame(tick);}
  play.onclick=()=>{if(playing){pause();return;}if(t>=duration)t=0;playing=true;base=t;started=null;play.textContent='Ⅱ Пауза';play.setAttribute('aria-label','Пауза');raf=requestAnimationFrame(tick);};
  range.oninput=()=>{pause();paint(Number(range.value),true);};
  root.querySelectorAll('.speed').forEach(b=>b.onclick=()=>{speed=Number(b.dataset.speed);base=t;started=null;root.querySelectorAll('.speed').forEach(x=>x.classList.toggle('selected',x===b));});
  const firstVisual=states.find(s=>s.state.view==='game'&&resolveRecipe(s.state).ok&&num(s.state.frame)!==null);
  if(firstVisual){const jump=document.createElement('button');jump.className='replay-first-visual';jump.textContent=`Показать первый сохранённый паттерн · ${clock(firstVisual.tMs)}`;jump.onclick=()=>{pause();paint(firstVisual.tMs,true)};root.querySelector('.timeline').append(jump);}
  paint(0,true);return {stop:pause,seek:ms=>{pause();paint(ms,true);}};
}
export const PATTERN_NAMES={'tentacle-orbit':'Орбита щупалец',dandelion:'Одуванчик','fish-wave':'Носовая волна','breathing-fractal':'Дыхательный фрактал','breathing-fractal-growth':'Растущий фрактал','rgb-glitch-rings':'Цветные кольца','stereo-dna':'Стереоспираль'};
export const patternName=id=>globalThis.SetkaPatternRegistryV1?.title?.(id)||PATTERN_NAMES[id]||'Неизвестный паттерн';
export function setPatternNames(rows){globalThis.SetkaPatternRegistryV1?.setTitles?.(rows||[]);for(const x of rows||[])if(typeof x.title==='string'&&x.title.trim()&&x.title.length<=80)PATTERN_NAMES[x.pattern_id||x.patternId]=x.title;}
const pageName=id=>({library:'Библиотека',today:'Сегодня',symptoms:'Симптомы',me:'Я',notes:'Заметки',game:'Паттерн'})[id]||'Экран приложения';
const PARAMETERS={numTentacles:'Количество щупалец',tentacleLength:'Длина щупалец',baseRadius:'Радиус центра',movementSpeed:'Скорость движения',colorSpeed:'Скорость цвета',circleSize:'Размер кругов',lineWeight:'Толщина линий',segmentStep:'Шаг элементов',colorModeIndex:'Цветовой режим',v1:'Форма',numShapes:'Число элементов',angleSpeed:'Скорость вращения',tSpeed:'Скорость изменения',backgroundAlpha:'Непрозрачность фона',pointSize:'Размер точек',zoom:'Масштаб',numLayers:'Количество слоёв',ringSpacing:'Расстояние между кольцами',waveSpeed:'Скорость волны',waveAmplitude:'Амплитуда волны',glitchEnabled:'Цветовое смещение',glitchOffset:'Величина смещения',ringAlpha:'Непрозрачность колец',strokeW:'Толщина линий',baseLen:'Длина ветви',pulseSpd:'Скорость дыхания',pulseSpeed:'Скорость роста',pulseAmp:'Амплитуда дыхания',branches:'Количество ветвей',layers:'Число уровней',hueRate:'Скорость цвета',maxDepth:'Глубина роста',levelSpeedRatio:'Скорость уровней',firstLevelFactor:'Первый уровень',numRings:'Количество колец',baseSpacing:'Расстояние между кольцами',invertDirection:'Обратное направление',angleStep:'Шаг спирали',spacing:'Расстояние между точками',numPoints:'Количество точек',amplitude:'Ширина спирали',eyeSeparation:'Разделение изображений',stereoAngle:'Угол стереоэффекта',glowStrength:'Свечение',timeSpeed:'Скорость движения'};
export const parameterName=k=>globalThis.SetkaPatternRegistryV1?.list?.().flatMap(p=>p.controls).find(row=>row[1]===k)?.[0]||PARAMETERS[k]||'Дополнительный параметр';
