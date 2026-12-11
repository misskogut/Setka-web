// Canonical read projections shared by the participant and research UI.
(function(root) {
  "use strict";
  const observationDay=x=>{const k=x?.observationDayV1??x?.payload?.day??x?.day;return /^\d{4}-\d{2}-\d{2}$/.test(k||"")?k:null};
  const observationScope=x=>(x?.timeScopeV1??x?.payload?.timeScopeV1??x?.event?.payload?.timeScopeV1)==="day"?"day":"moment";
  // The whole-day rating is a separate retrospective observation, never a clock point.
  function moodPeriodFor(moods,at,scope="moment",explicitId=null){
    const candidates=(moods||[]).filter(e=>observationScope(e)===scope);
    if(scope==="day")return candidates.at(-1)||null;
    if(explicitId){const exact=candidates.find(e=>String(e.id)===String(explicitId));if(exact)return exact}
    const t=Date.parse(at);if(!Number.isFinite(t))return null;
    return candidates.filter(e=>Date.parse(e.wallAt||e.observedAt)<=t).at(-1)||null;
  }
  // Exact links are authoritative. The Today-only time grouping is a display
  // projection of the same clock minute, not a persisted mood attribution.
  function simultaneousMoodFor(moods,at,scope="moment",explicitIds=[],allowTodayMinute=false){
    const candidates=(moods||[]).filter(e=>observationScope(e)===scope);
    for(const id of explicitIds){const match=candidates.find(e=>String(e.id)===String(id));if(match)return match}
    if(!allowTodayMinute||scope!=="moment")return null;
    const t=Date.parse(at);if(!Number.isFinite(t))return null;
    const same=candidates.filter(e=>!e.projection&&Math.floor(Date.parse(e.wallAt||e.observedAt)/60000)===Math.floor(t/60000));
    return same.sort((a,b)=>Math.abs(Date.parse(a.wallAt||a.observedAt)-t)-Math.abs(Date.parse(b.wallAt||b.observedAt)-t))[0]||null
  }
  function noteUnratedCheckins(d){
    const out=[],defs=d.symptoms||[];
    for(const n of d.notes||[])for(const x of Array.isArray(n.noteUnratedStatesV1)?n.noteUnratedStatesV1:[]){
      const name=String(x?.name||"").trim();if(!name)continue;
      const def=defs.find(s=>s.id===x.id)||defs.find(s=>String(s.name||"").toLowerCase()===name.toLowerCase());
      const symptomId=def?.id||"legacy-note-state:"+name.toLowerCase(),observedAt=x.observedAt||n.observedAt;
      if(!Number.isFinite(Date.parse(observedAt)))continue;
      if((d.checkins||[]).some(c=>String(c.symptomId)===String(symptomId)&&((n.stateCheckinIds||[]).map(String).includes(String(c.id))||String(c.noteId||"")===String(n.id))))continue;
      out.push({id:"note-state:"+n.id+":"+symptomId,symptomId,label:def?.name||name,noteId:n.id,phase:"standalone",sessionId:null,intensity:null,observedAt,localOffsetMinutes:x.localOffsetMinutes??n.localOffsetMinutes,timeScopeV1:observationScope(n),observationDayV1:observationDay(n),recordedAtV1:n.recordedAtV1||n.observedAt,cycleContextV1:n.cycleContextV1,source:"note"})
    }
    return out
  }
  function stateObservations(d,{includeUnrated=true,includeDayEvents=true}={}){
    const replaced=new Set(),latest=new Map(),observations=new Map(),removed=new Set();
    for(const e of (d.events||[]).filter(e=>e.type==="day_state_v1").sort((a,b)=>Date.parse(a.wallAt)-Date.parse(b.wallAt))){
      const p=e.payload;if(!p?.symptomId||!p.day)continue;
      if(p.replacesCheckId)replaced.add(String(p.replacesCheckId));
      if(p.observation===true){
        if(p.selected===true)observations.set(String(p.occurrenceId||e.id),e);
        else if(p.replacesEventId)removed.add(String(p.replacesEventId));
      }else latest.set(p.day+"|"+p.symptomId,e);
    }
    const notesById=new Map((d.notes||[]).map(n=>[String(n.id),n])),notesByCheck=new Map((d.notes||[]).flatMap(n=>(n.stateCheckinIds||[]).map(id=>[String(id),n])));
    const rows=[...(d.checkins||[]).map(x=>{const n=notesById.get(String(x.noteId))||notesByCheck.get(String(x.id));return n&&(observationDay(n)||observationScope(n)==="day")?{...x,timeScopeV1:observationScope(n),observationDayV1:observationDay(n),recordedAtV1:n.recordedAtV1||n.observedAt}:x}),...noteUnratedCheckins(d)].filter(x=>!replaced.has(String(x.id))||["pre","post"].includes(x.phase));
    if(includeDayEvents)for(const e of [...latest.values(),...observations.values()]){
      const p=e.payload;if(p.selected!==true||removed.has(String(p.occurrenceId||e.id)))continue;
      rows.push({id:p.occurrenceId||e.id,symptomId:p.symptomId,label:p.label,sessionId:null,phase:"standalone",intensity:Number.isInteger(p.intensity)&&p.intensity>=0&&p.intensity<=10?p.intensity:null,observedAt:p.observedAt||e.wallAt,recordedAtV1:e.wallAt,cycleContextV1:p.cycleContextV1,localOffsetMinutes:p.localOffsetMinutes,day:p.day,observationDayV1:p.day,timeScopeV1:observationScope(e),source:"day",event:e})
    }
    const valid=rows.filter(x=>Number.isFinite(Date.parse(x.observedAt))&&(includeUnrated||Number.isInteger(x.intensity)&&x.intensity>=0&&x.intensity<=10));
    return [...new Map(valid.map(x=>[String(x.id),x])).values()].sort((a,b)=>Date.parse(a.observedAt)-Date.parse(b.observedAt))
  }

  function moodObservations(d){
    const out=[];
    const put=(id,value,observedAt,localOffsetMinutes,source,sourceId,phase,sessionId=null,timeScopeV1="moment",observationDayV1=null,recordedAtV1=observedAt)=>{
      if([1,2,3,4,5].includes(value)&&Number.isFinite(Date.parse(observedAt)))out.push({id,value,observedAt,localOffsetMinutes,source,sourceId,phase,sessionId,timeScopeV1,observationDayV1,recordedAtV1})
    };
    for(const s of d.sessions||[]){
      if(s.isExploration||s.sessionType==="exploration"||s.requestKey==="explore")continue;
      put("session-mood:"+s.id+":pre",s.preState,s.startedAt,s.localOffsetMinutes,"session",s.id,"pre",s.id);
      put("session-mood:"+s.id+":post",s.postState,s.feedbackSubmittedAt||s.endedAt,s.feedbackLocalOffsetMinutes??s.localOffsetMinutes,"session",s.id,"post",s.id)
    }
    const primary=primaryEventObservations(d);
    for(const n of d.notes||[])if(Object.prototype.hasOwnProperty.call(n,"noteMoodV1")&&!primary.some(e=>e.noteId===n.id&&e.mood===n.noteMoodV1))
      put("note-mood:"+n.id,n.noteMoodV1,n.noteMoodAtV1||n.observedAt,n.noteMoodOffsetV1??n.localOffsetMinutes,"note",n.id,null,n.sessionId||null,observationScope(n),observationDay(n),n.recordedAtV1||n.observedAt);
    for(const e of primary)put("event-mood:"+e.id,e.mood,e.observedAt,e.localOffsetMinutes,"event",e.id,null,null,observationScope(e),observationDay(e),e.recordedAtV1||e.observedAt);
    for(const c of stateObservations(d,{includeDayEvents:false}))
      if(Object.prototype.hasOwnProperty.call(c,"linkedMoodV1")&&!primary.some(e=>e.stateCheckinIds.includes(c.id)&&e.mood===c.linkedMoodV1)&&!(d.notes||[]).some(n=>(n.stateCheckinIds||[]).includes(c.id)&&n.noteMoodV1===c.linkedMoodV1))put("state-mood:"+c.id,c.linkedMoodV1,c.observedAt,c.localOffsetMinutes,"state",c.id,null,c.sessionId||null,observationScope(c),observationDay(c),c.recordedAtV1||c.observedAt);
    const direct=new Map(),removed=new Set();
    for(const e of (d.events||[]).filter(x=>x.type==="day_mood_v1").sort((a,b)=>Date.parse(a.wallAt)-Date.parse(b.wallAt))){
      const p=e.payload||{};
      if(p.selected===false){const id=p.replacesEventId||[...direct.values()].filter(v=>v.payload.day===p.day).at(-1)?.id;if(id){removed.add(String(id));direct.delete(String(id))}continue}
      if(![1,2,3,4,5].includes(p.value))continue;
      if(observationScope(e)==="day")for(const [id,old] of direct)if(old.payload.day===p.day&&observationScope(old)==="day")direct.delete(id);
      direct.set(String(e.id),e)
    }
    for(const e of direct.values()){const p=e.payload,before=out.length;put(String(e.id),p.value,p.observedAt||e.wallAt,p.localOffsetMinutes,"day",e.id,e.phase,e.sessionId||p.sessionId||null,observationScope(e),observationDay(e),e.wallAt);if(out.length>before)out.at(-1).confirmed=p.confirmed===true}
    return [...new Map(out.filter(x=>!removed.has(String(x.id))).map(x=>[x.id,x])).values()].sort((a,b)=>Date.parse(a.observedAt)-Date.parse(b.observedAt))
  }
  // A primary event is an occurrence, not a day-wide category toggle. Corrections
  // append to the existing day_context_v1 stream and keep the occurrence identity.
  function primaryEventObservations(d){
    const latest=new Map();
    for(const e of (d.events||[]).filter(x=>x.type==="day_context_v1"&&x.payload?.occurrenceId).sort((a,b)=>Date.parse(a.wallAt)-Date.parse(b.wallAt)))latest.set(e.payload.occurrenceId,e);
    return [...latest.values()].filter(e=>e.payload.selected===true&&e.payload.key&&e.payload.label&&Number.isFinite(Date.parse(e.payload.observedAt||e.wallAt))).map(e=>{const p=e.payload;return {id:p.occurrenceId,key:p.key,label:p.label,source:"event",sourceId:p.occurrenceId,cycleContextV1:p.cycleContextV1,aiOriginV1:p.aiOriginV1,quick:p.quick===true,timeScopeV1:observationScope(e),observationDayV1:p.day,recordedAtV1:e.wallAt,observedAt:p.observedAt||e.wallAt,localOffsetMinutes:p.localOffsetMinutes,mood:p.mood??null,noteId:p.noteId||null,stateCheckinIds:Array.isArray(p.stateCheckinIds)?p.stateCheckinIds:[]}}).sort((a,b)=>Date.parse(a.observedAt)-Date.parse(b.observedAt));
  }
  // Explicit links only. A snapshot of the day's context is not a new occurrence.
  function linkedEventObservations(d){
    const primary=primaryEventObservations(d),out=new Map(primary.map(e=>[e.id,e]));
    // Legacy duplicate aliases of a primary occurrence must not reappear after edits or deletion.
    const owned=(d.events||[]).filter(e=>e.type==="day_context_v1"&&e.payload?.occurrenceId).map(e=>e.payload);
    function collect(row,source){
      for(const x of Array.isArray(row.linkedEventsV1)?row.linkedEventsV1:[]){
        const key=String(x?.key||"").trim(),label=String(x?.label||"").trim();
        const observedAt=x?.observedAt||row.observedAt;
        if(!key||!label||!row.id||!Number.isFinite(Date.parse(observedAt)))continue;
        if(owned.some(e=>e.key===key&&(source==="note"?e.noteId===row.id:(e.stateCheckinIds||[]).includes(row.id))))continue;
        if(source==="state"&&(d.notes||[]).some(n=>(n.stateCheckinIds||[]).includes(row.id)&&(n.linkedEventsV1||[]).some(e=>e.key===key)))continue;
        const id=source+"-event:"+row.id+":"+key;
        out.set(id,{id,key,label,source,sourceId:row.id,cycleContextV1:row.cycleContextV1,observedAt,localOffsetMinutes:x.localOffsetMinutes??row.localOffsetMinutes,timeScopeV1:observationScope(row),observationDayV1:observationDay(row),recordedAtV1:row.recordedAtV1||row.observedAt});
      }
    }
    for(const n of d.notes||[])collect(n,"note");
    for(const c of stateObservations(d,{includeDayEvents:false}))collect(c,"state");
    return [...out.values()].sort((a,b)=>Date.parse(a.observedAt)-Date.parse(b.observedAt));
  }
  function legacyDayEventObservations(events){
    const latest=new Map(),removed=new Set();
    for(const e of (events||[]).filter(x=>x.type==="day_context_v1"&&!x.payload?.occurrenceId).sort((a,b)=>Date.parse(a.wallAt)-Date.parse(b.wallAt))){
      const p=e.payload;if(!p?.day||!p.key)continue;
      if(p.selected===false&&p.replacesEventId){removed.add(String(p.replacesEventId));continue}
      latest.set(p.day+"|"+p.key,e)
    }
    return [...latest.values()].filter(e=>e.payload.selected===true&&!removed.has(String(e.id))).map(e=>({id:e.id,key:e.payload.key,label:e.payload.label,source:"day",sourceId:e.id,cycleContextV1:e.payload.cycleContextV1,quick:true,observedAt:e.payload.observedAt||e.wallAt,recordedAtV1:e.wallAt,localOffsetMinutes:e.payload.localOffsetMinutes,timeScopeV1:observationScope(e),observationDayV1:e.payload.day,day:e.payload.day}));
  }
  function eventObservations(d){
    return [...legacyDayEventObservations(d.events),...linkedEventObservations(d)].sort((a,b)=>Date.parse(a.observedAt)-Date.parse(b.observedAt));
  }
  // Day geometry is derived from real timestamps, never from a circular average of moods.
  function minuteOfDay(at,offset){
    const t=Date.parse(at);if(!Number.isFinite(t))return null;
    const d=new Date(t+(Number.isFinite(offset)?offset*60000:0));
    return Number.isFinite(offset)?d.getUTCHours()*60+d.getUTCMinutes()+d.getUTCSeconds()/60:new Date(t).getHours()*60+new Date(t).getMinutes()+new Date(t).getSeconds()/60;
  }
  function dayTimeline(row,moods,states){
    const point=(at,offset,value=null,sessionId=null)=>({minute:minuteOfDay(at,offset),at,offset,value,sessionId});
    const moodPoints=(moods||[]).filter(e=>observationScope(e)==="moment").map(e=>point(e.wallAt,e.payload?.localOffsetMinutes,e.payload?.value,e.sessionId||e.payload?.sessionId||null)).filter(x=>x.minute!==null&&[1,2,3,4,5].includes(x.value)).sort((a,b)=>a.minute-b.minute||Date.parse(a.at)-Date.parse(b.at));
    const points=[...moodPoints];
    for(const n of row?.notes||[])if(observationScope(n)==="moment")points.push(point(n.observedAt,n.localOffsetMinutes));
    for(const e of row?.linkedEvents||[])if(observationScope(e)==="moment")points.push(point(e.observedAt,e.localOffsetMinutes));
    for(const e of legacyDayEventObservations(row?.marks))if(observationScope(e)==="moment")points.push(point(e.observedAt,e.localOffsetMinutes));
    for(const c of states||[])if(observationScope(c)==="moment")points.push(point(c.at||c.observedAt,c.localOffsetMinutes??c.event?.payload?.localOffsetMinutes??c.legacy?.localOffsetMinutes));
    for(const s of row?.sessions||[])if(!s.isExploration&&s.sessionType!=="exploration"&&s.requestKey!=="explore")points.push(point(s.startedAt,s.localOffsetMinutes));
    for(const at of row?.pulseTimes||[])points.push(point(at.at,at.offset));
    const hours=new Map();
    for(const p of points.filter(p=>p.minute!==null).sort((a,b)=>a.minute-b.minute||Date.parse(a.at)-Date.parse(b.at))){
      const previous=moodPoints.filter(m=>m.minute<=p.minute).at(-1),hour=Math.floor(p.minute/60),existing=hours.get(hour);hours.set(hour,{hour,minute:existing?.minute??p.minute,value:previous?.value??null})
    }
    return {moods:moodPoints,hours:[...hours.values()]};
  }
  function moodColorAt(points,minute,palette,neutral="#eeeeee"){
    const known=(points||[]).filter(x=>Number.isFinite(x.minute)&&palette[x.value]).sort((a,b)=>a.minute-b.minute);
    const before=known.filter(x=>x.minute<=minute).at(-1);if(!before)return neutral;
    const after=known.find(x=>x.minute>minute);if(!after)return palette[before.value];
    const t=(minute-before.minute)/(after.minute-before.minute),a=palette[before.value],b=palette[after.value];
    // Interpolate adjacent real observations along hue, with fixed saturation of each endpoint.
    const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
    const hsv=c=>{const [r,g,b]=rgb(c).map(v=>v/255),mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;let h=!d?0:mx===r?((g-b)/d+6)%6:mx===g?(b-r)/d+2:(r-g)/d+4;return [h*60,mx?d/mx:0,mx]};
    const x=hsv(a),y=hsv(b),h=(x[0]+(((y[0]-x[0]+540)%360)-180)*t+360)%360,s=x[1]+(y[1]-x[1])*t,v=x[2]+(y[2]-x[2])*t;
    const f=n=>{const k=(n+h/60)%6;return Math.round(255*(v-v*s*Math.max(0,Math.min(k,4-k,1)))).toString(16).padStart(2,"0")};
    return "#"+f(5)+f(3)+f(1);
  }
  // Wall-clock progress belongs to the calendar circle, not the rotating ornament.
  // Ordered, non-circular mood spectrum. The arithmetic mean is a descriptive
  // index of recorded ratings, not duration or a diagnosis.
  function dayMoodSummary(values){
    const valid=(values||[]).filter(v=>Number.isInteger(v)&&v>=1&&v<=5);
    return valid.length?valid.reduce((sum,v)=>sum+v,0)/valid.length:null;
  }
  function orderedMoodColor(score,palette,neutral="#eeeeee"){
    if(!Number.isFinite(score)||score<1||score>5)return neutral;
    if(Number.isInteger(score))return palette[score]||neutral;
    const anchors=[[351,.99,.63],[383,1,.67],[407,.87,.66],[514,.60,.57],[638,1,.68]],k=Math.min(3,Math.floor(score-1)),t=score-1-k;
    const [h,s,l]=anchors[k].map((v,i)=>v+(anchors[k+1][i]-v)*t);
    const a=s*Math.min(l,1-l);
    return "#"+[0,8,4].map(n=>{const x=(n+(h%360)/30)%12;return Math.round(255*(l-a*Math.max(-1,Math.min(x-3,9-x,1)))).toString(16).padStart(2,"0")}).join("");
  }
  function dayDisplayColor(hex,level=50){
    if(!/^#[0-9a-f]{6}$/i.test(hex||""))return hex;
    const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)),hi=Math.max(...rgb),lo=Math.min(...rgb),v=Math.max(0,Math.min(100,Number(level)||0));
    if(hi===lo||v===50)return hex;
    const adjusted=v<50?rgb.map(x=>x+(255-x)*.62*(50-v)/50):rgb.map(x=>x+((x-lo)/(hi-lo)*255-x)*(v-50)/50);
    return "#"+adjusted.map(x=>Math.round(x).toString(16).padStart(2,"0")).join("");
  }
  function dayClockSegments(timeline,elapsed,active,palette){
    const end=Math.max(0,Math.min(1440,Number(elapsed)||0));if(!active||end===0)return [];
    const uniform=palette[timeline?.uniformMood];if(uniform)return [{start:0,end,color:uniform,colorEnd:uniform}];
    const moods=(timeline?.moods||[]).filter(p=>Number.isFinite(p.minute)&&p.minute>=0&&p.minute<=end&&palette[p.value]).sort((a,b)=>a.minute-b.minute);
    const first=moods[0]?.minute,fade=first===undefined?0:Math.max(0,first-20);
    const bounds=[0,...new Set([fade,...moods.map(p=>p.minute)].filter(v=>v>0&&v<end)),end].sort((a,b)=>a-b),out=[];
    const blend=(a,b,t)=>"#"+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,"0")).join("");
    function color(m){if(first===undefined)return "#ffffff";if(m<first)return m<=fade?"#ffffff":blend("#ffffff",palette[moods[0].value],(m-fade)/(first-fade));return moodColorAt(moods,m,palette,"#ffffff")}
    for(let i=0;i<bounds.length-1;i++){
      const a=bounds[i],b=bounds[i+1],startColor=color(a),endColor=color(b);
      const steps=startColor!==endColor?Math.max(1,Math.ceil((b-a)/12)):1;
      for(let j=0;j<steps;j++){const start=a+(b-a)*j/steps,stop=a+(b-a)*(j+1)/steps;out.push({start,end:stop,color:color(start),colorEnd:color(stop)})}
    }
    return out;
  }
  function dayCarouselGeometry(cellWidth,distance){
    const w=Math.max(1,Number(cellWidth)||1),signed=Number(distance)||0,d=Math.abs(signed);
    const gap=Math.min(7,w*.14),center=Math.min(80,w*1.46,Math.max(1,(2*1.28*w-2*gap-5)/1.67));
    const sizes=[center,center*.67,center*.40,center*.24],digits=[1.52,1.06,.80,.61],ring=center+2*gap;
    const ease=t=>t*t*(3-2*t),k=Math.min(2,Math.floor(d)),t=Math.min(1,d-k),mix=(a,b)=>a+(b-a)*ease(t);
    const diameter=mix(sizes[k],sizes[k+1]),dateScale=mix(digits[k],digits[k+1]);
    // Projection of the front of a curved track: progressively compressed distances.
    const x=(d<=3?1.28*(1-Math.pow(.79,d))/(1-.79):1.28*(1-Math.pow(.79,3))/(1-.79)+(d-3)*.78)*w*Math.sign(signed);
    return {diameter,dateScale,ring,slot:Math.max(88,ring+10),emphasis:ease(Math.max(0,1-d)),x};
  }
  function dayFrameDisplayColor(hex,level=50){
    if(!/^#[0-9a-f]{6}$/i.test(hex||''))return hex;
    const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)),v=Math.max(0,Math.min(100,Number(level)||0)),hi=Math.max(...rgb),lo=Math.min(...rgb);
    const gray=rgb.reduce((a,b)=>a+b,0)/3;
    // Existing persisted silver/steel codes are retained, but their appearance is
    // achromatic. A neutral swatch changes luminosity, never becomes a hue.
    if(hex.toLowerCase()==="#d6e2ed"||hex.toLowerCase()==="#929eaf"){
      const light=Math.round(Math.min(255,gray*(.70+.60*v/100))),c=light.toString(16).padStart(2,'0');return "#"+c+c+c;
    }
    if(v===50||hi===lo)return hex;
    // Scale chroma about the same gray axis, bounded by RGB gamut. No min/max stretch.
    const factor=v<=50?v/50:1+(v-50)/50*Math.min(1,(255-gray)/Math.max(1,hi-gray)-1,gray/Math.max(1,gray-lo)-1);
    const out=rgb.map(x=>Math.max(0,Math.min(255,gray+(x-gray)*factor)));
    return '#'+out.map(x=>Math.round(x).toString(16).padStart(2,'0')).join('');
  }
  const FREE_PLAY_GAP_MS=120000,MIN_VISIBLE_PLAY_MS=60000;
  function freePlayPeriods(exposures){
    const seen=new Set(),rows=[];
    for(const x of exposures||[]){
      const ms=Number(x?.durationMs),start=Date.parse(x?.startedAt),id=x?.exposureId||x?.originalId||x?.id;
      if(!(ms>0)||!Number.isFinite(start))continue;
      if(id){const key=String(id);if(seen.has(key))continue;seen.add(key)}
      const end=Date.parse(x.endedAt);rows.push({x,ms,start,end:Number.isFinite(end)&&end>=start?end:start+ms});
    }
    rows.sort((a,b)=>a.start-b.start||a.end-b.end);
    const groups=[],explicit=new Map(),legacy=new Map();
    for(const r of rows){
      const x=r.x,visit=String(x.visitId||""),namespace=String(x.participantId||"")+"|"+String(x.deviceId||"")+"|",vk=namespace+visit;
      if(x.sessionId){legacy.delete(vk);continue}
      const key=x.playPeriodIdV1?namespace+String(x.playPeriodIdV1):null;
      let g=key?explicit.get(key):visit?legacy.get(vk):null;
      if(!key&&g&&(r.start-g.endMs>FREE_PLAY_GAP_MS||["hidden","pagehide","session_end","synthetic-demo"].includes(g.exposures.at(-1)?.closeReason)))g=null;
      if(!g){
        g={id:String(x.playPeriodIdV1||"legacy-play:"+(x.exposureId||x.originalId||x.id||x.startedAt)),startedAt:x.startedAt,localOffsetMinutes:x.localOffsetMinutes,endedAt:x.endedAt||new Date(r.end).toISOString(),endMs:r.end,durationMs:0,exposures:[],sessionId:null};
        groups.push(g);if(key)explicit.set(key,g);else if(visit)legacy.set(vk,g)
      }
      g.exposures.push(x);g.durationMs+=r.ms;if(r.end>=g.endMs){g.endMs=r.end;g.endedAt=x.endedAt||new Date(r.end).toISOString()}
    }
    return groups.sort((a,b)=>Date.parse(a.startedAt)-Date.parse(b.startedAt));
  }
  function visiblePlayPeriods(groups){return (groups||[]).filter(g=>g.durationMs>=MIN_VISIBLE_PLAY_MS)}
  root.SetkaObservationsV1=Object.freeze({FREE_PLAY_GAP_MS,MIN_VISIBLE_PLAY_MS,freePlayPeriods,visiblePlayPeriods,observationDay,observationScope,moodPeriodFor,simultaneousMoodFor,dayFrameDisplayColor,dayCarouselGeometry,minuteOfDay,dayTimeline,moodColorAt,dayClockSegments,dayDisplayColor,dayMoodSummary,orderedMoodColor,noteUnratedCheckins,stateObservations,moodObservations,linkedEventObservations,primaryEventObservations,legacyDayEventObservations,eventObservations});
})(globalThis);
