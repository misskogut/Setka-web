import {ecgQuality,movement} from './polar-lab-v1.mjs';
import {decodePolarFrame} from './polar-h10.mjs?v=2';
const esc=x=>String(x??'—').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const date=x=>Number.isFinite(Date.parse(x))?new Date(x).toLocaleString('ru-RU'):'—';
function decode(r){try{const bytes=Uint8Array.from(atob(r.raw_b64),c=>c.charCodeAt(0));return decodePolarFrame(new DataView(bytes.buffer))}catch(_){return null}}
export function mountPolarAdmin(root,request){
 root.innerHTML='<section class="panel"><h2>Исходные биосигналы Polar H10</h2><p class="muted">Только записи с отдельным согласием участника. Временная привязка по приёму Bluetooth-пакетов; часы датчика сохранены отдельно. Гостевые локальные записи здесь не видны.</p><div data-captures></div><div data-frames></div></section>';
 const list=root.querySelector('[data-captures]'),detail=root.querySelector('[data-frames]');let offset=0,serial=0,frames=[],selected=null,frameOffset=0;
 const button=(label,fn)=>{const b=document.createElement('button');b.className='secondary';b.textContent=label;b.onclick=fn;return b};
 async function load(){list.textContent='Загрузка записей…';try{const x=await request('admin-list',{offset});if(!list.isConnected)return;list.replaceChildren();const rows=x.items||[];if(!rows.length)list.textContent='Нет записей на этой странице.';
  for(const c of rows){const row=document.createElement('div');row.className='row between';const name=document.createElement('span');name.textContent=c.tester_id+' · '+date(c.created_at);row.append(name,button('Открыть',()=>{selected=c;frameOffset=0;void loadFrames()}));list.append(row)}
  if(offset)list.append(button('Назад',()=>{offset=Math.max(0,offset-50);void load()}));if(rows.length===50)list.append(button('Далее',()=>{offset+=50;void load()}));
 }catch(e){list.textContent='Записи недоступны: '+e.message}}
 async function loadFrames(){const own=++serial;detail.textContent='Загрузка блоков…';try{const x=await request('admin-frames',{captureId:selected.id,offset:frameOffset});if(own!==serial||!detail.isConnected)return;frames=x.items||[];renderFrames()}catch(e){if(own===serial)detail.textContent='Блоки недоступны: '+e.message}}
 function renderFrames(){detail.innerHTML='<h3>'+esc(selected.tester_id)+' · '+esc(date(selected.created_at))+'</h3><p class="muted">Блоки '+(frameOffset+1)+'–'+(frameOffset+frames.length)+'; всего в текущей порции: '+frames.length+'.</p>';if(!frames.length){detail.append('Нет загруженных блоков.');return}
  const range=document.createElement('input');range.type='range';range.min=0;range.max=frames.length-1;range.value=0;range.style.width='100%';
  const graph=document.createElement('div');detail.append(range,graph);
  function draw(){const r=frames[Number(range.value)],f=decode(r),ctx=r.context||{};let plot='';const quality=f?.metric==='ecg'?ecgQuality(f.samples):null,motion=f?.metric==='accelerometer'?movement(f.samples):null;
   if(f?.metric==='ecg'&&f.samples.length>1){const max=Math.max(1,...f.samples.map(Math.abs));plot='<svg viewBox="0 0 640 140" style="width:100%;max-height:180px" role="img" aria-label="ЭКГ блока"><polyline fill="none" stroke="currentColor" points="'+f.samples.map((v,i)=>[i*640/(f.samples.length-1),70-v/max*65].join(',')).join(' ')+'"/></svg>'}
   else if(f?.metric==='accelerometer'&&f.samples.length){const max=Math.max(1,...f.samples.flat().map(Math.abs));plot='<svg viewBox="0 0 640 140" style="width:100%;max-height:180px" role="img" aria-label="XYZ">'+[0,1,2].map((j)=>'<polyline fill="none" stroke="'+['#bf708f','#57a895','#849acb'][j]+'" points="'+f.samples.map((v,i)=>[i*640/Math.max(1,f.samples.length-1),70-v[j]/max*65].join(',')).join(' ')+'"/>').join('')+'</svg><p>X / Y / Z · mg</p>'}
   graph.innerHTML='<p><b>'+esc(date(r.received_at))+'</b> · '+esc(r.metric)+'</p>'+plot+'<p class="muted">Сессия: '+esc(ctx.sessionId)+' · сквиш: '+esc(ctx.patternId)+' · фаза: '+esc(ctx.phase)+'<br>Часы датчика (нс): '+esc(r.sensor_time_ns)+'<br>Конфигурация: '+esc(ctx.configKey)+'</p>'+(f?'':'<p>Формат сохранён, декодирование не поддержано.</p>')+(quality?'<p>Контроль качества блока (эвристика): '+(quality.flag==='review'?'требует проверки':'флагов не найдено')+' · скачков '+quality.jumps+' · насыщение '+quality.saturated+' · доля одинаковых соседних отсчётов '+(quality.flatFraction*100).toFixed(1)+'%. Не подтверждает отсутствие артефактов.</p>':'')+(Number.isFinite(motion)?'<p>Движение RMS: '+motion.toFixed(2)+' mg · внутри блока</p>':'')+'<p>Протокол: '+esc(ctx.protocolId)+' · этап: '+esc(ctx.protocolStage)+'</p>';
  }range.oninput=draw;draw();
  if(frameOffset)detail.append(button('Предыдущие блоки',()=>{frameOffset=Math.max(0,frameOffset-200);void loadFrames()}));
  if(frames.length===200)detail.append(button('Следующие блоки',()=>{frameOffset+=200;void loadFrames()}));
  detail.append(button('Экспорт текущей порции JSON',()=>{const u=URL.createObjectURL(new Blob([JSON.stringify({schema:'setka-polar-server-v1',captureId:selected.id,offset:frameOffset,frames})],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='polar-'+selected.id+'-'+frameOffset+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}));
 }void load();
}
