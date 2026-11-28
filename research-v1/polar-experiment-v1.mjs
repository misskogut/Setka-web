import {makeProtocol,bioTarget} from './polar-analysis-v1.mjs';
export function createPolarExperiment({C,S,controller,context}){
 let protocolSession=null,bio=null,writing=false,reason='',lastTick=0;
 const protocol=makeProtocol(()=>Date.now(),(type,payload)=>C.recordEvent(type,{...payload,context:context()},true));
 function stopBio(why='user'){if(!bio)return;const old=bio;bio=null;reason=why;C.recordEvent('polar_bio_stop',{key:old.key,patternId:old.patternId,reason:why},true)}
 function options(){const st=S.getState?.(),reg=window.SetkaPatternRegistryV1?.get?.(st?.patternId);
  // Continuous motion only, never luminance, flashing, color, sound or volume.
  return (reg?.controls||[]).filter(r=>/^(speed|movementSpeed|waveSpeed|timeSpeed|angleSpeed|rotationSpeed|tSpeed|pulseSpeed)$/i.test(r[1])&&[r[2],r[3],r[4],st?.config?.[r[1]]].every(Number.isFinite)&&r[3]>r[2]&&r[4]>0)
 }
 function enable(key){const st=S.getState?.(),r=options().find(x=>x[1]===key),pulse=controller.state();if(!r||!pulse.live||protocol.state()||!C.getActiveSession())return false;
  const base=st.config[key];bio={key,patternId:st.patternId,sessionId:C.getActiveSession().id,baseline:Number(pulse.last.value),base,previous:base,min:r[2],max:r[3],step:r[4],smoothed:Number(pulse.last.value),lastSampleId:null};reason='';C.recordEvent('polar_bio_start',{key,patternId:bio.patternId,baseline:bio.baseline,base,range:[bio.min,bio.max]},true);return true
 }
 function tick(){if(protocol.state()&&(C.getActiveSession()?.id!==protocolSession||document.hidden))protocol.cancel('session_or_visibility_changed');
  if(!bio)return;const st=S.getState?.(),pulse=controller.state();
  if(C.getActiveSession()?.id!==bio.sessionId||st?.patternId!==bio.patternId||document.hidden||!pulse.live||!isFinite(pulse.last?.value)){stopBio('signal_or_context_changed');return}
  if(Math.abs(Number(st.config?.[bio.key])-bio.previous)>1e-7){stopBio('manual_change');return}
  const ctx=context();if(!ctx.patternVisible||ctx.view!=='game')return;
  if(Date.now()-lastTick<3000||pulse.last.id===bio.lastSampleId)return;lastTick=Date.now();bio.lastSampleId=pulse.last.id;
  bio.smoothed=.8*bio.smoothed+.2*Number(pulse.last.value);const next=bioTarget({...bio,bpm:bio.smoothed});if(next===null||next===bio.previous)return;
  writing=true;try{const result=S.setConfigPatch({[bio.key]:next});bio.previous=Number(result[bio.key]);C.recordEvent('polar_bio_change',{key:bio.key,value:bio.previous,bpm:pulse.last.value,patternId:bio.patternId,measurementId:pulse.last.payload?.measurementId},true,true)}finally{writing=false}
 }
 function startProtocol(){if(!C.getActiveSession()||!controller.state().live)return false;stopBio('protocol');protocolSession=C.getActiveSession().id;return protocol.start(C.id('polar_protocol'))}
 function render(panel){const st=protocol.state();const wrap=document.createElement('div');wrap.className='st-card';
  const t=document.createElement('b');t.textContent='Исследовательский протокол · 4 × 5 минут';wrap.append(t);
  const txt=document.createElement('p');txt.className='st-muted';txt.textContent=st?st.stage.label+' · '+Math.floor(st.elapsed/60000)+':'+String(Math.floor(st.elapsed/1000)%60).padStart(2,'0')+' / 5:00. Условия обеспечиваются участником вручную.':'Начни обычную сессию SETKA, подключи Polar и отмечай четыре этапа. Протокол не включает музыку или сквиш автоматически.';wrap.append(txt);
  const button=(label,fn,disabled=false)=>{const b=document.createElement('button');b.className='st-secondary';b.textContent=label;b.disabled=disabled;b.onclick=fn;wrap.append(b)};
  if(st){button(st.index===3?'Завершить протокол':'Следующий этап',()=>protocol.next(),st.elapsed<300000);button('Прервать',()=>protocol.cancel())}else button('Начать протокол',startProtocol,!C.getActiveSession()||!controller.state().live);
  panel.append(wrap);
  const box=document.createElement('div');box.className='st-card';const title=document.createElement('b');title.textContent='Биоуправление · эксперимент';box.append(title);
  const p=document.createElement('p');p.className='st-muted';p.textContent=bio?'Активно: '+bio.key+' · пульс управляет скоростью в ограниченном диапазоне.': 'Выключено. Не является терапией. Изменение скорости ограничено ±10% диапазона; ручное изменение, смена сквиша и потеря сигнала отключают режим.';box.append(p);
  if(bio){const b=document.createElement('button');b.className='st-secondary';b.textContent='Отключить биоуправление';b.onclick=()=>stopBio();box.append(b)}
  else{for(const row of options()){const b=document.createElement('button');b.className='st-secondary';b.textContent='ЧСС → '+row[0];b.disabled=!!st||!controller.state().live||!C.getActiveSession();b.onclick=()=>enable(row[1]);box.append(b)}if(!options().length){const x=document.createElement('p');x.className='st-muted';x.textContent='Выбери сквиш с поддерживаемой настройкой скорости.';box.append(x)}}
  panel.append(box)
 }
 function cancelAll(why){stopBio(why);protocol.cancel(why)}
 for(const e of ['setka:gesture-start','setka:gesture-move','setka:pattern-open','setka:account-switch-start','setka:local-reset-started'])window.addEventListener(e,()=>{if(!writing)stopBio('manual_or_context_change');if(e.includes('account')||e.includes('reset'))protocol.cancel('account_change')});
 window.addEventListener('pagehide',()=>cancelAll('pagehide'));document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelAll('hidden')});
 setInterval(tick,1000);
 return {render,protocolContext:()=>{const st=protocol.state();return st?{protocolId:st.id,protocolStage:st.stage.key}:{}},cancelAll}
}
