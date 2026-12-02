import {createBioPanel} from './research-v1/biosquish-v1.mjs?v=20261201-stable-playback';
import {createBioPanel as createOriginalBioPanel} from './research-v1/biosquish-original-v1.mjs?rev=e0d70df';
import {createPolarExperiment} from './research-v1/polar-experiment-v1.mjs';
import {parseHeartRateMeasurement,realHeartRates,isRealPhysio} from './research-v1/physiology.mjs?v=1.4.0';

import {PMD,isPolarH10,createPolarCapture,hrvWindows,polarSession} from './research-v1/polar-h10.mjs?v=2';

export function createPulseController({C,bluetooth,context=()=>({}),now=()=>Date.now(),changed=()=>{},samplesReceived=()=>{}}){
  let device=null,characteristic=null,generation=0,status='idle',last=null,error='',listener=null,disconnectListener=null,connectionId=null,connectedAt=0;
  const captureContext=()=>({...context(),connectionId});const polar=createPolarCapture({context:captureContext,changed:()=>{}});
  const emit=()=>changed(state());
  const state=()=>({status,error,connectedAt,connectionId:status==='connected'?connectionId:null,deviceName:device?.name||null,last,live:status==='connected'&&!error&&last&&now()-Date.parse(last.observedAt)<=15000&&isRealPhysio(last)});
  function cleanup(){
    polar.detach();
    if(characteristic&&listener)characteristic.removeEventListener('characteristicvaluechanged',listener);
    if(device&&disconnectListener)device.removeEventListener('gattserverdisconnected',disconnectListener);
    try{Promise.resolve(characteristic?.stopNotifications?.()).catch(()=>{})}catch(_){}
    try{device?.gatt?.disconnect?.()}catch(_){}
    characteristic=null;listener=null;disconnectListener=null;
  }
  function receive(event){
    const parsed=parseHeartRateMeasurement(event.target?.value);if(!parsed){error='Датчик прислал неполное измерение. Ожидаем следующее.';emit();return}
    const at=new Date(now()).toISOString(),ctx=captureContext(),measurementId=C.id('measurement');
    const quality=parsed.contactSupported&&!parsed.contactDetected?'no_contact':parsed.bpm>0?'ok':'invalid';
    const common={observedAt:at,sourceType:'ble_heart_rate',sourceId:device?.id||null,deviceName:device?.name||'Пульсометр',quality,
      sessionId:ctx.sessionId||null,phase:ctx.phase||'free',visitId:ctx.visitId||null,exposureId:ctx.exposureId||null,
      patternId:ctx.patternId||null,patternVersion:ctx.patternVersion??null,configKey:ctx.configKey||null,frame:ctx.frame??null,
      payload:{...ctx,measurementId,transport:'bluetooth-gatt',service:'heart_rate',characteristic:'heart_rate_measurement',captureVersion:1,
        contactSupported:parsed.contactSupported,contactDetected:parsed.contactDetected}};
    const sample={...common,id:C.id('phy'),metric:'heart_rate',value:parsed.bpm,unit:'bpm'};C.addPhysioSample(sample);
    const ids=[sample.id];let beatAtMs=Date.parse(at)-parsed.rrMs.slice(1).reduce((a,b)=>a+b,0);
    for(let rrIndex=0;rrIndex<parsed.rrMs.length;rrIndex++){const rr=parsed.rrMs[rrIndex];if(rrIndex)beatAtMs+=rr;const row={...common,id:C.id('phy'),metric:'rr_interval',value:rr,unit:'ms',payload:{...common.payload,connectionId,rrIndex,beatAtMs,beatTimeBasis:'estimated_from_notification'}};C.addPhysioSample(row);ids.push(row.id)}
    last=sample;error=quality==='no_contact'?'Датчик не чувствует контакт с телом. Поправь его положение.':quality==='invalid'?'Датчик ещё не передал пригодное измерение.':'';
    samplesReceived({sampleIds:ids,measurementId,observedAt:at,sessionId:common.sessionId});emit();
  }
  async function connect(){
    if(status==='selecting'||status==='connecting'||status==='connected')return false;
    if(typeof bluetooth?.requestDevice!=='function'){error='Этот браузер не умеет подключать Bluetooth-пульсометр.';emit();return false}
    cleanup();device=null;last=null;error='';status='selecting';const own=++generation;emit();
    try{
      // Invoke the real browser chooser directly within the user's click gesture.
      const chosen=await bluetooth.requestDevice({filters:[{services:['heart_rate']}],optionalServices:['battery_service',PMD]});
      if(own!==generation)return false;device=chosen;connectionId=C.id('ble_connection');status='connecting';emit();
      disconnectListener=()=>{if(own!==generation)return;generation++;cleanup();status='disconnected';error='Связь с датчиком прервалась. Подключи его снова.';C.recordEvent('sensor_disconnected',{sourceType:'ble_heart_rate',reason:'connection-lost'},false);emit()};
      device.addEventListener('gattserverdisconnected',disconnectListener);
      const server=await chosen.gatt.connect();if(own!==generation){chosen.gatt?.disconnect?.();return false}
      const service=await server.getPrimaryService('heart_rate');if(own!==generation)return false;
      const selected=await service.getCharacteristic('heart_rate_measurement');if(own!==generation)return false;characteristic=selected;
      listener=event=>{if(own===generation)receive(event)};characteristic.addEventListener('characteristicvaluechanged',listener);
      await selected.startNotifications();if(own!==generation){try{await selected.stopNotifications()}catch(_){}return false}
      status='connected';connectedAt=now();const d=C.getData();d.physio=d.physio||{samples:[],sources:[]};
      if(!d.physio.sources.some(s=>s.sourceId===device.id))d.physio.sources.push({id:C.id('source'),sourceType:'ble_heart_rate',sourceId:device.id,deviceName:device.name||'Пульсометр',firstSeenAt:new Date(now()).toISOString()});
      if(isPolarH10(device.name))void (async()=>{await polar.attach(server);if(own!==generation)return;try{await server.getPrimaryService(PMD)}catch(_){return}if(own!==generation)return;if(window.confirm('Включить доступные измерения ЭКГ и движения с локальным сохранением на устройстве?'))await polar.start()})();
      C.save();C.recordEvent('sensor_connected',{sourceType:'ble_heart_rate',deviceName:device.name||null},false);emit();return true;
    }catch(e){
      if(own!==generation)return false;cleanup();status='idle';
      error=({NotFoundError:'Устройство не выбрано или не найдено. Можно попробовать снова.',NotAllowedError:'Браузер не разрешил подключение. Проверь разрешение Bluetooth.',SecurityError:'Проверь разрешение Bluetooth и открой SETKA по защищённой ссылке.',NetworkError:'Нет связи с датчиком. Приблизь его и отключи от других приложений.',NotSupportedError:'Этот датчик не передаёт пульс стандартным способом.'})[e?.name]||'Не удалось подключить пульсометр. Включи его и попробуй снова.';emit();return false;
    }
  }
  function disconnect(){generation++;cleanup();device=null;last=null;status='idle';error='';C.save();C.recordEvent('sensor_disconnected',{sourceType:'ble_heart_rate',reason:'user'},false);emit()}
  return {connect,disconnect,state,refresh:emit,polar};
}

if(typeof window!=='undefined'&&window.SetkaStandaloneV34){
  const C=window.SetkaStandaloneV34,S=window.SetkaApp,esc=C.esc;
  let experiment=null;
  const bio=(new URLSearchParams(location.search).get('bioOriginal')==='1'?createOriginalBioPanel:createBioPanel)(C,{getECG:()=>controller.polar.ecgPackets(),loadECG:id=>controller.polar.loadECG(id),getConnection:()=>controller.state().connectionId,getContext:()=>context(),drawReplay:(canvas,config,frame,id)=>{try{const registry=window.SetkaPatternRegistryV1;if(!registry?.has(id)||!Number.isFinite(frame))return false;const g=canvas.getContext('2d');g.setTransform(1,0,0,1,0,0);registry.render(g,canvas.width,canvas.height,config,frame,false,id);return true}catch(_){return false}}});
  let advancedOpen=false;
  const context=()=>{
    C.patternExposure?.refresh?.();
    const session=C.getActiveSession(),exposure=C.patternExposure?.current?.(),st=S.getState?.(),protectedScreen=window.__SETKA_REPLAY_CAPTURE_V1__?.restricted?.();
    const music=window.SetkaMusicV1?.state?.(),musicKey=music?JSON.stringify((music.active||[]).filter(x=>x.level>0).map(x=>[x.id,x.level]).sort((a,b)=>String(a[0]).localeCompare(String(b[0])))):null;
    const synthetic=!!window.__SETKA_SYNTHETIC_GAMEPLAY_V1__;
    // Gameplay state is the fallback source when exposure telemetry is unavailable.
    const shown=st?.view==='game'&&!document.hidden&&!protectedScreen&&!!(synthetic||exposure||st?.patternId)&&!!(st?.patternId||exposure?.patternId);
    const patternId=shown?(synthetic?st?.patternId:(exposure?.patternId||st?.patternId)):null;
    const config=shown?(exposure?.config||st?.config||null):null;
    const configKey=shown?(exposure?.configKey||st?.configKey||null):null;
    return {...experiment?.protocolContext(),musicKey,musicContext:music?{mode:music.mode,speed:music.speed,active:music.active.map(({id,level,angle,radius,spatialized,positionSeconds})=>({id,level,angle,radius,spatialized,positionSeconds}))}:null,sessionId:session?.id||null,phase:session?.phase||'free',sessionElapsedMs:session?Math.max(0,Date.now()-Date.parse(session.startedAt)):null,
      visitId:C.patternExposure?.visitId||null,exposureId:shown&&!synthetic?(exposure?.exposureId||null):null,patternVisible:shown,
      patternId,patternVersion:shown?S.getPatterns?.().find(p=>p.id===patternId)?.version??null:null,
      configKey,frame:shown?(Number.isFinite(exposure?.frame)?exposure.frame:(Number.isFinite(st?.frame)?st.frame:0)):null,
      config:config?JSON.parse(JSON.stringify(config)):null,
      view:protectedScreen?'protected':document.hidden?'background':document.getElementById('st34Layer')&&!document.getElementById('st34Layer').classList.contains('hidden')?'overlay':st?.view||null};
  };
  const controller=createPulseController({C,bluetooth:navigator.bluetooth,context,changed:()=>render(),samplesReceived:detail=>window.dispatchEvent(new CustomEvent('setka:physio-sample',{detail}))});
  experiment=createPolarExperiment({C,S,controller,context});
  const supported=typeof navigator.bluetooth?.requestDevice==='function'&&window.isSecureContext;
  const elapsed=state=>{const n=Math.max(0,Math.floor((Date.now()-state.connectedAt)/1000));return [Math.floor(n/3600),Math.floor(n/60)%60,n%60].map(x=>String(x).padStart(2,'0')).join(':')};
  function updateSensorTimer(){const state=controller.state(),on=state.status==='connected',timer=document.getElementById('st34Timer');if(timer){let badge=document.getElementById('st34SensorTimer');if(!badge){badge=document.createElement('div');badge.id='st34SensorTimer';badge.style.cssText='position:absolute;z-index:139;left:50%;transform:translateX(-50%);height:27px;padding:0 10px;border:1px solid #ffffff30;border-radius:14px;background:#0009;align-items:center;gap:6px;font-size:11px;white-space:nowrap;font-variant-numeric:tabular-nums;pointer-events:none';badge.innerHTML='<span></span><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z M3 11h5l2-4 3 8 2-4h6"/></svg>';timer.after(badge)}badge.style.top=getComputedStyle(timer).top;badge.style.display=on&&S.getState()?.view==='game'?'flex':'none';badge.style.color=state.live?'#c9aaff':'#999';badge.firstElementChild.textContent=on?elapsed(state):'';timer.style.visibility=on?'hidden':''}const top=document.querySelector('[data-sensor-elapsed]');if(top){top.hidden=!on;top.textContent=on?elapsed(state):''}const hr=document.getElementById('st34HrPill');if(hr)hr.classList.remove('show')}
  setInterval(updateSensorTimer,500);
  function render(){
    const state=controller.state();updateSensorTimer();
    const root=document.getElementById('stPulseReal');if(!root||document.querySelector('#st34Layer .st-title')?.textContent!=='Пульс')return;
    if(root.contains(document.activeElement)&&document.activeElement?.matches?.('select,input'))return;
    const helpOpen=root.querySelector("details")?.open===true;
    const history=realHeartRates(C.getData().physio?.samples),average=history.length?Math.round(history.reduce((n,x)=>n+Number(x.value),0)/history.length):null;
    const label={idle:'Датчик не подключён',selecting:'Выбери пульсометр в окне Bluetooth',connecting:'Подключаем датчик…',connected:state.live?'Показания поступают':'Ожидаем измерение от датчика',disconnected:'Связь с датчиком прервалась'}[state.status];
    root.innerHTML=`<article class="st-card" data-pulse-top style="padding:14px;border-radius:18px"><div style="display:flex;align-items:center;justify-content:space-between"><div class="st-muted">Текущий пульс</div><span data-sensor-elapsed style="margin-left:auto;margin-right:8px;color:#c9aaff;font-variant-numeric:tabular-nums;font-size:12px" hidden></span><svg data-device-heart width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" opacity=".5" stroke-width="1.7"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/><path d="M3 11h5l2-4 3 8 2-4h6"/></svg></div><div style="display:flex;align-items:center;justify-content:space-between;margin:12px 0"><div data-real-bpm style="font-size:30px;font-weight:650">${state.live?esc(state.last.value):'—'} <span style="font-size:14px;font-weight:400;color:#aaa">уд/мин</span></div><div data-demo-bpm hidden style="font-size:24px;font-weight:650;color:#c9aaff"></div></div><button type="button" data-connect style="width:100%;border:1px solid #555;border-radius:30px;background:transparent;color:inherit;padding:12px;font:inherit">${state.status==='connected'?'Завершить запись':['selecting','connecting'].includes(state.status)?'Подключение…':'Подключить устройство'}</button><div data-pulse-status class="st-muted" style="font-size:12px;margin-top:6px" ${!state.error&&!state.deviceName?'hidden':''}>${esc(state.error||state.deviceName||'')}</div></article>`;
    const top=document.querySelector('#st34Layer');
    if(top&&!top.querySelector('[data-pulse-info]')){
    const button=document.createElement('button');button.type='button';button.className='st34-metric-help';button.dataset.pulseInfo='1';button.textContent='i';button.setAttribute('aria-label','Информация о пульсе');button.style.cssText='position:absolute;top:16px;right:16px;z-index:5';top.append(button);
    const syncInfo=()=>{const title=top.querySelector('.st-title');button.hidden=title?.textContent?.trim()!=='Пульс';button.style.display=button.hidden?'none':'grid';if(button.hidden)return;const back=title.closest('.st-head')?.querySelector('button')||top.querySelector('.st-back');const rect=back?.getBoundingClientRect(),base=top.getBoundingClientRect();const size=Math.min(28,rect?.width||28);Object.assign(button.style,{width:size+'px',height:size+'px',fontSize:'14px',fontWeight:'400',right:'18px',top:(rect&&rect.height?rect.top-base.top+(rect.height-size)/2:44)+'px',border:back?getComputedStyle(back).border:'1px solid rgba(255,255,255,.25)',color:back?getComputedStyle(back).color:'#fff'})};new MutationObserver(syncInfo).observe(top,{childList:true,subtree:true,characterData:true});syncInfo();
    button.onclick=()=>{if(document.getElementById('st34InfoOverlay'))return;const overlay=document.createElement('div');overlay.id='st34InfoOverlay';overlay.style.cssText='align-items:center;background:transparent;backdrop-filter:none;-webkit-backdrop-filter:none';const sheet=document.createElement('div');sheet.className='st34-sheet';sheet.setAttribute('role','dialog');sheet.setAttribute('aria-label','Информация о пульсе');const head=document.createElement('div');head.className='st34-sheet-head';head.innerHTML='<h2>Пульс</h2><button type="button" class="st34-close" aria-label="Закрыть">×</button>';const guide=document.createElement('div');guide.style.cssText='font-size:13px;line-height:1.5;display:grid;gap:12px;overflow:auto;max-height:65dvh;padding-right:2px';guide.innerHTML='<div><b>Биосквиш</b><div style="margin-top:4px">Интерактивная визуализация твоего сердцебиения. Один полный виток соответствует одному удару сердца по измеренной частоте пульса. Чем выше пульс, тем меньше сердечки, а чем ниже — тем крупнее.</div></div><div><b>Хронология</b><div style="margin-top:4px">История твоего сердцебиения на протяжении сессии. Наблюдения отмечают заметные изменения пульса, не определяя их причину.</div></div><b style="padding-top:4px;border-top:1px solid #ffffff20">Управление</b>';const entries=[['↻','Автовращение','Вращение вокруг своей оси.'],['◉◉','Стереопара','Объёмное восприятие при расфокусировке взгляда.'],['Пульс','Пульс','Показать или скрыть сердечный ритм.'],['ЭКГ','ЭКГ','Показать или скрыть электрический сигнал сердца.'],['range','Сжать — Растянуть','Изменение расстояния между ударами.'],['range','Бегунок времени',''],['one','Один палец','Вращение.'],['two','Два пальца','Приближение, отдаление и перемещение в любую сторону.'],['Демо','Демо','Пример на искусственном пульсе и ЭКГ.']];for(const [symbol,label,description] of entries){const row=document.createElement('div');row.style.cssText='display:grid;grid-template-columns:64px minmax(0,1fr);align-items:center;gap:12px';const icon=document.createElement('span');icon.style.cssText='display:grid;place-items:center;min-height:32px;font-size:12px;color:inherit';if(symbol==='range'){icon.innerHTML='<svg width="52" height="24" viewBox="0 0 52 24" aria-hidden="true"><path d="M3 12H49" stroke="currentColor" opacity=".45" stroke-width="2"/><circle cx="22" cy="12" r="5" fill="currentColor"/></svg>'}else if(symbol==='one'||symbol==='two'){icon.innerHTML='<svg width="48" height="34" viewBox="0 0 48 34" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(symbol==='one'?'<path d="M14 27v-8q0-3 3-3h2V7a3 3 0 0 1 6 0v11l3-2q5-1 5 5v6M9 8h6m-3-3-3 3 3 3M39 8h-6m3-3 3 3-3 3"/>':'<path d="M12 28V14a3 3 0 0 1 6 0v9m12 5V14a3 3 0 0 1 6 0v14M19 7H6m4-4L6 7l4 4M29 7h13m-4-4 4 4-4 4"/>')+'</svg>'}else{icon.textContent=symbol;icon.style.cssText+=';border:1px solid #ffffff30;border-radius:20px;padding:3px 6px;'+(symbol==='↻'||symbol==='◉◉'?'font-size:18px;':'')+(symbol==='ЭКГ'?'color:#56e6d4;':symbol==='Пульс'?'color:#ff646a;':'')}const copy=document.createElement('div'),name=document.createElement('b');name.textContent=label;copy.append(name);if(description){const detail=document.createElement('div');detail.style.cssText='opacity:.78;margin-top:2px';detail.textContent=description;copy.append(detail)}row.append(icon,copy);guide.append(row)};const connection=document.createElement('div');connection.style.cssText='border-top:1px solid #ffffff20;padding-top:12px';connection.innerHTML='<b>Как подключить датчик</b><ol style="padding-left:20px;margin:8px 0"><li>Надень и включи пульсометр.</li><li>Разреши Bluetooth в совместимом браузере.</li><li>Нажми «Подключить пульсометр» и выбери устройство.</li><li>Для Polar H10 подтверди дополнительные измерения.</li></ol><div style="opacity:.78">Доступные сигналы зависят от датчика и браузера. Apple Watch напрямую не подключается. Передача исходных сигналов в исследовательскую базу требует отдельного согласия.</div>';guide.append(connection);const research=document.createElement('button');research.type='button';research.className='st-secondary';research.textContent='Исследовательский режим';research.onclick=()=>{const advanced=document.querySelector('#stPulseReal [data-polar-research]');if(advanced){advanced.hidden=false;advanced.open=true;advancedOpen=true;overlay.remove();advanced.scrollIntoView({block:'start'})}};guide.append(research);sheet.append(head,guide);overlay.append(sheet);document.body.append(overlay);const close=()=>{overlay.remove();document.removeEventListener('keydown',key)};const key=e=>{if(e.key==='Escape')close()};head.querySelector('button').onclick=close;overlay.onclick=e=>{if(e.target===overlay)close()};document.addEventListener('keydown',key)};
    }
    const pulseTop=root.querySelector('[data-pulse-top]');const caption=pulseTop.firstElementChild;caption.style.cssText='display:flex;align-items:center;justify-content:space-between';pulseTop.querySelector('[data-real-bpm]').parentElement.append(bio.demoButton);
    const heart=root.querySelector('[data-device-heart]');if(heart){const active=state.status==='connected'&&state.live;heart.style.opacity=active?'1':'.5';heart.style.color=active?'#c9aaff':'inherit';heart.style.filter=active?'drop-shadow(0 0 5px #c9aaff)':'none'}
    const action=root.querySelector('[data-connect]');action.disabled=['selecting','connecting'].includes(state.status);
    action.onclick=()=>{if(supported)return state.status==='connected'?controller.disconnect():controller.connect();const status=root.querySelector('[data-pulse-status]');status.hidden=false;status.textContent='Для Bluetooth на iPhone открой SETKA в Bluefy. ';const link=document.createElement('a');link.href='https://apps.apple.com/us/app/bluefy-web-ble-browser/id1492822055';link.target='_blank';link.rel='noopener noreferrer';link.textContent='Открыть Bluefy';status.append(link)};
    const help=document.createElement('details');help.className='st-card';help.open=helpOpen;help.innerHTML='<summary>Как подключить датчик</summary><p class="st-muted">1. Надень и включи пульсометр.<br>2. Разреши браузеру Bluetooth.<br>3. Нажми «Подключить пульсометр» и выбери устройство.<br>4. Сверни эту карточку и открой паттерн. Измерения сохранят время, сессию и просматриваемую конфигурацию.</p><p class="st-muted">Нужен датчик, передающий пульс по стандартному Bluetooth-протоколу. Apple Watch и браслеты с закрытым протоколом напрямую к этой веб-версии не подключаются.</p>';
    const summary=document.createElement('article');summary.className='st-card';summary.innerHTML=history.length?`<b>Сохранённые измерения датчика</b><p class="st-muted">${history.length} измерений · среднее ${average} уд/мин.<br>Последнее: ${esc(history.at(-1).value)} уд/мин · ${esc(C.dt(history.at(-1).observedAt))}.</p>`:'<b>Пока нет показаний датчика</b><p class="st-muted">Здесь появятся только настоящие измерения. SETKA работает и без пульсометра.</p>';
    root.append(bio.panel,bio.historyPanel,bio.sessionsPanel);bio.start();
    const advanced=document.createElement('details');advanced.className='st-card';advanced.open=advancedOpen;advanced.ontoggle=()=>{advancedOpen=advanced.open};advanced.innerHTML='<summary>Исследовательский режим</summary>';advanced.dataset.polarResearch='1';advanced.open=advancedOpen;advanced.hidden=!advancedOpen;root.appendChild(advanced);
    if(history.length){
      const measured=history.filter(x=>x.sessionId===C.getActiveSession()?.id).length;
      const card=document.createElement('article');card.className='st-card';card.innerHTML=`<b>Связь с использованием SETKA</b><p class="st-muted">${C.getActiveSession()?`${measured} измерений в текущей сессии.`:'Во время следующей сессии измерения будут связаны с её историей.'} Время измерения позволяет сопоставить пульс с реально открытым паттерном и его настройками. Это наблюдение, без автоматического вывода о причине изменения.</p>`;advanced.appendChild(card);
    }
    renderPolar();
  }
  // Append one optional panel without changing the existing sheet or gameplay geometry.
  function renderPolar(){
    const root=document.getElementById('stPulseReal');if(!root||document.querySelector('#st34Layer .st-title')?.textContent!=='Пульс')return;
    if(root.contains(document.activeElement)&&document.activeElement?.matches?.('select,input'))return;
    const st=controller.state(),p=controller.polar.state();
    const connectedPolar=isPolarH10(st.deviceName)&&st.status==='connected';
    let panel=root.querySelector('[data-setka-polar]');if(!panel){panel=document.createElement('article');panel.className='st-card';panel.dataset.setkaPolar='1';(root.querySelector('details.st-card:last-child')||root).appendChild(panel)}
    const rr=hrvWindows(C.getData().physio?.samples||[]).filter(x=>Date.now()-Date.parse(x.end)<120000).at(-1);
    const hrv=rr?rr.rmssd.toFixed(1)+' мс':'—';
    const peak=Math.max(1,...p.ecg.map(Math.abs));
    const svg=p.ecg.length>1?'<svg viewBox="0 0 300 65" width="100%" aria-label="ЭКГ: последние реальные отсчёты"><polyline fill="none" stroke="currentColor" stroke-width="1" points="'+p.ecg.map((v,i)=>[i*300/(p.ecg.length-1),32-Math.max(-30,Math.min(30,v/peak*30))].join(',')).join(' ')+'"/></svg>':'';
    panel.innerHTML='<b>Polar H10 · Биометрия · 0.5</b><p class="st-muted">'+(connectedPolar?'Polar H10 подключён.':'Подключи Polar H10, чтобы начать измерения. Пульс, ЭКГ и локальная история доступны без входа и без игровой сессии. Вход нужен только для передачи исходных сигналов в исследовательский архив.')+'</p><p class="st-muted">Заряд: '+(p.battery===null?'—':p.battery+'%')+' · RMSSD (60 с, предварительно): '+hrv+' · Движение (RMS, mg): '+(Number.isFinite(p.motion)&&Date.now()-p.motionAt<5000?p.motion.toFixed(1):'—')+'</p>'+svg+'<p class="st-muted">Ускорение XYZ: '+(p.acc?p.acc.join(' / ')+' mg':'—')+'</p><p class="st-muted">'+(p.active?(p.recording?'Запись ЭКГ и движения':'Подключение потоков / остановка'):'ЭКГ и движение выключены')+' · сохранено блоков на устройстве: '+p.frames+(p.pending?' · ожидают записи: '+p.pending:'')+'</p><p class="st-muted">Исходные сигналы сохраняются на устройстве. Серверная передача только с отдельного согласия.</p>'+(p.error?'<p class="st-muted">'+esc(p.error)+'</p>':'');
    const b=document.createElement('button');b.className='st-action';b.textContent=p.active?'Остановить запись':'Начать запись ЭКГ и движения';b.disabled=!connectedPolar||!p.available; b.onclick=async()=>{if(p.active)await controller.polar.stop();else if(window.confirm('Согласен на локальную запись ЭКГ и движений. Данные не отправляются в сообщество.'))await controller.polar.start();renderPolar()};panel.appendChild(b);
    if(!p.active){const c=document.createElement('button');c.className='st-action';c.textContent='Запись с передачей в исследовательскую админку';c.disabled=!connectedPolar||!p.available||!polarSession();c.onclick=async()=>{if(window.confirm('Согласен на сохранение исходной ЭКГ, движений и контекста сессии в закрытой исследовательской базе SETKA. Доступ — уполномоченному администратору. Не публикуется в сообществе. Согласие можно отозвать.'))await controller.polar.start({cloud:true});renderPolar()};panel.appendChild(c)}
    if(p.cloudCapture||p.cloudStatus!=='local'){const label=document.createElement('p');label.className='st-muted';label.textContent='Сервер: '+({pending:'ожидает синхронизации',syncing:'передача',checked:'проверена очередь передачи',revoked:'доступ отозван'}[p.cloudStatus]||'локально')+' · подтверждено за этот запуск: '+p.uploaded+(p.cloudError?' · '+p.cloudError:'');panel.appendChild(label)}
    if(p.cloudCapture&&!p.active){const r=document.createElement('button');r.className='st-secondary';r.textContent='Отозвать согласие на серверную запись';r.onclick=async()=>{if(window.confirm('Закрыть доступ к этой записи в исследовательской базе? Локальная копия останется.'))try{await controller.polar.revokeCloud();renderPolar()}catch(e){window.alert(e.message)}};panel.appendChild(r)}
    if(p.captureId&&!p.active){const e=document.createElement('button');e.className='st-secondary';e.textContent='Экспорт записи JSON';e.onclick=()=>controller.polar.exportCapture().catch(err=>window.alert(String(err?.message||err)));panel.appendChild(e)}
    experiment.render(panel);
  }
  C.pulse={...controller,supported,render,realHeartRates,openMoment:ref=>bio.openMoment(ref)};
  setInterval(renderPolar,1000);
  // Retry only when the participant explicitly opted in; server filters by the authenticated owner.
  const syncPolar=()=>{if(polarSession()&&navigator.onLine)void controller.polar.syncCloud()};
  window.addEventListener('online',syncPolar);
  window.addEventListener('setka:v40-account',syncPolar);
  setInterval(()=>{if(controller.polar.state().cloudCapture||controller.polar.state().cloudStatus==='pending')syncPolar()},20000);
  setTimeout(syncPolar,3000);
  for(const event of ['setka:account-switch-start','setka:local-reset-started'])window.addEventListener(event,()=>{controller.disconnect();controller.polar.forgetCapture()});
  window.addEventListener('pagehide',()=>{if(controller.polar.state().active)controller.disconnect()});
  for(const event of ['setka:view','setka:v40-private-corpus-restored','setka:v40-account'])window.addEventListener(event,render);
  setInterval(()=>controller.refresh(),5000);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)C.save()});
  window.addEventListener('pagehide',()=>C.save());
  window.dispatchEvent(new Event('setka:pulse-ready'));
}
