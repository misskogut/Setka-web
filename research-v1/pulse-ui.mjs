import {hrvWindows} from './polar-h10.mjs?v=1';
import {realHeartRates,relatePhysio,pulseByConfiguration} from './physiology.mjs?v=1.4.0';
import {activityForSample,activityLabel,validInterval} from './activity.mjs?v=1.4.0';
function basePulseHtml(rows,exposures,intervals,{section,table,empty,esc,technical,patternName,fmtDate,fmtMs,personButton}){
 const hr=realHeartRates(rows),linked=relatePhysio(hr,exposures),groups=pulseByConfiguration(hr,exposures);
 if(!hr.length)return section('Пульс и действия',empty('Измерений датчика нет','Имитация и показания без подтверждённого источника не используются. Настоящие измерения появятся после подключения пульсометра.'));
 const details=linked.slice(-200).map(s=>{const a=activityForSample(s,intervals),e=s.matchedExposure,pid=e?.patternId||s.patternId;
  return [esc(fmtDate(s.observedAt)),personButton(s.participantId),`${s.value} уд/мин`,pid?esc(patternName(pid)):'Паттерн не открыт',
   `${e?'Просмотр подтверждён':s.payload?.patternVisible&&s.payload?.config?'Слепок в момент измерения':'Связь не подтверждена'}${technical({patternId:pid,configKey:s.configKey,config:e?.config||s.payload?.config||null,patternVersion:s.patternVersion,frame:s.frame,exposureId:s.exposureId,linkStatus:s.linkStatus})}`,
   `${esc(activityLabel(a))}${a?`<div class="muted small">${a.touches} касаний · ${a.moves} записей движения · ${a.configChanges} изменений за ${esc(fmtMs(a.durationMs))}</div>`:''}`];});
 return section('Пульс и действия',`<p>${hr.length} измерений датчика. ${linked.filter(x=>x.matchedExposure).length} сопоставлены с зарегистрированными просмотрами конфигураций.</p>${pulseChart(hr,esc)}<p class="muted small">К каждому показанию привязаны время, участник, сессия и точные настройки. Счётчики касаний относятся к указанному наблюдаемому интервалу. Они не измеряют движения тела. Пропуски остаются неизвестными.</p>${groups.length?table(['Паттерн','Конфигурация','Участники','Сессии','Измерения','Средний пульс','Медиана'],groups.map((g,i)=>[esc(patternName(g.patternId)),`Вариант ${i+1}${technical({patternId:g.patternId,configKey:g.configKey,config:g.config})}`,g.participants,g.sessions,g.samples,`${Math.round(g.mean)} уд/мин`,`${Math.round(g.median)} уд/мин`])):''}<h3>Измерения по времени</h3>${table(['Время','Участник','Пульс','Паттерн','Точные настройки','Действия'],details)}${hr.length>200?`<p class="muted small">В таблице последние 200 измерений из ${hr.length}. Для подробного просмотра выберите сессию.</p>`:''}<p class="muted small">Совместные наблюдения не подтверждают причину изменения пульса или медицинский эффект.</p>`);
}
export function behaviorHtml(rows,{section,table,empty,esc,fmtDate,fmtMs,patternName,personButton,technical}){
 const valid=(rows||[]).filter(validInterval);if(!valid.length)return section('Касания и просмотр',empty('Недостаточно данных о действиях','Нулевую активность нельзя вывести из отсутствующего журнала. Новые наблюдаемые интервалы появятся после синхронизации фронта.'));
 const quiet=valid.filter(x=>!x.touches&&!x.moves&&!x.configChanges).reduce((n,x)=>n+x.durationMs,0),all=valid.reduce((n,x)=>n+x.durationMs,0);
 return section('Касания и просмотр',`<p>Наблюдалось ${esc(fmtMs(all))}; без касаний и изменения настроек — ${esc(fmtMs(quiet))}.</p><p class="muted small">«Без касаний» означает только отсутствие ввода в наблюдаемом интервале. Состояние человека и физическая неподвижность из этого не определяются.</p>${table(['Время','Участник','Паттерн','Длительность','Поведение','Касания / движения / настройки'],valid.slice(-200).map(x=>[esc(fmtDate(x.startedAt)),personButton(x.participantId),esc(patternName(x.patternId)),esc(fmtMs(x.durationMs)),esc(activityLabel(x)),`${x.touches} / ${x.moves} / ${x.configChanges}${technical({exposureId:x.exposureId,configKey:x.configKey,startedAt:x.startedAt,endedAt:x.endedAt,coverage:x.coverage})}`]))}`);
}
function pulseChart(rows,esc){
 if(new Set(rows.map(x=>x.participantId)).size>1)return '<p class="muted small">Кривая пульса доступна в карточке конкретного участника или сессии.</p>';
 const points=rows.slice(-1000),start=Date.parse(points[0].observedAt),end=Date.parse(points.at(-1).observedAt),values=points.map(x=>Number(x.value)),low=Math.min(...values)-5,high=Math.max(...values)+5;
 let previous=null,path='';const dots=[];
 for(const s of points){const at=Date.parse(s.observedAt),x=40+(at-start)/Math.max(1,end-start)*640,y=145-(s.value-low)/(high-low)*120;
  path+=`${previous&&at-previous<10000?' L':' M'}${x.toFixed(1)},${y.toFixed(1)}`;previous=at;dots.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2"><title>${esc(new Date(at).toLocaleString('ru-RU',{timeZone:'Europe/Saratov'}))}: ${s.value} уд/мин</title></circle>`);}
 return `<figure style="margin:18px 0"><figcaption>Пульс по зарегистрированному времени · уд/мин</figcaption><svg viewBox="0 0 700 175" role="img" aria-label="График реальных измерений пульса" style="width:100%;max-height:220px"><text x="2" y="30" font-size="12">${Math.round(high)}</text><text x="2" y="145" font-size="12">${Math.round(low)}</text><path d="${path}" fill="none" stroke="currentColor" stroke-width="1.5"/>${dots.join('')}<text x="40" y="170" font-size="11">${esc(new Date(start).toLocaleTimeString('ru-RU',{timeZone:'Europe/Saratov'}))}</text><text x="595" y="170" font-size="11">${esc(new Date(end).toLocaleTimeString('ru-RU',{timeZone:'Europe/Saratov'}))}</text></svg></figure>`;
}

export function pulseHtml(rows,exposures,intervals,ui){
 const base=basePulseHtml(rows,exposures,intervals,ui);
 const {section,table,empty,esc,fmtDate,personButton}=ui;
 const windows=hrvWindows(rows,{windowMs:300000,minIntervals:100});
 const recent=windows.slice(-200);
 return base+section('Polar H10 · вариабельность сердечного ритма',windows.length?
 '<p class="muted small">Пятиминутные окна RR; время ударов оценено по времени Bluetooth-пакета. Исключаются интервалы вне 300–2000 мс и разрывы. LF/HF: Welch, 4 Гц, окно 128 с, перекрытие 50%. RR-модуляция — лишь возможный дыхательный ритм, не прямое измерение. Без клинической валидации или вывода о стрессе.</p>'+table(['Окончание','Участник','Интервалы','RMSSD, мс','SDNN, мс','pNN50, %','SD1, мс','SD2, мс','LF, мс²','HF, мс²','RR-модуляция, циклов/мин'],recent.map(w=>[esc(fmtDate(w.end)),w.participantId?personButton(w.participantId):'—',w.intervals,w.rmssd.toFixed(1),w.sdnn.toFixed(1),w.pnn50.toFixed(1),w.sd1.toFixed(1),w.sd2.toFixed(1),w.spectrum?.lf.toFixed(1)??'—',w.spectrum?.hf.toFixed(1)??'—',w.spectrum?.respiratoryModulation?.toFixed(1)??'—'])):
 empty('Нет пригодных пятиминутных окон Polar','Нужны новые синхронизированные RR-интервалы с подтверждённым источником. Исходная ЭКГ и акселерометр доступны в разделе «Биометрия» при согласии на серверную передачу. Неизвестное значение не равно нулю.'));
}
