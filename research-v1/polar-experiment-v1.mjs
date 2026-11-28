import {makeProtocol} from './polar-analysis-v1.mjs';
import {boundedMapping} from './polar-lab-v1.mjs';
import {hrvWindows,isPolarH10} from './polar-h10.mjs';
export function createPolarExperiment({C,S,controller,context}){
 let protocolSession=null,bio=null,writing=false,reason='',lastTick=0;
 const bindings=new Map();let source='heart_rate',direction=1;
 const protocol=makeProtocol(()=>Date.now(),(type,payload)=>C.recordEvent(type,{...payload,context:context()},true));
 function stopBio(why='user'){if(!bio)return;const old=bio;bio=null;reason=why;C.recordEvent('polar_bio_stop',{key:old.key,patternId:old.patternId,reason:why},true)}
 function options(){const st=S.getState?.(),reg=window.SetkaPatternRegistryV1?.get?.(st?.patternId);
  // Continuous motion only, never luminance, flashing, color, sound or volume.
  return (reg?.controls||[]).filter(r=>/^(speed|movementSpeed|waveSpeed|timeSpeed|angleSpeed|rotationSpeed|tSpeed|pulseSpeed|amplitude|waveAmplitude|rotationSpeed)$/i.test(r[1])&&[r[2],r[3],r[4],st?.config?.[r[1]]].every(Number.isFinite)&&r[3]>r[2]&&r[4]>0)
 }
 function signalValue(key){
  const p=controller.state(),now=Date.now();if(!p.live||!isPolarH10(p.deviceName))return null;
  if(key==='heart_rate')return {value:Number(p.last.value),id:p.last.id,scale:20};
  if(key==='movement'){const a=controller.polar.state();return a.recording&&now-a.motionAt<3000&&Number.isFinite(a.motion)?{value:a.motion,id:String(a.motionAt),scale:100}:null}
  const windowMs=key==='hrv'?60000:300000;
  const active=C.getActiveSession()?.id;
  const w=hrvWindows((C.getData().physio?.samples||[]).filter(r=>r.sessionId===active&&Date.parse(r.observedAt)>now-windowMs-15000),{windowMs,minIntervals:key==='hrv'?30:100}).at(-1);
  if(!w||now-Date.parse(w.end)>15000||w.quality?.fraction>.05)return null;
  if(key==='hrv')return {value:w.rmssd,id:w.end,scale:30};
  const value=w.spectrum?.respiratoryModulation;return Number.isFinite(value)?{value,id:w.end,scale:8}:null
 }
 function enable(key,src=source,dir=direction){const st=S.getState?.(),r=options().find(x=>x[1]===key),sig=signalValue(src);if(!r||!sig||protocol.state()||!C.getActiveSession())return false;
  stopBio('new_assignment');
  const base=st.config[key];bio={key,source:src,direction:dir,scale:sig.scale,patternId:st.patternId,sessionId:C.getActiveSession().id,baseline:sig.value,base,previous:base,min:r[2],max:r[3],step:r[4],smoothed:sig.value,lastSampleId:null};bindings.set(st.patternId,{key,source:src,direction:dir});reason='';C.recordEvent('polar_bio_start',{key,source:src,direction:dir,patternId:bio.patternId,baseline:bio.baseline,base,range:[bio.min,bio.max]},true);return true
 }
 function tick(){if(protocol.state()&&(C.getActiveSession()?.id!==protocolSession||document.hidden))protocol.cancel('session_or_visibility_changed');
  if(!bio)return;const st=S.getState?.();
  if(C.getActiveSession()?.id!==bio.sessionId||st?.patternId!==bio.patternId||document.hidden){stopBio('context_changed');return}
  if(Math.abs(Number(st.config?.[bio.key])-bio.previous)>1e-7){stopBio('manual_change');return}
  const ctx=context();if(!ctx.patternVisible||ctx.view!=='game')return;
  if(Date.now()-lastTick<3000)return;lastTick=Date.now();const sig=signalValue(bio.source);
  if(!sig){stopBio('signal_unavailable');return}if(sig.id===bio.lastSampleId)return;bio.lastSampleId=sig.id;
  bio.smoothed=.8*bio.smoothed+.2*sig.value;const next=boundedMapping({...bio,signal:bio.smoothed});if(next===null||next===bio.previous)return;
  writing=true;try{const result=S.setConfigPatch({[bio.key]:next});bio.previous=Number(result[bio.key]);C.recordEvent('polar_bio_change',{key:bio.key,value:bio.previous,source:bio.source,signal:sig.value,sampleRef:sig.id,patternId:bio.patternId},true,true)}finally{writing=false}
 }
 function startProtocol(){if(!C.getActiveSession()||!controller.state().live)return false;stopBio('protocol');protocolSession=C.getActiveSession().id;return protocol.start(C.id('polar_protocol'))}
 function render(panel){const st=protocol.state();const wrap=document.createElement('div');wrap.className='st-card';
  const t=document.createElement('b');t.textContent='Исследовательский протокол · 4 × 5 минут';wrap.append(t);
  const txt=document.createElement('p');txt.className='st-muted';txt.textContent=st?st.stage.label+' · '+Math.floor(st.elapsed/60000)+':'+String(Math.floor(st.elapsed/1000)%60).padStart(2,'0')+' / 5:00. Условия обеспечиваются участником вручную.':'Начни обычную сессию SETKA, подключи Polar и отмечай четыре этапа. Протокол не включает музыку или сквиш автоматически.';wrap.append(txt);
  const button=(label,fn,disabled=false)=>{const b=document.createElement('button');b.className='st-secondary';b.textContent=label;b.disabled=disabled;b.onclick=fn;wrap.append(b)};
  if(st){button(st.index===3?'Завершить протокол':'Следующий этап',()=>protocol.next(),st.elapsed<300000);button('Прервать',()=>protocol.cancel())}else button('Начать протокол',startProtocol,!C.getActiveSession()||!controller.state().live);
  panel.append(wrap);
  const box=document.createElement('div');box.className='st-card';const title=document.createElement('b');title.textContent='Биоуправление · эксперимент';box.append(title);
  const p=document.createElement('p');p.className='st-muted';p.textContent=bio?'Активно: '+bio.key+' · источник: '+bio.source+' · ограниченный диапазон.': 'Выключено. Не является терапией. Изменение параметра ограничено ±10% диапазона; ручное изменение, смена сквиша и потеря сигнала отключают режим.';box.append(p);
  if(bio){const b=document.createElement('button');b.className='st-secondary';b.textContent='Отключить биоуправление';b.onclick=()=>stopBio();box.append(b)}
  else{
   const select=document.createElement('select');select.setAttribute('aria-label','Источник биоуправления');for(const [id,name] of [['heart_rate','ЧСС'],['hrv','HRV · RMSSD'],['respiration','RR-модуляция (косвенно)'],['movement','Движение тела · RMS']]){const op=document.createElement('option');op.value=id;op.textContent=name;select.append(op)}select.value=source;select.onchange=()=>{source=select.value};box.append(select);
   const dir=document.createElement('select');dir.setAttribute('aria-label','Направление реакции');for(const [id,name] of [[1,'Прямая связь'],[-1,'Обратная связь']]){const op=document.createElement('option');op.value=id;op.textContent=name;dir.append(op)}dir.value=String(direction);dir.onchange=()=>{direction=Number(dir.value)};box.append(dir);
   for(const row of options()){const b=document.createElement('button');b.className='st-secondary';b.textContent='Назначить → '+row[0];b.disabled=!!st||!controller.state().live||!C.getActiveSession();b.onclick=()=>{if(!enable(row[1]))window.alert('Нет пригодного свежего сигнала для выбранного источника. Для HRV нужна минута RR, для RR-модуляции — пять минут, для движения — запись акселерометра.')};box.append(b)}
   if(!options().length){const x=document.createElement('p');x.className='st-muted';x.textContent='Выбери сквиш с поддерживаемой настройкой движения.';box.append(x)}
  }
  panel.append(box)
 }
 function cancelAll(why){stopBio(why);protocol.cancel(why)}
 for(const e of ['setka:gesture-start','setka:gesture-move','setka:pattern-open','setka:account-switch-start','setka:local-reset-started'])window.addEventListener(e,()=>{if(!writing)stopBio('manual_or_context_change');if(e.includes('account')||e.includes('reset'))protocol.cancel('account_change')});
 window.addEventListener('pagehide',()=>cancelAll('pagehide'));document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelAll('hidden')});
 setInterval(tick,1000);
 return {render,options,enable,stopBio,protocolContext:()=>{const st=protocol.state();return st?{protocolId:st.id,protocolStage:st.stage.key}:{}},cancelAll}
}
